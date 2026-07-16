<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('surat_keputusan', function (Blueprint $table) {
            $table->string('nomor_surat')->nullable()->after('jenis');
        });
    }

    public function down(): void {
        Schema::table('surat_keputusan', function (Blueprint $table) {
            $table->dropColumn('nomor_surat');
        });
    }
};
