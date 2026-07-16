<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class SuratKeputusan extends Model
{
    protected $table = 'surat_keputusan';
    protected $fillable = ['no_reg','kepaladinas_id','jenis','file_url','filename','diterbitkan_at'];
    protected $casts = ['diterbitkan_at' => 'datetime'];

    public function permohonan() {
        return $this->belongsTo(Permohonan::class, 'no_reg', 'no_reg');
    }
}
