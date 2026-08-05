<?php

namespace App\Http\Controllers;

use App\Models\Permohonan;
use App\Models\BlockchainBlock;
use App\Models\Dokumen;
use App\Models\RiwayatStatus;
use App\Models\SuratKeputusan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PermohonanController extends Controller
{
    // Ambil semua permohonan
    public function index()
    {
        $permohonan = Permohonan::with('user')->get();
        return response()->json(['ok' => true, 'data' => $permohonan]);
    }

    // Ambil permohonan by user (pemohon)
    public function byUser(Request $request)
    {
        $permohonan = Permohonan::where('user_id', $request->user_id)->get();
        return response()->json(['ok' => true, 'data' => $permohonan]);
    }

    // Ambil permohonan by no_reg
    public function show($noReg)
    {
        $permohonan = Permohonan::where('no_reg', $noReg)->first();
        if (!$permohonan) {
            return response()->json(['ok' => false, 'msg' => 'Tidak ditemukan'], 404);
        }
        return response()->json(['ok' => true, 'data' => $permohonan]);
    }

    // Cek apakah sebuah NIB sedang punya permohonan aktif (belum final).
    // Dipanggil FE sebelum mining blockchain dimulai, biar gagalnya cepat
    // dan gak ada block yang ke-mining kalau NIB-nya ternyata gak boleh dipakai.
    public function cekNib(Request $request)
    {
        $nib = $request->query('nib');

        if (!$nib) {
            return response()->json(['ok' => false, 'msg' => 'NIB tidak dikirim'], 422);
        }

        $aktif = Permohonan::where('nib', $nib)
            ->whereNotIn('status', self::STATUS_FINAL)
            ->exists();

        return response()->json([
            'ok'    => true,
            'aktif' => $aktif,
            'msg'   => $aktif
                ? 'NIB ini masih memiliki permohonan yang sedang berjalan. Selesaikan atau tunggu permohonan tersebut selesai diproses sebelum mengajukan permohonan baru dengan NIB yang sama.'
                : null,
        ]);
    }

    // Status final — terverifikasi lewat SELECT DISTINCT status FROM permohonan.
    // Di luar status ini, NIB dianggap masih "aktif"/berjalan di sistem.
    // Tambahkan status lain di sini HANYA setelah dikonfirmasi benar-benar
    // dipakai sebagai nilai kolom permohonan.status (jangan menebak).
    private const STATUS_FINAL = [
        'APPROVED',
        'REJECTED',
    ];

    // Buat permohonan baru
    public function store(Request $request)
    {
        $request->validate([
            'no_reg'      => 'required|unique:permohonan',
            'nib'         => 'required|digits:13',
            'user_id'     => 'required',
            'nama_pemohon'=> 'required',
            'nik'         => 'required',
            'nama_usaha'  => 'required',
        ], [
            'nib.required' => 'NIB wajib diisi.',
            'nib.digits'   => 'NIB harus terdiri dari 13 digit angka.',
        ]);

        // NIB boleh dipakai berkali-kali seiring waktu (izin usaha, izin komersial,
        // perpanjangan, dsb — sesuai alur nyata OSS/DPMPTSP), TAPI tidak boleh ada
        // 2 permohonan dengan NIB yang sama yang sama-sama masih berjalan (belum final)
        // di waktu bersamaan. Ini mencegah 1 NIB "dipakai" dari lebih dari 1 permohonan
        // aktif secara paralel, termasuk lintas akun pemohon berbeda.
        $nibSedangAktif = Permohonan::where('nib', $request->nib)
            ->whereNotIn('status', self::STATUS_FINAL)
            ->exists();

        if ($nibSedangAktif) {
            return response()->json([
                'ok'  => false,
                'msg' => 'NIB ini masih memiliki permohonan yang sedang berjalan. Selesaikan atau tunggu permohonan tersebut selesai diproses sebelum mengajukan permohonan baru dengan NIB yang sama.',
            ], 422);
        }

        $permohonan = Permohonan::create([
            'no_reg'       => $request->no_reg,
            'nib'          => $request->nib,
            'user_id'      => $request->user_id,
            'nama_pemohon' => $request->nama_pemohon,
            'nik'          => $request->nik,
            'no_hp'        => $request->no_hp,
            'email'        => $request->email,
            'kecamatan'    => $request->kecamatan,
            'kelurahan'    => $request->kelurahan,
            'alamat'       => $request->alamat,
            'nama_usaha'   => $request->nama_usaha,
            'jenis_usaha'  => $request->jenis_usaha,
            'bidang_usaha' => $request->bidang_usaha,
            'modal'        => $request->modal ?? 0,
            'jumlah_tk'    => $request->jumlah_tk ?? 0,
            'alamat_usaha' => $request->alamat_usaha,
            'status'       => 'MENUNGGU_VERIFIKASI',
        ]);

        if (!empty($request->dokumen) && is_array($request->dokumen)) {
            foreach ($request->dokumen as $dok) {
                if (!is_array($dok) || empty($dok['url'])) continue;
                Dokumen::updateOrCreate(
                    [
                        'no_reg' => $request->no_reg,
                        'jenis'  => $dok['jenis'] ?? 'dokumen',
                    ],
                    [
                        'url'         => $dok['url'],
                        'filename'    => $dok['filename'] ?? '',
                        'uploaded_by' => $request->user_id,
                    ]
                );
            }
        }

        RiwayatStatus::create([
            'no_reg'      => $request->no_reg,
            'user_id'     => $request->user_id,
            'status_lama' => null,
            'status_baru' => 'MENUNGGU_VERIFIKASI',
            'aktor_role'  => 'pemohon',
            'catatan'     => 'Permohonan diajukan',
            'changed_at'  => now(),
        ]);

        return response()->json([
            'ok'   => true,
            'msg'  => 'Permohonan berhasil diajukan!',
            'data' => $permohonan
        ]);
    }

    // Upload dokumen permohonan
    public function uploadDokumen(Request $request)
    {
        $jenisArr = $request->jenis ?? [];
        $adaSuratKeputusan = false;
        foreach ($jenisArr as $j) {
            if (in_array($j, ['surat_siup', 'surat_persetujuan', 'surat_penolakan', 'surat_invalid_siup'])) {
                $adaSuratKeputusan = true;
                break;
            }
        }

        if ($adaSuratKeputusan) {
            $request->validate([
                'files.*' => 'required|file|mimes:pdf|max:30720',
                'jenis.*' => 'required|string',
            ]);
        } else {
            $request->validate([
                'files.*' => 'required|file|mimes:pdf,jpg,jpeg,png|max:5120',
                'jenis.*' => 'required|string',
            ]);
        }

        $uploaded = [];

        if ($request->hasFile('files')) {
            foreach ($request->file('files') as $index => $file) {
                $jenis      = $request->jenis[$index] ?? 'dokumen';
                $noReg      = $request->noReg ?? $request->no_reg ?? 'temp';
                $noRegClean = preg_replace('/[^a-zA-Z0-9]/', '_', $noReg);
                $jenisFileName = $jenis;
                if ($jenis === 'surat_siup') $jenisFileName = 'surat_persetujuan';
                if ($jenis === 'surat_invalid_siup') $jenisFileName = 'surat_invalid_siup';
                $filename = $jenisFileName . '_' . $noRegClean . '_' . time() . '_' . $index . '.' . $file->getClientOriginalExtension();
                $path = $file->storeAs('dokumen', $filename, 'public');

                $uploaded[] = [
                    'jenis'    => $jenis,
                    'filename' => $filename,
                    'path'     => $path,
                    'url'      => asset('storage/' . $path),
                ];
            }
        }

        // Khusus surat kadis — simpan ke surat_keputusan
        $noReg      = $request->no_reg ?? $request->noReg ?? null;
        $userId     = $request->user_id ?? null;
        $namaFile   = null;
        $fileUrl    = null;
        $jenisSurat = null;

        foreach ($uploaded as $dok) {
            if (in_array($dok['jenis'], ['surat_siup', 'surat_persetujuan', 'surat_penolakan', 'surat_invalid_siup'])) {
                $namaFile   = $dok['filename'];
                $fileUrl    = $dok['url'];
                $jenisSurat = match($dok['jenis']) {
                    'surat_penolakan'    => 'penolakan',
                    'surat_invalid_siup' => 'invalid',
                    default              => 'persetujuan',
                };
                break;
            }
        }

        if ($noReg && $jenisSurat) {
            try {
                \App\Models\SuratKeputusan::updateOrCreate(
                    ['no_reg' => $noReg, 'jenis' => $jenisSurat],
                    [
                        'kepaladinas_id' => $userId,
                        'jenis'          => $jenisSurat,
                        'file_url'       => $fileUrl,
                        'filename'       => $namaFile,
                        'diterbitkan_at' => now(),
                    ]
                );
            } catch (\Exception $e) {
                \Log::warning('SuratKeputusan skip: ' . $e->getMessage());
            }
        }

        return response()->json([
            'ok'   => true,
            'msg'  => 'Dokumen berhasil diupload!',
            'data' => $uploaded
        ]);
    }

    // Ambil nomor urut terakhir untuk generate no_reg
    public function lastNoReg()
    {
        $last = Permohonan::orderBy('id', 'desc')->first();
        if (!$last) {
            return response()->json(['ok' => true, 'lastNo' => 0]);
        }
        $parts = explode('/', $last->no_reg);
        $lastNo = isset($parts[2]) ? (int)$parts[2] : 0;
        return response()->json(['ok' => true, 'lastNo' => $lastNo]);
    }

    // Update status permohonan
    public function updateStatus(Request $request, $noReg)
    {
        $permohonan = Permohonan::where('no_reg', $noReg)->first();
        if (!$permohonan) {
            return response()->json(['ok' => false, 'msg' => 'Tidak ditemukan'], 404);
        }

        $statusLama = $permohonan->status;
        $permohonan->update(['status' => $request->status]);

        RiwayatStatus::create([
            'no_reg'      => $noReg,
            'user_id'     => $request->user_id ?? null,
            'status_lama' => $statusLama,
            'status_baru' => $request->status,
            'aktor_role'  => $request->aktor_role ?? null,
            'catatan'     => $request->catatan ?? null,
            'changed_at'  => now(),
        ]);

        return response()->json([
            'ok'  => true,
            'msg' => 'Status berhasil diupdate!'
        ]);
    }

    // Ambil surat keputusan by no_reg (surat pertama saja — fallback lama)
    public function getSurat(Request $request)
    {
        $noReg = $request->query('noReg');

        // Cari di blockchain block HEAD_DECISION
        $block = BlockchainBlock::where('no_reg', $noReg)
            ->where('type', 'HEAD_DECISION')
            ->first();

        if ($block) {
            $data = is_array($block->data) ? $block->data : json_decode($block->data, true);
            if (!empty($data['suratUrl'])) {
                return response()->json([
                    'ok'     => true,
                    'url'    => $data['suratUrl'],
                    'source' => 'blockchain'
                ]);
            }
        }

        // Fallback: cari di storage
        $noRegClean = preg_replace('/[^a-zA-Z0-9]/', '_', $noReg);
        $files      = Storage::disk('public')->files('dokumen');
        $suratFile  = null;

        foreach ($files as $file) {
            $filename = basename($file);
            if ((str_contains($filename, 'surat_siup_' . $noRegClean) ||
                 str_contains($filename, 'surat_persetujuan_' . $noRegClean) ||
                 str_contains($filename, 'surat_penolakan_' . $noRegClean) ||
                 str_contains($filename, 'surat_invalid_siup_' . $noRegClean)) &&
                 str_contains($filename, $noRegClean)) {
                $suratFile = $file;
                break;
            }
        }

        if ($suratFile) {
            $suratUrl = asset('storage/' . $suratFile);
            return response()->json([
                'ok'     => true,
                'url'    => $suratUrl,
                'source' => 'storage'
            ]);
        }

        return response()->json(['ok' => false, 'msg' => 'Surat tidak ditemukan']);
    }

    // Ambil semua no_reg yang punya surat penolakan
    public function getSuratPenolakanList()
    {
        $list = \App\Models\SuratKeputusan::where('jenis', 'penolakan')
            ->pluck('no_reg')
            ->unique()
            ->values();

        return response()->json(['ok' => true, 'data' => $list]);
    }

    // Ambil semua no_reg yang punya surat persetujuan (SIUP)
    public function getSuratPersetujuanList()
    {
        $list = \App\Models\SuratKeputusan::where('jenis', 'persetujuan')
            ->pluck('no_reg')
            ->unique()
            ->values();

        return response()->json(['ok' => true, 'data' => $list]);
    }

    // Ambil semua no_reg yang punya surat invalid (untuk explorer & laporan)
    public function getSuratInvalidList()
    {
        $list = \App\Models\SuratKeputusan::where('jenis', 'invalid')
            ->pluck('no_reg')
            ->unique()
            ->values();

        return response()->json(['ok' => true, 'data' => $list]);
    }

    // Ambil semua surat keputusan by no_reg (multi-surat)
    public function getSuratList(Request $request)
    {
        $noReg = $request->query('noReg');
        if (!$noReg) {
            return response()->json(['ok' => false, 'data' => []]);
        }

        $suratList = \App\Models\SuratKeputusan::where('no_reg', $noReg)
            ->orderBy('diterbitkan_at', 'asc')
            ->get(['jenis', 'nomor_surat', 'file_url', 'filename', 'diterbitkan_at']);

        return response()->json(['ok' => true, 'data' => $suratList]);
    }
}
