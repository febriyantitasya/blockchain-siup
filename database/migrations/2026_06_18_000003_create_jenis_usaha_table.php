<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('jenis_usaha', function (Blueprint $table) {
            $table->id();
            $table->string('nama')->unique();
            $table->boolean('is_active')->default(true);
            $table->integer('urutan')->default(0);
            $table->timestamps();
        });

        // Seed 8 jenis usaha yang sudah ada di sistem (agar data lama tetap konsisten)
        $default = ['Perdagangan', 'Jasa', 'Industri', 'Kuliner', 'Konstruksi', 'Pertanian', 'Pariwisata', 'Lainnya'];
        foreach ($default as $i => $nama) {
            \DB::table('jenis_usaha')->insert([
                'nama'       => $nama,
                'is_active'  => true,
                'urutan'     => $i,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void {
        Schema::dropIfExists('jenis_usaha');
    }
};
