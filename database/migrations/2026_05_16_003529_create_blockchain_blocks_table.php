<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('blockchain_blocks', function (Blueprint $table) {
            $table->id();
            $table->integer('block_index');
            $table->string('no_reg')->nullable();
            $table->string('type');
            $table->json('data');
            $table->string('prev_hash');
            $table->string('hash');
            $table->bigInteger('nonce')->default(0);
            $table->string('status')->nullable();
            $table->timestamp('mined_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('blockchain_blocks');
    }
};