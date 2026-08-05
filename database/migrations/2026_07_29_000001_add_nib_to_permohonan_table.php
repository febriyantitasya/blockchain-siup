<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('permohonan', function (Blueprint $table) {
            $table->string('nib')->nullable()->index()->after('no_reg');
        });
    }

    public function down(): void {
        Schema::table('permohonan', function (Blueprint $table) {
            $table->dropIndex(['nib']);
            $table->dropColumn('nib');
        });
    }
};
