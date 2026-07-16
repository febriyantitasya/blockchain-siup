<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class RiwayatStatus extends Model
{
    protected $table = 'riwayat_status';
    protected $fillable = ['no_reg','user_id','status_lama','status_baru','aktor_role','catatan','changed_at'];
    protected $casts = ['changed_at' => 'datetime'];

    public function permohonan() {
        return $this->belongsTo(Permohonan::class, 'no_reg', 'no_reg');
    }
}
