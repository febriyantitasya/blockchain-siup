<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('permohonan', function (Blueprint $table) {
            $table->id();
            $table->string('no_reg')->unique();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('nama_pemohon');
            $table->string('nik');
            $table->string('no_hp');
            $table->string('email')->nullable();
            $table->string('kecamatan');
            $table->string('kelurahan');
            $table->text('alamat');
            $table->string('nama_usaha');
            $table->string('jenis_usaha');
            $table->string('bidang_usaha');
            $table->bigInteger('modal')->default(0);
            $table->integer('jumlah_tk')->default(0);
            $table->text('alamat_usaha');
            $table->json('dokumen')->nullable();
            $table->string('status')->default('MENUNGGU_VERIFIKASI');
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('permohonan');
    }
};