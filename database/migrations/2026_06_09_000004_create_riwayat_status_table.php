<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('riwayat_status', function (Blueprint $table) {
            $table->id();
            $table->string('no_reg');
            $table->foreign('no_reg')->references('no_reg')->on('permohonan')->onDelete('cascade');
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->string('status_lama')->nullable();
            $table->string('status_baru');
            $table->string('aktor_role')->nullable();
            $table->text('catatan')->nullable();
            $table->timestamp('changed_at')->useCurrent();
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('riwayat_status');
    }
};
