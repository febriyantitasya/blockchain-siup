<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BlockchainBlock extends Model
{
    protected $table = 'blockchain_blocks';

    protected $fillable = [
        'block_index',
        'no_reg',
        'type',
        'data',
        'prev_hash',
        'hash',
        'nonce',
        'status',
        'mined_at'
    ];

    protected $casts = [
        'data'     => 'array',
        'mined_at' => 'datetime'
    ];

    public function permohonan()
    {
        return $this->belongsTo(Permohonan::class, 'no_reg', 'no_reg');
    }
}