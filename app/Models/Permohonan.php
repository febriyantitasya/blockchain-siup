<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Permohonan extends Model
{
    protected $table = 'permohonan';

    protected $fillable = [
        'no_reg',
        'nib',
        'user_id',
        'nama_pemohon',
        'nik',
        'no_hp',
        'email',
        'kecamatan',
        'kelurahan',
        'alamat',
        'nama_usaha',
        'jenis_usaha',
        'bidang_usaha',
        'modal',
        'jumlah_tk',
        'alamat_usaha',
        'dokumen',
        'status'
    ];

    protected $casts = [
        'dokumen' => 'array'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function blocks()
    {
        return $this->hasMany(BlockchainBlock::class, 'no_reg', 'no_reg');
    }
}
