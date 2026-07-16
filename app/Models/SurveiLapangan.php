<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class SurveiLapangan extends Model
{
    protected $table = 'survei_lapangan';
    protected $fillable = ['no_reg','timteknis_id','jadwal_survei','foto_survei','catatan_survei','hasil','surveyed_at'];
    protected $casts = ['foto_survei' => 'array', 'surveyed_at' => 'datetime'];

    public function permohonan() {
        return $this->belongsTo(Permohonan::class, 'no_reg', 'no_reg');
    }
}
