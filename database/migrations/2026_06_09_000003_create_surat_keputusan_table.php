<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('surat_keputusan', function (Blueprint $table) {
            $table->id();
            $table->string('no_reg');
            $table->foreign('no_reg')->references('no_reg')->on('permohonan')->onDelete('cascade');
            $table->foreignId('kepaladinas_id')->nullable()->constrained('users')->onDelete('set null');
            $table->enum('jenis', ['persetujuan', 'penolakan']);
            $table->string('file_url')->nullable();
            $table->string('filename')->nullable();
            $table->timestamp('diterbitkan_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('surat_keputusan');
    }
};
