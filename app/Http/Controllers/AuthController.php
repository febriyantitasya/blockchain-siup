<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // Register Pemohon
    public function register(Request $request)
    {
        $request->validate([
            'namaLengkap' => 'required|string|max:255',
            'username'    => 'required|string|unique:users|max:255',
            'email'       => 'required|email|unique:users',
            'password'    => 'required|min:6',
            'nik'         => 'required|string|max:20',
            'noHp'        => 'required|string|max:20',
            'alamat'      => 'required|string',
            'kecamatan'   => 'required|string',
            'kelurahan'   => 'required|string',
        ]);

        $user = User::create([
            'name'      => $request->namaLengkap,
            'username'  => $request->username,
            'email'     => $request->email,
            'password'  => Hash::make($request->password),
            'role'      => 'pemohon',
            'nik'       => $request->nik,
            'no_hp'     => $request->noHp,
            'alamat'    => $request->alamat,
            'kecamatan' => $request->kecamatan,
            'kelurahan' => $request->kelurahan,
            'kab_kota'  => $request->kabKota ?? 'Kota Medan',
            'provinsi'  => $request->provinsi ?? 'Sumatera Utara',
        ]);

        return response()->json([
            'ok'  => true,
            'msg' => 'Registrasi berhasil! Silakan login.',
        ]);
    }

    // Login semua role
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required',
            'password' => 'required',
        ]);

        $user = User::where('username', $request->username)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'ok'  => false,
                'msg' => 'Username atau password salah!'
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'ok'  => false,
                'msg' => 'Akun Anda telah dinonaktifkan. Hubungi administrator.'
            ], 403);
        }

        $session = [
            'id'          => $user->id,
            'namaLengkap' => $user->name,
            'username'    => $user->username,
            'email'       => $user->email,
            'role'        => $user->role,
            'nip'         => $user->nip,
            'jabatan'     => $user->jabatan,
            'avatar'      => $user->avatar,
        ];

        // Tambah field khusus pemohon
        if ($user->role === 'pemohon') {
            $session['nik']       = $user->nik;
            $session['noHp']      = $user->no_hp;
            $session['alamat']    = $user->alamat;
            $session['kecamatan'] = $user->kecamatan;
            $session['kelurahan'] = $user->kelurahan;
            $session['kabKota']   = $user->kab_kota;
            $session['provinsi']  = $user->provinsi;
        }

        // Catat log aktivitas login
        ActivityLog::create([
            'user_id'    => $user->id,
            'aksi'       => 'Login sebagai ' . $user->role,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'ok'      => true,
            'msg'     => 'Login berhasil!',
            'session' => $session,
        ]);
    }

    // Update Profil
    public function updateProfil(Request $request)
    {
        $user = User::findOrFail($request->id);

        $updateData = [
            'name'    => $request->namaLengkap ?? $user->name,
            'nip'     => $request->nip,
            'jabatan' => $request->jabatan,
        ];

        // Update field pemohon jika ada
        if ($user->role === 'pemohon') {
            if ($request->has('noHp'))      $updateData['no_hp']     = $request->noHp;
            if ($request->has('alamat'))    $updateData['alamat']    = $request->alamat;
            if ($request->has('kecamatan')) $updateData['kecamatan'] = $request->kecamatan;
            if ($request->has('kelurahan')) $updateData['kelurahan'] = $request->kelurahan;
        }

        $user->update($updateData);

        if ($request->password) {
            $user->update([
                'password' => Hash::make($request->password)
            ]);
        }

        // Catat log aktivitas update profil
        ActivityLog::create([
            'user_id'    => $user->id,
            'aksi'       => 'Memperbarui profil',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'ok'  => true,
            'msg' => 'Profil berhasil diupdate!'
        ]);
    }


    // Upload foto profil
    public function uploadFotoProfil(Request $request)
    {
        $request->validate([
            'foto'    => 'required|file|mimes:jpg,jpeg,png,webp|max:2048',
            'user_id' => 'required|integer',
        ]);

        $user = User::findOrFail($request->user_id);

        $file     = $request->file('foto');
        $filename = 'avatar_' . $user->id . '_' . time() . '.' . $file->getClientOriginalExtension();
        $path     = $file->storeAs('avatars', $filename, 'public');
        $url      = asset('storage/' . $path);

        $user->update(['avatar' => $url]);

        ActivityLog::create([
            'user_id'    => $user->id,
            'aksi'       => 'Memperbarui foto profil',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'ok'  => true,
            'msg' => 'Foto profil berhasil diperbarui!',
            'url' => $url,
        ]);
    }
    // Get semua staf
    public function getStaf()
    {
        $staf = User::where('role', '!=', 'pemohon')->get();
        return response()->json(['ok' => true, 'data' => $staf]);
    }
}
