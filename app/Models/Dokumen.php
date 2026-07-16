<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Dokumen extends Model
{
    protected $table = 'dokumen';
    protected $fillable = ['no_reg','jenis','url','filename','uploaded_by'];

    public function permohonan() {
        return $this->belongsTo(Permohonan::class, 'no_reg', 'no_reg');
    }
}
