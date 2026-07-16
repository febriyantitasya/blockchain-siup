<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\ActivityLog;
use App\Models\Permohonan;
use App\Models\BlockchainBlock;
use App\Models\JenisUsaha;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    // ── Dashboard Stats ──
    public function dashboard()
    {
        $totalUser = User::count();
        $totalStaf = User::where('role', '!=', 'pemohon')->where('role', '!=', 'admin')->count();
        $totalPemohon = User::where('role', 'pemohon')->count();
        $totalPermohonan = Permohonan::count();

        $userPerRole = User::selectRaw('role, count(*) as total')
            ->groupBy('role')
            ->get()
            ->pluck('total', 'role');

        // Blockchain health — jumlah blok di DB
        $totalBlok = BlockchainBlock::count();

        // User baru per bulan (6 bulan terakhir)
        $userPerBulanRaw = User::selectRaw('MONTH(created_at) as bulan, YEAR(created_at) as tahun, count(*) as total')
            ->where('created_at', '>=', now()->subMonths(5)->startOfMonth())
            ->groupBy('tahun', 'bulan')
            ->get()
            ->keyBy(fn($row) => $row->tahun . '-' . $row->bulan);

        // Generate rolling window 6 bulan terakhir (termasuk bulan tanpa data = 0)
        $userPerBulan = [];
        for ($i = 5; $i >= 0; $i--) {
            $target = now()->subMonths($i);
            $key = $target->year . '-' . $target->month;
            $userPerBulan[] = [
                'bulan' => $target->month,
                'tahun' => $target->year,
                'total' => $userPerBulanRaw->has($key) ? $userPerBulanRaw[$key]->total : 0,
            ];
        }

        return response()->json([
            'ok'   => true,
            'data' => [
                'totalUser'       => $totalUser,
                'totalStaf'       => $totalStaf,
                'totalPemohon'    => $totalPemohon,
                'totalPermohonan' => $totalPermohonan,
                'userPerRole'     => $userPerRole,
                'totalBlok'       => $totalBlok,
                'userPerBulan'    => $userPerBulan,
            ]
        ]);
    }

    // ── Kelola Staf ──
    public function getStaf()
    {
        $staf = User::where('role', '!=', 'pemohon')
            ->where('role', '!=', 'admin')
            ->orderBy('role')
            ->orderBy('name')
            ->get(['id', 'name', 'username', 'email', 'role', 'nip', 'jabatan', 'is_active', 'created_at']);

        return response()->json(['ok' => true, 'data' => $staf]);
    }

    public function tambahStaf(Request $request)
    {
        $request->validate([
            'namaLengkap' => 'required|string|max:255',
            'username'    => 'required|string|unique:users|max:255',
            'email'       => 'required|email|unique:users',
            'password'    => 'required|min:6',
            'role'        => 'required|in:verifikator,timteknis,koordinator,sekretaris,kepala_dinas',
            'nip'         => 'nullable|string|max:50',
            'jabatan'     => 'nullable|string|max:100',
        ]);

        $user = User::create([
            'name'      => $request->namaLengkap,
            'username'  => $request->username,
            'email'     => $request->email,
            'password'  => Hash::make($request->password),
            'role'      => $request->role,
            'nip'       => $request->nip,
            'jabatan'   => $request->jabatan,
            'is_active' => true,
        ]);

        ActivityLog::create([
            'user_id'    => $request->adminId ?? null,
            'aksi'       => 'Admin menambahkan staf: ' . $user->username . ' (' . $user->role . ')',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['ok' => true, 'data' => $user]);
    }

    public function editStaf(Request $request, $id)
    {
        $user = User::findOrFail($id);

        // Proteksi: tidak bisa edit akun admin lain
        if ($user->role === 'admin') {
            return response()->json(['ok' => false, 'msg' => 'Tidak dapat mengedit akun admin.'], 403);
        }

        $request->validate([
            'namaLengkap' => 'required|string|max:255',
            'role'        => 'required|in:verifikator,timteknis,koordinator,sekretaris,kepala_dinas',
            'nip'         => 'nullable|string|max:50',
            'jabatan'     => 'nullable|string|max:100',
        ]);

        $user->update([
            'name'    => $request->namaLengkap,
            'role'    => $request->role,
            'nip'     => $request->nip,
            'jabatan' => $request->jabatan,
        ]);

        if ($request->password) {
            $user->update(['password' => Hash::make($request->password)]);
        }

        ActivityLog::create([
            'user_id'    => $request->adminId ?? null,
            'aksi'       => 'Admin mengedit staf: ' . $user->username,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['ok' => true, 'data' => $user]);
    }

    public function toggleAktifStaf(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($user->role === 'admin') {
            return response()->json(['ok' => false, 'msg' => 'Tidak dapat menonaktifkan akun admin.'], 403);
        }

        $user->update(['is_active' => !$user->is_active]);

        ActivityLog::create([
            'user_id'    => $request->adminId ?? null,
            'aksi'       => 'Admin ' . ($user->is_active ? 'mengaktifkan' : 'menonaktifkan') . ' staf: ' . $user->username,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['ok' => true, 'data' => $user]);
    }

    // ── Kelola Pemohon ──
    public function getPemohon(Request $request)
    {
        $pemohon = User::where('role', 'pemohon')
            ->withCount(['permohonan as total_permohonan'])
            ->orderBy('created_at', 'desc')
            ->get(['id', 'name', 'username', 'email', 'nik', 'no_hp', 'is_active', 'created_at']);

        return response()->json(['ok' => true, 'data' => $pemohon]);
    }

    public function toggleAktifPemohon(Request $request, $id)
    {
        $user = User::findOrFail($id);

        if ($user->role !== 'pemohon') {
            return response()->json(['ok' => false, 'msg' => 'Bukan akun pemohon.'], 400);
        }

        $user->update(['is_active' => !$user->is_active]);

        ActivityLog::create([
            'user_id'    => $request->adminId ?? null,
            'aksi'       => 'Admin ' . ($user->is_active ? 'mengaktifkan' : 'menonaktifkan') . ' pemohon: ' . $user->username,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['ok' => true, 'data' => $user]);
    }

    // ── Log Aktivitas ──
    public function getLog(Request $request)
    {
        $query = ActivityLog::with('user:id,name,username,role')
            ->orderBy('created_at', 'desc');

        if ($request->role) {
            $query->whereHas('user', fn($q) => $q->where('role', $request->role));
        }

        if ($request->dari) {
            $query->where('created_at', '>=', $request->dari . ' 00:00:00');
        }

        if ($request->sampai) {
            $query->where('created_at', '<=', $request->sampai . ' 23:59:59');
        }

        $log = $query->limit(200)->get();

        return response()->json(['ok' => true, 'data' => $log]);
    }

    // ── System Health ──
    public function systemHealth()
    {
        $totalBlok = BlockchainBlock::count();
        $noRegs = BlockchainBlock::distinct()->pluck('no_reg');
        $logDir = storage_path('app/private/blockchain');
        $totalLogFiles = is_dir($logDir) ? count(glob($logDir . '/*.log')) : 0;
        $storageOk = is_writable(storage_path('app/public/dokumen'));

        return response()->json([
            'ok'   => true,
            'data' => [
                'totalBlok'      => $totalBlok,
                'totalPermohonan'=> $noRegs->count(),
                'totalLogFiles'  => $totalLogFiles,
                'storageOk'      => $storageOk,
            ]
        ]);
    }

    // ── Master Jenis Usaha ──
    public function getJenisUsaha()
    {
        $data = JenisUsaha::orderBy('urutan')->orderBy('nama')->get();
        return response()->json(['ok' => true, 'data' => $data]);
    }

    // Endpoint publik (untuk dropdown di ajukan.html) — hanya yang aktif
    public function getJenisUsahaAktif()
    {
        $data = JenisUsaha::where('is_active', true)
            ->orderBy('urutan')->orderBy('nama')
            ->get(['id', 'nama']);
        return response()->json(['ok' => true, 'data' => $data]);
    }

    public function tambahJenisUsaha(Request $request)
    {
        $request->validate([
            'nama' => 'required|string|max:100|unique:jenis_usaha,nama',
        ]);

        $maxUrutan = JenisUsaha::max('urutan') ?? 0;

        $item = JenisUsaha::create([
            'nama'      => $request->nama,
            'is_active' => true,
            'urutan'    => $maxUrutan + 1,
        ]);

        ActivityLog::create([
            'user_id'    => $request->adminId ?? null,
            'aksi'       => 'Admin menambahkan jenis usaha: ' . $item->nama,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['ok' => true, 'data' => $item]);
    }

    public function editJenisUsaha(Request $request, $id)
    {
        $item = JenisUsaha::findOrFail($id);

        $request->validate([
            'nama' => 'required|string|max:100|unique:jenis_usaha,nama,' . $id,
        ]);

        $item->update(['nama' => $request->nama]);

        ActivityLog::create([
            'user_id'    => $request->adminId ?? null,
            'aksi'       => 'Admin mengedit jenis usaha: ' . $item->nama,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['ok' => true, 'data' => $item]);
    }

    public function toggleJenisUsaha(Request $request, $id)
    {
        $item = JenisUsaha::findOrFail($id);
        $item->update(['is_active' => !$item->is_active]);

        ActivityLog::create([
            'user_id'    => $request->adminId ?? null,
            'aksi'       => 'Admin ' . ($item->is_active ? 'mengaktifkan' : 'menonaktifkan') . ' jenis usaha: ' . $item->nama,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json(['ok' => true, 'data' => $item]);
    }
}
