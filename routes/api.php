<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PermohonanController;
use App\Http\Controllers\JadwalSurveiController;
use App\Http\Controllers\BlockchainController;
use App\Http\Controllers\AdminController;

// ── AUTH ──
Route::post('/register',        [AuthController::class, 'register']);
Route::post('/login',           [AuthController::class, 'login']);
Route::post('/profil/update',   [AuthController::class, 'updateProfil']);
Route::post('/profil/foto',      [AuthController::class, 'uploadFotoProfil']);
Route::get('/staf',             [AuthController::class, 'getStaf']);

// ── PERMOHONAN ──
Route::get('/permohonan/last-noreg',     [PermohonanController::class, 'lastNoReg']);
Route::get('/permohonan',                [PermohonanController::class, 'index']);
Route::post('/permohonan',               [PermohonanController::class, 'store']);
Route::get('/permohonan/user/{id}',      [PermohonanController::class, 'byUser']);
Route::get('/permohonan/cek-nib',        [PermohonanController::class, 'cekNib']);
Route::get('/permohonan/{noReg}',        [PermohonanController::class, 'show']);
Route::put('/permohonan/{noReg}/status', [PermohonanController::class, 'updateStatus']);
Route::post('/upload/dokumen',           [PermohonanController::class, 'uploadDokumen']);

// ── JADWAL SURVEI ──
Route::get('/jadwal-survei',          [JadwalSurveiController::class, 'index']);
Route::post('/jadwal-survei',         [JadwalSurveiController::class, 'store']);
Route::post('/jadwal-survei/batalkan', [JadwalSurveiController::class, 'batalkan']);

// ── BLOCKCHAIN ──
Route::get('/blockchain',          [BlockchainController::class, 'index']);
Route::post('/blockchain',         [BlockchainController::class, 'store']);
Route::get('/blockchain/last',     [BlockchainController::class, 'lastBlock']);
Route::get('/blockchain/validate', [BlockchainController::class, 'validate']);
Route::post('/blockchain/regenerate-logs', [BlockchainController::class, 'regenerateLogs']);
Route::get('/blockchain/log/status', [BlockchainController::class, 'getStatusFromLog']);
Route::get('/blockchain/riwayat-aktivitas', [BlockchainController::class, 'getRiwayatAktivitas']);
Route::get('/blockchain/{noReg}',  [BlockchainController::class, 'byNoReg']);

// ── SURAT ──
Route::get('/surat',  [PermohonanController::class, 'getSurat']);
Route::get('/surat-list', [PermohonanController::class, 'getSuratList']);
Route::get('/surat-invalid-list', [PermohonanController::class, 'getSuratInvalidList']);
Route::get('/surat-persetujuan-list', [PermohonanController::class, 'getSuratPersetujuanList']);
Route::get('/surat-penolakan-list', [PermohonanController::class, 'getSuratPenolakanList']);
Route::get('/surat-persetujuan-list', [PermohonanController::class, 'getSuratPersetujuanList']);
Route::get('/surat-penolakan-list', [PermohonanController::class, 'getSuratPenolakanList']);

// ── ADMIN ──
// Dashboard & System Health
Route::get('/admin/dashboard',     [AdminController::class, 'dashboard']);
Route::get('/admin/system-health', [AdminController::class, 'systemHealth']);

// Kelola Staf
Route::get('/admin/staf',              [AdminController::class, 'getStaf']);
Route::post('/admin/staf',             [AdminController::class, 'tambahStaf']);
Route::put('/admin/staf/{id}',         [AdminController::class, 'editStaf']);
Route::post('/admin/staf/{id}/toggle', [AdminController::class, 'toggleAktifStaf']);

// Kelola Pemohon
Route::get('/admin/pemohon',                  [AdminController::class, 'getPemohon']);
Route::post('/admin/pemohon/{id}/toggle',     [AdminController::class, 'toggleAktifPemohon']);

// Log Aktivitas
Route::get('/admin/log', [AdminController::class, 'getLog']);

// Master Jenis Usaha (Admin)
Route::get('/admin/jenis-usaha',              [AdminController::class, 'getJenisUsaha']);
Route::post('/admin/jenis-usaha',             [AdminController::class, 'tambahJenisUsaha']);
Route::put('/admin/jenis-usaha/{id}',         [AdminController::class, 'editJenisUsaha']);
Route::post('/admin/jenis-usaha/{id}/toggle', [AdminController::class, 'toggleJenisUsaha']);

// Jenis Usaha — endpoint PUBLIK untuk dropdown ajukan.html (taruh di luar group admin, tanpa proteksi)
Route::get('/jenis-usaha', [AdminController::class, 'getJenisUsahaAktif']);