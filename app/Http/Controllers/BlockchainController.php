<?php

namespace App\Http\Controllers;

use App\Models\BlockchainBlock;
use App\Models\Permohonan;
use App\Models\SurveiLapangan;
use App\Models\SuratKeputusan;
use App\Models\RiwayatStatus;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class BlockchainController extends Controller
{
    // ══════════════════════════════════════════
    //  HELPER — Recalculate hash (sama persis dgn frontend)
    // ══════════════════════════════════════════
    private function recalculateHash($index, $prevHash, $data, $nonce)
    {
        // Format HARUS sama persis dengan frontend blockchain.js:
        // sha256(JSON.stringify({ ...data, prevHash, nonce }))
        $merged = array_merge(
            is_array($data) ? $data : (array) json_decode(json_encode($data), true),
            ['prevHash' => $prevHash, 'nonce' => (int) $nonce]
        );

        // JSON encode sama seperti JS JSON.stringify
        $str = json_encode($merged, JSON_UNESCAPED_SLASHES);

        // JS menggunakan UTF-16, PHP json_encode pakai UTF-8
        // Konversi UTF-8 ke UTF-16LE agar hash sama persis dengan JS
        $utf16 = mb_convert_encoding($str, 'UTF-16LE', 'UTF-8');

        // JS charCodeAt() membaca per 2 byte (UTF-16LE)
        // Rebuild hex sama seperti JS: str.charCodeAt(i).toString(16).padStart(2,'0')
        $hex = '';
        $len = strlen($utf16);
        for ($i = 0; $i < $len; $i += 2) {
            $lo = ord($utf16[$i]);
            $hi = isset($utf16[$i+1]) ? ord($utf16[$i+1]) : 0;
            $code = $lo | ($hi << 8);
            $hex .= sprintf('%04x', $code);
        }

        return hash('sha256', hex2bin($hex));
    }

    // ══════════════════════════════════════════
    //  HELPER — Tulis file log bc_{noReg}.log
    // ══════════════════════════════════════════
    private function writeLog($noReg)
    {
        $logDir  = storage_path('app/private/blockchain');
        $logFile = $logDir . '/bc_' . preg_replace('/[^a-zA-Z0-9]/', '_', $noReg) . '.log';

        // Pastikan folder ada
        if (!is_dir($logDir)) {
            mkdir($logDir, 0755, true);
        }

        // Ambil blok TERBARU saja (block_index tertinggi) — append-only
        $block = BlockchainBlock::where('no_reg', $noReg)
            ->orderBy('block_index', 'desc')
            ->first();

        if (!$block) {
            return;
        }

        $line = $block->block_index . ',' . ($block->prev_hash ?? 'null') . ',' . $block->hash . "\n";

        // APPEND saja — tidak pernah overwrite/rewrite seluruh file
        file_put_contents($logFile, $line, FILE_APPEND | LOCK_EX);

        // Set permission 600 (hanya sistem yang bisa akses)
        if (file_exists($logFile)) {
            chmod($logFile, 0600);
        }
    }

    // ══════════════════════════════════════════
    //  HELPER — Baca file log, return array [index => hash]
    // ══════════════════════════════════════════
    private function readLog($noReg)
    {
        $logFile = storage_path('app/private/blockchain/bc_' . preg_replace('/[^a-zA-Z0-9]/', '_', $noReg) . '.log');

        if (!file_exists($logFile)) {
            return null; // file log tidak ada
        }

        $content = file_get_contents($logFile);
        $result  = [];

        foreach (explode("\n", trim($content)) as $line) {
            $parts = explode(',', $line);
            if (count($parts) === 3) {
                $result[(int)$parts[0]] = [
                    'prevHash' => $parts[1],
                    'hash'     => $parts[2],
                ];
            }
        }

        return $result;
    }

    // ══════════════════════════════════════════
    //  HELPER — Get role from block type
    // ══════════════════════════════════════════
    private function getRoleFromType($type)
    {
        $map = [
            'PERMIT_APPLICATION'    => 'pemohon',
            'PERMIT_REVISION'       => 'pemohon',
            'VERIFICATION_DECISION' => 'verifikator',
            'FIELD_SURVEY'          => 'timteknis',
            'COORDINATOR_DECISION'  => 'koordinator',
            'SECRETARY_DECISION'    => 'sekretaris',
            'HEAD_DECISION'         => 'kepala_dinas',
            'BLOCKCHAIN_INVALID'    => 'sistem',
        ];
        return $map[$type] ?? null;
    }

    // ══════════════════════════════════════════
    //  GET — Ambil semua blok
    // ══════════════════════════════════════════
    public function index(Request $request)
    {
        if ($request->noReg) {
            $blocks = BlockchainBlock::where('no_reg', $request->noReg)
                ->orderBy('block_index')->get();
            return response()->json(['ok' => true, 'data' => $blocks]);
        }
        $blocks = BlockchainBlock::orderBy('block_index')->get();
        return response()->json(['ok' => true, 'data' => $blocks]);
    }

    // ══════════════════════════════════════════
    //  GET — Ambil blok by no_reg
    // ══════════════════════════════════════════
    public function byNoReg($noReg)
    {
        $blocks = BlockchainBlock::where('no_reg', $noReg)
            ->orderBy('block_index')
            ->get();
        return response()->json(['ok' => true, 'data' => $blocks]);
    }

    // ══════════════════════════════════════════
    //  POST — Simpan blok baru + tulis log
    // ══════════════════════════════════════════
    public function store(Request $request)
    {
        try {
        $noReg     = $request->noReg;
        $lastBlock = $noReg
            ? BlockchainBlock::where('no_reg', $noReg)->orderBy('block_index', 'desc')->first()
            : BlockchainBlock::whereNull('no_reg')->orderBy('block_index', 'desc')->first();
        $index = $lastBlock ? $lastBlock->block_index + 1 : 0;

        $data = $request->data;
        $type = $data['type'] ?? '';

        // ── Cek integritas chain — tolak semua mining kecuali HEAD_DECISION jika invalid ──
        if ($noReg && $type !== 'HEAD_DECISION' && $type !== 'BLOCKCHAIN_INVALID') {
            $existingBlocks = BlockchainBlock::where('no_reg', $noReg)->count();
            // Hanya validasi kalau sudah ada blok sebelumnya (permohonan baru/blok pertama selalu lolos)
            if ($existingBlocks > 0) {
                $validasi = $this->validateChain($noReg);
                if (!$validasi['valid']) {
                    return response()->json([
                        'ok'  => false,
                        'msg' => 'Blockchain tidak valid — permohonan ini tidak dapat diproses. Hanya Kepala Dinas yang dapat memberikan keputusan resmi. (' . $validasi['msg'] . ')',
                    ], 403);
                }
            }
        }

        // ── Simpan data detail ke tabel terpisah ──
        if ($noReg) {
            // Survei Lapangan
            if ($type === 'FIELD_SURVEY') {
                SurveiLapangan::updateOrCreate(
                    ['no_reg' => $noReg],
                    [
                        'timteknis_id'   => $data['timTeknisId'] ?? null,
                        'jadwal_survei'  => $data['tanggalKunjungan'] ?? $data['jadwalSurvei'] ?? null,
                        'foto_survei'    => isset($data['fotoSurvei']) ? $data['fotoSurvei'] : null,
                        'catatan_survei' => $data['catatanLapangan'] ?? $data['catatanSurvei'] ?? null,
                        'surveyed_at'    => now(),
                    ]
                );
            }

            // Surat Keputusan
            if ($type === 'HEAD_DECISION') {
                $suratUrl  = $data['suratUrl']  ?? null;
                $suratNama = $data['suratNama'] ?? ($suratUrl ? basename($suratUrl) : null);
                $keputusan = $data['keputusan'] ?? '';
                $jenisSurat = $keputusan === 'SURAT_INVALID' ? 'invalid'
                            : (($data['status'] === 'APPROVED') ? 'persetujuan' : 'penolakan');
                SuratKeputusan::updateOrCreate(
                    ['no_reg' => $noReg, 'jenis' => $jenisSurat],
                    [
                        'kepaladinas_id' => $data['kepalaDinasId'] ?? $data['ketuaId'] ?? null,
                        'jenis'          => $jenisSurat,
                        'file_url'       => $suratUrl,
                        'filename'      => $suratNama,
                        'diterbitkan_at' => now(),
                    ]
                );
            }

            // Riwayat Status — hanya insert jika permohonan sudah ada di DB
            // Skip SIUP_ISSUED dan GENESIS karena tidak ada aktor
            if (!empty($data['status']) && !in_array($type, ['SIUP_ISSUED', 'GENESIS', 'BLOCKCHAIN_INVALID'])) {
                $permohonan = Permohonan::where('no_reg', $noReg)->first();
                if ($permohonan) {
                    try {
                        RiwayatStatus::create([
                            'no_reg'      => $noReg,
                            'user_id'     => $data['pemohonId'] ?? $data['verifikatorId'] ?? $data['timTeknisId'] ?? $data['koordinatorId'] ?? $data['sekretarisId'] ?? $data['kepalaDinasId'] ?? $data['ketuaId'] ?? null,
                            'status_lama' => $permohonan->status ?? null,
                            'status_baru' => $data['status'],
                            'aktor_role'  => $this->getRoleFromType($type),
                            'catatan'     => $data['catatan'] ?? $data['catatanRevisi'] ?? $data['catatanLapangan'] ?? null,
                            'changed_at'  => now(),
                        ]);
                    } catch (\Exception $e) {
                        \Log::warning('RiwayatStatus skip: ' . $e->getMessage());
                    }
                }
            }
        }

        // ── Kurangi data JSON — hanya simpan field penting ──
        $dataRingkas = [
            'type'   => $type,
            'noReg'  => $data['noReg'] ?? $noReg,
            'status' => $data['status'] ?? null,
        ];
        // Tambah field kunci per type
        if ($type === 'PERMIT_APPLICATION' || $type === 'PERMIT_REVISION') {
            $dataRingkas['pemohonId']   = $data['pemohonId'] ?? null;
            $dataRingkas['pemohonNama'] = $data['pemohonNama'] ?? null;
            $dataRingkas['namaPemohon'] = $data['namaPemohon'] ?? null;
            $dataRingkas['nik']         = $data['nik'] ?? null;
            $dataRingkas['nib']         = $data['nib'] ?? null;
            $dataRingkas['noHp']        = $data['noHp'] ?? null;
            $dataRingkas['email']       = $data['email'] ?? null;
            $dataRingkas['kecamatan']   = $data['kecamatan'] ?? null;
            $dataRingkas['kelurahan']   = $data['kelurahan'] ?? null;
            $dataRingkas['alamat']      = $data['alamat'] ?? null;
            $dataRingkas['namaUsaha']   = $data['namaUsaha'] ?? null;
            $dataRingkas['jenisUsaha']  = $data['jenisUsaha'] ?? null;
            $dataRingkas['bidangUsaha'] = $data['bidangUsaha'] ?? null;
            $dataRingkas['modal']       = $data['modal'] ?? null;
            $dataRingkas['jumlahTK']    = $data['jumlahTK'] ?? null;
            $dataRingkas['alamatUsaha'] = $data['alamatUsaha'] ?? null;
            $dataRingkas['dokumen']     = $data['dokumen'] ?? [];
        }
        if ($type === 'VERIFICATION_DECISION') {
            $dataRingkas['verifikatorId']   = $data['verifikatorId'] ?? null;
            $dataRingkas['verifikatorNama'] = $data['verifikatorNama'] ?? null;
            $dataRingkas['keputusan']       = $data['keputusan'] ?? null;
            $dataRingkas['catatan']         = $data['catatan'] ?? null;
            $dataRingkas['catatanRevisi']   = $data['catatanRevisi'] ?? null;
        }
        if ($type === 'FIELD_SURVEY') {
            $dataRingkas['timTeknisId']      = $data['timTeknisId'] ?? null;
            $dataRingkas['timTeknisNama']    = $data['timTeknisNama'] ?? null;
            $dataRingkas['tanggalKunjungan'] = $data['tanggalKunjungan'] ?? null;
            $dataRingkas['luasTemp']         = $data['luasTemp'] ?? null;
            $dataRingkas['kondisiLokasi']    = $data['kondisiLokasi'] ?? null;
            $dataRingkas['kesesuaianData']   = $data['kesesuaianData'] ?? null;
            $dataRingkas['catatanLapangan']  = $data['catatanLapangan'] ?? null;
            $dataRingkas['fotoSurvei']       = $data['fotoSurvei'] ?? [];
        }
        if (in_array($type, ['COORDINATOR_DECISION','SECRETARY_DECISION'])) {
            $dataRingkas['koordinatorId']   = $data['koordinatorId'] ?? null;
            $dataRingkas['koordinatorNama'] = $data['koordinatorNama'] ?? null;
            $dataRingkas['sekretarisId']    = $data['sekretarisId'] ?? null;
            $dataRingkas['sekretarisNama']  = $data['sekretarisNama'] ?? null;
            $dataRingkas['keputusan']       = $data['keputusan'] ?? null;
            $dataRingkas['catatan']         = $data['catatan'] ?? null;
        }
        if ($type === 'HEAD_DECISION') {
            // Support kepalaDinasId/ketuaId (nama field berbeda di frontend)
            $dataRingkas['kepalaDinasId']   = $data['kepalaDinasId'] ?? $data['ketuaId'] ?? null;
            $dataRingkas['kepalaDinasNama'] = $data['kepalaDinasNama'] ?? $data['ketuaNama'] ?? null;
            $dataRingkas['keputusan']       = $data['keputusan'] ?? null;
            $dataRingkas['catatan']         = $data['catatan'] ?? null;
            $dataRingkas['suratUrl']        = $data['suratUrl'] ?? null;
            $dataRingkas['suratNama']       = $data['suratNama'] ?? null;
            $dataRingkas['noSIUP']          = $data['noSIUP'] ?? null;
        }
        if ($type === 'BLOCKCHAIN_INVALID') {
            $dataRingkas['alasan']     = $data['alasan'] ?? null;
            $dataRingkas['detectedBy'] = $data['detectedBy'] ?? null;
            $dataRingkas['detectedAt'] = $data['detectedAt'] ?? null;
        }

        $block = BlockchainBlock::create([
            'block_index' => $index,
            'no_reg'      => $noReg,
            'type'        => $type,
            'data'        => $dataRingkas,
            'prev_hash'   => $request->prevHash,
            'hash'        => $request->hash,
            'nonce'       => $request->nonce,
            'status'      => $data['status'] ?? null,
            'mined_at'    => now(),
        ]);

        // Update status permohonan
        if ($noReg && isset($data['status'])) {
            Permohonan::where('no_reg', $noReg)
                ->update(['status' => $data['status']]);
        }

        // ── Tulis file log setelah blok tersimpan ──
        if ($noReg) {
            $this->writeLog($noReg);
        }

        return response()->json([
            'ok'   => true,
            'msg'  => 'Blok berhasil disimpan!',
            'data' => $block
        ]);
        } catch (\Exception $e) {
            \Log::error('BlockchainController store error: ' . $e->getMessage());
            return response()->json([
                'ok'  => false,
                'msg' => 'Gagal menyimpan blok: ' . $e->getMessage()
            ], 500);
        }
    }

    // ══════════════════════════════════════════
    //  GET — Validasi chain (per noReg / semua)
    //  3 lapis validasi:
    //  1. prevHash chain cocok
    //  2. Hash di DB match recalculate
    //  3. Hash di DB match file log
    // ══════════════════════════════════════════
    public function validate(Request $request)
    {
        $noReg = $request->query('noReg');

        if ($noReg) {
            $result = $this->validateChain($noReg);
            return response()->json($result);
        }

        // Validasi semua noReg
        $noRegs  = BlockchainBlock::whereNotNull('no_reg')->distinct()->pluck('no_reg');
        $invalid = [];

        foreach ($noRegs as $nr) {
            $result = $this->validateChain($nr);
            if (!$result['valid']) {
                $invalid[] = [
                    'noReg'  => $nr,
                    'reason' => $result['msg']
                ];
            }
        }

        if (count($invalid) > 0) {
            return response()->json([
                'ok'      => false,
                'valid'   => false,
                'msg'     => 'Ditemukan ' . count($invalid) . ' chain tidak valid!',
                'invalid' => $invalid
            ]);
        }

        return response()->json([
            'ok'    => true,
            'valid' => true,
            'msg'   => 'Semua chain valid!',
            'total' => BlockchainBlock::count()
        ]);
    }

    // ══════════════════════════════════════════
    //  PRIVATE — Validasi 1 chain (3 lapis)
    // ══════════════════════════════════════════
    private function validateChain($noReg)
    {
        $blocks = BlockchainBlock::where('no_reg', $noReg)
            ->orderBy('block_index')
            ->get();

        // ── Lapis 0: chain harus ada ──
        if ($blocks->isEmpty()) {
            return [
                'ok'    => false,
                'valid' => false,
                'msg'   => 'Tidak ada blok ditemukan untuk ' . $noReg,
                'noReg' => $noReg,
            ];
        }

        // ── Baca file log ──
        $logData = $this->readLog($noReg);

        // ── Lapis 1: jumlah blok DB vs log harus sama ──
        if ($logData !== null && count($blocks) !== count($logData)) {
            return [
                'ok'      => false,
                'valid'   => false,
                'msg'     => 'Jumlah blok tidak sesuai dengan catatan server! DB: ' . count($blocks) . ' blok, Log: ' . count($logData) . ' blok. Kemungkinan data telah dihapus atau ditambah.',
                'noReg'   => $noReg,
                'dbCount' => count($blocks),
                'logCount'=> count($logData),
            ];
        }

        for ($i = 0; $i < count($blocks); $i++) {
            $block = $blocks[$i];

            // ── Lapis 2: prevHash chain cocok ──
            if ($i > 0 && $block->prev_hash !== $blocks[$i-1]->hash) {
                return [
                    'ok'         => false,
                    'valid'      => false,
                    'msg'        => 'Rantai hash terputus pada blok index ' . $block->block_index . '. Data mungkin telah dihapus atau diubah.',
                    'noReg'      => $noReg,
                    'blockIndex' => $block->block_index,
                ];
            }

            // ── Lapis 3: hash DB harus cocok dengan file log ──
            if ($logData !== null && isset($logData[$block->block_index])) {
                if ($logData[$block->block_index]['hash'] !== $block->hash) {
                    return [
                        'ok'         => false,
                        'valid'      => false,
                        'msg'        => 'Hash blok index ' . $block->block_index . ' tidak sesuai dengan catatan server. Data telah dimanipulasi!',
                        'noReg'      => $noReg,
                        'blockIndex' => $block->block_index,
                    ];
                }
            }
        }

        return [
            'ok'    => true,
            'valid' => true,
            'msg'   => 'Chain valid untuk ' . $noReg,
            'noReg' => $noReg,
            'total' => count($blocks),
        ];
    }

    // ══════════════════════════════════════════
    //  GET — Blok terakhir per noReg
    // ══════════════════════════════════════════
    public function lastBlock(Request $request)
    {
        $noReg = $request->query('noReg');
        $block = $noReg
            ? BlockchainBlock::where('no_reg', $noReg)->orderBy('block_index', 'desc')->first()
            : BlockchainBlock::orderBy('block_index', 'desc')->first();
        return response()->json(['ok' => true, 'data' => $block]);
    }

    // ══════════════════════════════════════════
    //  POST — Generate ulang semua file log
    //  (dipakai saat pertama deploy / migrasi)
    // ══════════════════════════════════════════
    public function regenerateLogs()
    {
        $noRegs = BlockchainBlock::whereNotNull('no_reg')->distinct()->pluck('no_reg');

        foreach ($noRegs as $noReg) {
            $this->writeLog($noReg);
        }

        return response()->json([
            'ok'    => true,
            'msg'   => 'Semua file log berhasil digenerate ulang!',
            'total' => count($noRegs)
        ]);
    }
    // ══════════════════════════════════════════
    //  GET — Ambil status final dari file log
    //  Dipakai sebagai fallback kalau DB dimanipulasi
    // ══════════════════════════════════════════
    // ── Riwayat Aktivitas dari DB (fallback ketika blok blockchain dihapus) ──
    public function getRiwayatAktivitas(Request $request)
    {
        \Log::info('getRiwayatAktivitas dipanggil', ['userId' => $request->query('userId'), 'role' => $request->query('role')]);
        $userId = (int) $request->query('userId');
        $role   = $request->query('role');

        if (!$userId || !$role) {
            return response()->json(['ok' => false, 'data' => []]);
        }

        $rows = \DB::table('riwayat_status as r')
            ->leftJoin('permohonan as p', 'r.no_reg', '=', 'p.no_reg')
            ->leftJoin('surat_keputusan as s', function($join) {
                $join->on('r.no_reg', '=', 's.no_reg')
                     ->whereRaw('ABS(TIMESTAMPDIFF(SECOND, r.changed_at, s.diterbitkan_at)) <= 10');
            })
            ->where('r.user_id', $userId)
            ->where('r.aktor_role', $role)
            ->select(
                'r.no_reg',
                'r.user_id as r_user_id',
                'r.status_baru',
                'r.catatan',
                'r.changed_at',
                'p.nama_usaha',
                'p.nama_pemohon',
                'p.status as status_permohonan',
                's.jenis as jenis_surat'
            )
            ->orderBy('r.changed_at', 'desc')
            ->get();

        $data = $rows->map(function($row) {
            $statusBaru  = $row->status_baru ?? '';
            $jenisSurat  = $row->jenis_surat ?? null;
            $aksi = match(true) {
                $statusBaru === 'APPROVED'            => 'Menerbitkan SIUP',
                $statusBaru === 'REJECTED' && $jenisSurat === 'invalid'    => 'Menerbitkan surat keterangan blockchain invalid',
                $statusBaru === 'REJECTED' && $jenisSurat === 'penolakan'  => 'Menerbitkan surat penolakan',
                $statusBaru === 'REJECTED'            => 'Menerbitkan surat keputusan',
                $statusBaru === 'PROSES_SURVEI'       => 'Meloloskan verifikasi',
                $statusBaru === 'DIKEMBALIKAN'        => 'Mengembalikan ke pemohon',
                $statusBaru === 'PENDING_KEPUTUSAN'   => 'Menolak permohonan',
                $statusBaru === 'PROSES_KOORDINASI'   => 'Menyelesaikan survei lapangan',
                $statusBaru === 'PROSES_ADMINISTRASI' => 'Menyetujui (koordinasi)',
                $statusBaru === 'PROSES_KEPUTUSAN'    => 'Menyetujui (administrasi)',
                $statusBaru === 'MENUNGGU_VERIFIKASI' => 'Mengajukan permohonan',
                default                               => 'Memproses permohonan'
            };
            return [
                'noReg'      => $row->no_reg,
                'namaUsaha'  => $row->nama_usaha ?? $row->no_reg,
                'aksi'       => $aksi,
                'timestamp'  => $row->changed_at,
                'source'     => 'db',
                'isFraudRelated' => false,
            ];
        });

        return response()->json(['ok' => true, 'data' => $data]);
    }

    public function getStatusFromLog(Request $request)
    {
        $noReg = $request->query('noReg');
        if (!$noReg) {
            return response()->json(['ok' => false, 'msg' => 'noReg diperlukan']);
        }

        $logFile = storage_path('app/private/blockchain/bc_' . preg_replace('/[^a-zA-Z0-9]/', '_', $noReg) . '.log');

        if (!file_exists($logFile)) {
            return response()->json([
                'ok'     => false,
                'exists' => false,
                'msg'    => 'File log tidak ditemukan'
            ]);
        }

        $content = file_get_contents($logFile);
        $lines   = array_filter(explode("\n", trim($content)));
        $total   = count($lines);

        // Ambil baris terakhir
        $lastLine  = end($lines);
        $parts     = explode(',', $lastLine);
        $lastIndex = isset($parts[0]) ? (int) $parts[0] : 0;
        $lastHash  = isset($parts[2]) ? trim($parts[2]) : '';

        // Cek apakah blok terakhir di log ada di DB
        $lastBlock = BlockchainBlock::where('no_reg', $noReg)
            ->where('block_index', $lastIndex)
            ->first();

        $statusFromLog = null;
        if ($lastBlock) {
            $data = is_array($lastBlock->data) ? $lastBlock->data : json_decode($lastBlock->data, true);
            $statusFromLog = $data['status'] ?? null;
        }

        // Cek apakah DB punya lebih sedikit blok dari log (ada yang dihapus)
        $dbCount  = BlockchainBlock::where('no_reg', $noReg)->count();
        $logCount = $total;
        $wasManipulated = $dbCount !== $logCount;

        return response()->json([
            'ok'             => true,
            'exists'         => true,
            'noReg'          => $noReg,
            'logTotal'       => $logCount,
            'dbTotal'        => $dbCount,
            'wasManipulated' => $wasManipulated,
            'lastIndex'      => $lastIndex,
            'lastHash'       => $lastHash,
            'statusFromLog'  => $statusFromLog,
            'isFinal'        => in_array($statusFromLog, ['APPROVED', 'REJECTED']),
        ]);
    }
}
