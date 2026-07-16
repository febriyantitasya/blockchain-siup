<?php

namespace App\Http\Controllers;

use App\Models\JadwalSurvei;
use Illuminate\Http\Request;

class JadwalSurveiController extends Controller
{
    // Ambil semua jadwal survei (untuk halaman Jadwal Survei & notifikasi)
    public function index()
    {
        $jadwal = JadwalSurvei::orderBy('tanggal_survei')->get();
        return response()->json(['ok' => true, 'data' => $jadwal]);
    }

    // Buat atau update jadwal (1 permohonan = 1 jadwal aktif)
    public function store(Request $request)
    {
        $request->validate([
            'noReg'         => 'required|string',
            'tanggalSurvei' => 'required|date',
            'reminder'      => 'required|in:H-1,H',
            'timTeknisId'   => 'nullable|integer',
        ]);

        $jadwal = JadwalSurvei::updateOrCreate(
            ['no_reg' => $request->noReg],
            [
                'timteknis_id'   => $request->timTeknisId,
                'tanggal_survei' => $request->tanggalSurvei,
                'reminder'       => $request->reminder,
                'status'         => 'aktif',
            ]
        );

        return response()->json(['ok' => true, 'data' => $jadwal]);
    }

    // Batalkan jadwal
    public function batalkan(Request $request)
    {
        $request->validate(['noReg' => 'required|string']);

        $jadwal = JadwalSurvei::where('no_reg', $request->noReg)->first();
        if (!$jadwal) {
            return response()->json(['ok' => false, 'msg' => 'Jadwal tidak ditemukan'], 404);
        }

        $jadwal->status = 'dibatalkan';
        $jadwal->save();

        return response()->json(['ok' => true, 'data' => $jadwal]);
    }
}
