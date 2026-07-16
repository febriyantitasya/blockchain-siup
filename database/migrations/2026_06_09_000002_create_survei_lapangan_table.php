<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('survei_lapangan', function (Blueprint $table) {
            $table->id();
            $table->string('no_reg');
            $table->foreign('no_reg')->references('no_reg')->on('permohonan')->onDelete('cascade');
            $table->foreignId('timteknis_id')->nullable()->constrained('users')->onDelete('set null');
            $table->date('jadwal_survei')->nullable();
            $table->json('foto_survei')->nullable();
            $table->text('catatan_survei')->nullable();
            $table->enum('hasil', ['setuju', 'tolak'])->nullable();
            $table->timestamp('surveyed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('survei_lapangan');
    }
};
