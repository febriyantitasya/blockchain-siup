<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Verifikator
        User::create([
            'name'     => 'Ahmad Verifikator',
            'username' => 'verifikator',
            'email'    => 'verifikator@dpmptsp.go.id',
            'password' => Hash::make('password123'),
            'role'     => 'verifikator',
            'nip'      => '198501012010011001',
            'jabatan'  => 'Staf Verifikasi Berkas',
        ]);

        // Tim Teknis
        User::create([
            'name'     => 'Budi Tim Teknis',
            'username' => 'timteknis',
            'email'    => 'timteknis@dpmptsp.go.id',
            'password' => Hash::make('password123'),
            'role'     => 'timteknis',
            'nip'      => '198601012010011002',
            'jabatan'  => 'Staf Tim Teknis Lapangan',
        ]);

        // Koordinator
        User::create([
            'name'     => 'Sari Koordinator',
            'username' => 'koordinator',
            'email'    => 'koordinator@dpmptsp.go.id',
            'password' => Hash::make('password123'),
            'role'     => 'koordinator',
            'nip'      => '197501012005011001',
            'jabatan'  => 'Koordinator Perizinan',
        ]);

        // Sekretaris
        User::create([
            'name'     => 'Dewi Sekretaris',
            'username' => 'sekretaris',
            'email'    => 'sekretaris@dpmptsp.go.id',
            'password' => Hash::make('password123'),
            'role'     => 'sekretaris',
            'nip'      => '197601012005012001',
            'jabatan'  => 'Sekretaris DPMPTSP',
        ]);

        // Kepala Dinas
        User::create([
            'name'     => 'Dr. Hasan Kepala Dinas',
            'username' => 'kepaladinas',
            'email'    => 'kepaladinas@dpmptsp.go.id',
            'password' => Hash::make('password123'),
            'role'     => 'kepala_dinas',
            'nip'      => '196501012000011001',
            'jabatan'  => 'Kepala Dinas DPMPTSP Kota Medan',
        ]);
    }
}