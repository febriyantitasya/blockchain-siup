<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('jadwal_survei', function (Blueprint $table) {
            $table->id();
            $table->string('no_reg')->unique();
            $table->foreign('no_reg')->references('no_reg')->on('permohonan')->onDelete('cascade');
            $table->foreignId('timteknis_id')->nullable()->constrained('users')->onDelete('set null');
            $table->date('tanggal_survei');
            $table->enum('reminder', ['H-1', 'H'])->default('H-1');
            $table->enum('status', ['aktif', 'selesai', 'dibatalkan'])->default('aktif');
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('jadwal_survei');
    }
};
