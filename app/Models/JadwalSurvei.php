<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JadwalSurvei extends Model
{
    protected $table = 'jadwal_survei';

    protected $fillable = [
        'no_reg',
        'timteknis_id',
        'tanggal_survei',
        'reminder',
        'status',
    ];

    protected $casts = [
        'tanggal_survei' => 'date',
    ];

    public function permohonan()
    {
        return $this->belongsTo(Permohonan::class, 'no_reg', 'no_reg');
    }

    public function timTeknis()
    {
        return $this->belongsTo(User::class, 'timteknis_id');
    }
}
