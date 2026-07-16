<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        // Fix 1: Hapus kolom dokumen dari tabel permohonan
        // (data dokumen sudah pindah ke tabel dokumen)
        Schema::table('permohonan', function (Blueprint $table) {
            $table->dropColumn('dokumen');
        });

        // Fix 2: Hapus kolom hasil dari tabel survei_lapangan
        // (timteknis tidak memberikan keputusan, hanya survei)
        Schema::table('survei_lapangan', function (Blueprint $table) {
            $table->dropColumn('hasil');
        });
    }

    public function down(): void {
        // Rollback: kembalikan kolom dokumen ke permohonan
        Schema::table('permohonan', function (Blueprint $table) {
            $table->json('dokumen')->nullable()->after('alamat_usaha');
        });

        // Rollback: kembalikan kolom hasil ke survei_lapangan
        Schema::table('survei_lapangan', function (Blueprint $table) {
            $table->enum('hasil', ['setuju', 'tolak'])->nullable()->after('catatan_survei');
        });
    }
};
