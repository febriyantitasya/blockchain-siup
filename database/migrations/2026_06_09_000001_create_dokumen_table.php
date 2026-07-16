<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('dokumen', function (Blueprint $table) {
            $table->id();
            $table->string('no_reg');
            $table->foreign('no_reg')->references('no_reg')->on('permohonan')->onDelete('cascade');
            $table->string('jenis'); // ktp, npwp, domisili, foto
            $table->string('url');
            $table->string('filename')->nullable();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('dokumen');
    }
};
