// ================================================
//  VERIFIKATOR-APP.JS — Logika Halaman Verifikator
//  Sistem Perizinan SIUP — DPMPTSP Kota Medan
//  Font: Plus Jakarta Sans + Inter
// ================================================

const MENU_VERIFIKATOR = [
  { id: 'dashboard', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`, label: 'Dashboard',          href: 'index.html'  },
  { id: 'daftar',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,    label: 'Daftar Permohonan',  href: 'daftar.html' },
  { id: 'detail',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,    label: 'Periksa Berkas',     href: 'detail.html' },
  { id: 'notifikasi', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`, label: 'Notifikasi', href: 'notifikasi.html' },
  { id: 'riwayat',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/></svg>`, label: 'Riwayat Aktivitas', href: 'riwayat.html' },
  { id: 'profil',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,    label: 'Profil Saya',        href: 'profil.html' }
];

let chain = [];

// ================================================
//  HELPERS
// ================================================
function getSemuaNoReg(c) {
  const seen = new Set();
  c.forEach(b => { if (b.data.noReg && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION) seen.add(b.data.noReg); });
  return [...seen];
}
function getBlokPertama(c, noReg) {
  return c.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
}
function getStatusTerkini(c, noReg) {
  // Skip blok yang tidak punya status (misal: BLOCKCHAIN_INVALID)
  const bloks = c.filter(b => b.data.noReg === noReg && b.data.status != null);
  return bloks.length ? bloks[bloks.length - 1].data.status : null;
}
function cekSudahRevisi(c, noReg) {
  return c.some(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_REVISION);
}
function hitungStats(c) {
  const noRegs = getSemuaNoReg(c);
  let masuk = 0, pending = 0, lolos = 0, tolak = 0, dikembalikan = 0;
  noRegs.forEach(nr => {
    const adaApp = c.some(b => b.data.noReg === nr &&
      (b.data.type === BLOCK_TYPE.PERMIT_APPLICATION || b.data.type === BLOCK_TYPE.PERMIT_REVISION));
    if (!adaApp) return;
    const s = getStatusTerkini(c, nr);
    const adaVerif = c.some(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION);
    // Skip permohonan APPROVED/REJECTED yang tidak pernah ditangani verifikator
    if ((s === 'APPROVED' || s === 'REJECTED') && !adaVerif) return;
    masuk++;
    // Cek keputusan verifikator TERAKHIR
    const bloksVerif = c.filter(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION);
    if (!bloksVerif.length) {
      pending++; // belum diproses verifikator
    } else {
      const lastVerif = bloksVerif[bloksVerif.length - 1];
      if (lastVerif.data.keputusan === 'TOLAK') tolak++;
      else if (lastVerif.data.keputusan === 'KEMBALIKAN') {
        // Cek apakah sudah direvisi pemohon
        const adaRevisi = c.some(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.PERMIT_REVISION && b.timestamp > lastVerif.timestamp);
        if (adaRevisi) pending++; // sudah revisi → kembali menunggu
        else dikembalikan++;
      }
      else if (lastVerif.data.keputusan === 'LOLOS') lolos++;
    }
  });
  return { masuk, pending, lolos, tolak, dikembalikan };
}
function formatTgl(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' });
}
function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

// ================================================
//  INIT DASHBOARD
// ================================================
function getStatusVerifLabel(c, nr) {
  // Ambil blok verifikasi TERAKHIR
  const bloksVerif = c.filter(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION);
  if (!bloksVerif.length) return ['#f59e0b', 'Menunggu'];
  const blokVerif = bloksVerif[bloksVerif.length - 1];
  if (blokVerif.data.keputusan === 'LOLOS') return ['#16a34a', 'Lolos'];
  if (blokVerif.data.keputusan === 'TOLAK') return ['#dc2626', 'Ditolak'];
  if (blokVerif.data.keputusan === 'KEMBALIKAN') {
    // Cek apakah pemohon sudah submit revisi setelah dikembalikan
    const lastKembalikan = bloksVerif[bloksVerif.length - 1];
    const adaRevisi = c.some(b =>
      b.data.noReg === nr &&
      b.data.type === BLOCK_TYPE.PERMIT_REVISION &&
      b.timestamp > lastKembalikan.timestamp
    );
    if (adaRevisi) return ['#f59e0b', 'Menunggu']; // sudah direvisi → kembali menunggu
    return ['#d97706', 'Dikembalikan'];
  }
  return ['#94a3b8', blokVerif.data.keputusan];
}

async function initDashboard() {
  const session = requireAuth('verifikator');
  if (!session) return;

  initSidebar('verifikator', 'dashboard', MENU_VERIFIKATOR);
  renderTopbarUser(session);

  // Greeting date
  const el = document.getElementById('greeting-date');
  if (el) {
    const now = new Date();
    el.innerHTML = now.toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }) +
      '<br>' + now.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' }) + ' WIB';
  }

  const namaDepan = session.namaLengkap.split(' ')[0];
  const sapaNama = document.getElementById('sapa-nama');
  if (sapaNama) sapaNama.textContent = namaDepan;

  chain = await initChain();
  const stats = hitungStats(chain);

  setEl('stat-masuk',   stats.masuk);
  setEl('stat-pending', stats.pending);
  setEl('stat-lolos',   stats.lolos);
  setEl('stat-tolak',   stats.tolak);

  if (stats.pending > 0) {
    const alertEl = document.getElementById('alert-pending');
    if (alertEl) {
      alertEl.style.display = 'flex';
      setEl('alert-count', stats.pending);
    }
  }
}

// ================================================
//  INIT DAFTAR PERMOHONAN
// ================================================
async function initDaftar() {
  const session = requireAuth('verifikator');
  if (!session) return;

  initSidebar('verifikator', 'daftar', MENU_VERIFIKATOR);
  renderTopbarUser(session);

  chain = await initChain();

  // Ambil filter dari URL ?filter=xxx
  const params = new URLSearchParams(window.location.search);
  const filterUrl = params.get('filter') || 'semua';

  // Set tab aktif sesuai URL
  updateTabCounts();
  switchFilter(filterUrl, document.getElementById('tab-' + filterUrl));
}

function updateTabCounts() {
  const stats = hitungStats(chain);
  const noRegs = getSemuaNoReg(chain);
  const semuaRelevan = noRegs.filter(nr =>
    chain.some(b => b.data.noReg === nr &&
      (b.data.type === BLOCK_TYPE.PERMIT_APPLICATION || b.data.type === BLOCK_TYPE.PERMIT_REVISION))
  );

  setEl('cnt-semua',        semuaRelevan.length);
  setEl('cnt-pending',      stats.pending);
  setEl('cnt-dikembalikan', stats.dikembalikan);
  setEl('cnt-lolos',        stats.lolos);
  setEl('cnt-tolak',        stats.tolak);
}

function switchFilter(filter, el) {
  // Update tab aktif
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  const tab = el || document.getElementById('tab-' + filter);
  if (tab) tab.classList.add('active');
  renderTabel(filter);
}

function renderTabel(filter) {
  const noRegs = getSemuaNoReg(chain);
  const relevan = noRegs.filter(nr => {
    const adaApp = chain.some(b => b.data.noReg === nr &&
      (b.data.type === BLOCK_TYPE.PERMIT_APPLICATION || b.data.type === BLOCK_TYPE.PERMIT_REVISION));
    if (!adaApp) return false;
    const s = getStatusTerkini(chain, nr);
    // Kalau PENDING_KEPUTUSAN karena blockchain invalid DAN verifikator belum pernah tangani → sembunyikan
    if (s === 'PENDING_KEPUTUSAN') {
      const blokInvalid = chain.find(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.BLOCKCHAIN_INVALID);
      const sudahTangani = chain.some(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION);
      if (blokInvalid && !sudahTangani) return false;
    }
    return true;
  });

  const filtered = relevan.filter(nr => {
    const s = getStatusTerkini(chain, nr);
    if (filter === 'semua')          return true;
    if (filter === 'pending')        return s === 'PROSES_VERIFIKASI';
    if (filter === 'dikembalikan')   return s === 'DIKEMBALIKAN';
    if (filter === 'lolos')          return ['PROSES_SURVEI','PROSES_KOORDINASI',
      'PROSES_ADMINISTRASI','PROSES_KEPUTUSAN','APPROVED'].includes(s) ||
      (s === 'PENDING_KEPUTUSAN' && chain.some(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION && b.data.keputusan === 'LOLOS'));
    if (filter === 'tolak')          return (s === 'REJECTED' || s === 'PENDING_KEPUTUSAN') && chain.some(b =>
      b.data.noReg === nr && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION && b.data.keputusan === 'TOLAK');
    return true;
  });

  const tbody = document.getElementById('tbl-verifikasi');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6">
      <div class="empty-state">
        <div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></div>
        <h4>Tidak ada permohonan</h4>
        <p>Belum ada data untuk filter ini.</p>
      </div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.reverse().map(nr => {
    const blok    = getBlokPertama(chain, nr);
    const status  = getStatusTerkini(chain, nr);
    const isRevisi= cekSudahRevisi(chain, nr);
    const isPending = status === 'PROSES_VERIFIKASI';
    const [sColor, sLabel] = getStatusVerifLabel(chain, nr);

    return `<tr>
      <td class="td-mono">${nr}</td>
      <td>
        <div style="font-size:13px;font-weight:600;color:var(--gray-800)">${blok?.data?.namaPemohon || '—'}</div>
        <div style="font-size:11px;color:var(--gray-400);font-family:'JetBrains Mono',monospace">${blok?.data?.nik || '—'}</div>
      </td>
      <td style="font-weight:500">${blok?.data?.namaUsaha || '—'}</td>
      <td style="color:var(--gray-500);font-size:12px">${formatTgl(blok?.timestamp)}</td>
      <td>
        <span class="badge" style="background:${sColor}20;color:${sColor};border:1px solid ${sColor}40;padding:3px 10px;border-radius:99px;font-size:11px;font-weight:600">${sLabel}</span>
        ${isRevisi ? '<br><span class="revisi-badge" style="margin-top:5px">↩ Revisi Ke-1</span>' : ''}
      </td>
      <td>
        <a href="detail.html?noreg=${nr}" class="btn btn-sm ${isPending ? 'btn-primary' : 'btn-outline'}">
          ${isPending ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> Periksa' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> Lihat'}
        </a>
      </td>
    </tr>`;
  }).join('');
}

function cariPermohonan() {
  const q = document.getElementById('search-input').value.toLowerCase();
  document.querySelectorAll('#tbl-verifikasi tr').forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// ================================================
//  INIT DETAIL
// ================================================
async function initDetail() {
  const session = requireAuth('verifikator');
  if (!session) return;

  initSidebar('verifikator', 'detail', MENU_VERIFIKATOR);
  renderTopbarUser(session);

  chain = await initChain();

  const params = new URLSearchParams(window.location.search);
  const noReg  = params.get('noreg');

  if (!noReg) { window.location.href = 'daftar.html'; return; }

  setEl('topbar-title', `Periksa: ${noReg}`);
  setEl('breadcrumb',   `Verifikator / Daftar / ${noReg}`);

  renderPanelInfo(noReg, session);
  renderPanelChain(noReg);
}

function switchDetailTab(tab) {
  document.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('dtab-' + tab).classList.add('active');
  document.getElementById('panel-info').style.display  = tab === 'info'  ? '' : 'none';
  document.getElementById('panel-chain').style.display = tab === 'chain' ? '' : 'none';
}

function renderPanelInfo(noReg, session) {
  const blokAwal   = getBlokPertama(chain, noReg);
  const blokRevisi = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_REVISION);
  const dataAktif  = blokRevisi?.data || blokAwal?.data;
  const status     = getStatusTerkini(chain, noReg);
  const sudahRevisi= cekSudahRevisi(chain, noReg);
  const bisaKeputusan = status === 'PROSES_VERIFIKASI';

  if (!blokAwal) {
    document.getElementById('detail-container').innerHTML =
      `<div class="info-box warning"><span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span><span>Permohonan tidak ditemukan.</span></div>`;
    return;
  }

  document.getElementById('detail-container').innerHTML = `

    <!-- Status Info -->
    <div class="info-box ${bisaKeputusan ? 'warning' : 'info'}" style="margin-bottom:20px">
      <span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></span>
      <div>
        <strong>Status: </strong>${statusBadge(status)}
        ${sudahRevisi ? '<br><span style="font-size:12px;color:var(--danger)">Ini adalah revisi ke-1 (terakhir). Jika ditolak → permohonan diteruskan ke Kepala Dinas untuk keputusan penolakan resmi.</span>' : ''}
      </div>
    </div>

    <!-- Tombol Kembali -->
    <div style="margin-bottom:18px">
      <a href="daftar.html" class="btn btn-outline btn-sm">← Kembali ke Daftar</a>
    </div>

    <!-- Data Pemohon -->
    <div class="detail-section">
      <div class="detail-section-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> Data Pemohon</div>
      <div class="detail-grid">
        <div><div class="dg-key">Nama Pemohon</div><div class="dg-val">${dataAktif?.namaPemohon || '—'}</div></div>
        <div><div class="dg-key">NIK</div><div class="dg-val mono">${dataAktif?.nik || '—'}</div></div>
        <div><div class="dg-key">No. HP</div><div class="dg-val">${dataAktif?.noHp || '—'}</div></div>
        <div><div class="dg-key">Email</div><div class="dg-val">${dataAktif?.email || '—'}</div></div>
        <div><div class="dg-key">Kecamatan</div><div class="dg-val">${dataAktif?.kecamatan || '—'}</div></div>
        <div><div class="dg-key">Kelurahan</div><div class="dg-val">${dataAktif?.kelurahan || '—'}</div></div>
        <div><div class="dg-key">Alamat</div><div class="dg-val">${dataAktif?.alamat || '—'}</div></div>
      </div>
    </div>

    <!-- Data Usaha -->
    <div class="detail-section">
      <div class="detail-section-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg> Data Usaha</div>
      <div class="detail-grid">
        <div><div class="dg-key">Nama Usaha</div><div class="dg-val">${dataAktif?.namaUsaha || '—'}</div></div>
        <div><div class="dg-key">Jenis Usaha</div><div class="dg-val">${dataAktif?.jenisUsaha || '—'}</div></div>
        <div><div class="dg-key">Bidang Usaha</div><div class="dg-val">${dataAktif?.bidangUsaha || '—'}</div></div>
        <div><div class="dg-key">Modal Usaha</div><div class="dg-val">${fmtRupiah(dataAktif?.modal)}</div></div>
        <div><div class="dg-key">Tenaga Kerja</div><div class="dg-val">${dataAktif?.jumlahTK || '0'} orang</div></div>
        <div><div class="dg-key">Alamat Usaha</div><div class="dg-val">${dataAktif?.alamatUsaha || '—'}</div></div>
      </div>
    </div>

    <!-- Dokumen -->
    <div class="detail-section">
      <div class="detail-section-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Dokumen Dilampirkan</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${(dataAktif?.dokumen || []).length > 0
          ? (dataAktif.dokumen).map(d => {
              const nama    = typeof d === 'object' ? d.jenis : d;
              const url     = typeof d === 'object' ? d.url : null;
              const label   = nama.charAt(0).toUpperCase() + nama.slice(1);
              return url
                ? `<a href="${url}" target="_blank" style="background:var(--success-bg);border:1px solid var(--success-bdr);color:var(--success);
                    font-size:11.5px;font-weight:600;padding:4px 12px;border-radius:99px;text-decoration:none"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:11px;height:11px;margin-right:3px"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg> ${label}</a>`
                : `<span style="background:var(--success-bg);border:1px solid var(--success-bdr);color:var(--success);
                    font-size:11.5px;font-weight:600;padding:4px 12px;border-radius:99px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:11px;height:11px;margin-right:3px"><polyline points="20 6 9 17 4 12"/></svg> ${label}</span>`;
            }).join('')
          : '<span style="color:var(--gray-400);font-size:13px">Tidak ada dokumen terlampir</span>'
        }
      </div>
    </div>

    <!-- Catatan Revisi (jika ada) -->
    ${blokRevisi ? `
    <div class="info-box warning">
      <span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></span>
      <div>
        <strong>Catatan Perbaikan Pemohon:</strong><br>
        ${blokRevisi.data.catatanRevisi || 'Tidak ada catatan.'}
      </div>
    </div>` : ''}

    <!-- Keputusan -->
    ${bisaKeputusan ? `
    <div class="keputusan-section">
      <h4><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Berikan Keputusan Verifikasi</h4>
      <div class="form-group">
        <label class="form-label">Catatan untuk Pemohon <span class="req">*</span></label>
        <textarea class="form-control" id="inp-catatan" rows="3"
          placeholder="Wajib diisi minimal 10 karakter sebelum memberikan keputusan..."
          oninput="toggleKeputusanBtn()"></textarea>
        <div class="form-hint" id="catatan-hint" style="color:var(--danger);display:none">
          Catatan wajib diisi minimal 10 karakter.
        </div>
      </div>
      <div class="info-box info" style="margin-bottom:14px">
        <span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><rect x="2" y="2" width="9" height="9" rx="1"/><rect x="13" y="2" width="9" height="9" rx="1"/><rect x="2" y="13" width="9" height="9" rx="1"/><rect x="13" y="13" width="9" height="9" rx="1"/></svg></span>
        <span>Isi catatan terlebih dahulu untuk mengaktifkan tombol keputusan. Keputusan <strong>tidak dapat dibatalkan</strong> setelah dimining.</span>
      </div>
      <div class="keputusan-buttons">
        <button class="btn btn-success" id="btn-lolos" disabled
          onclick="keputusanLolos('${noReg}', ${sudahRevisi})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="20 6 9 17 4 12"/></svg> Loloskan ke Tim Teknis
        </button>
        ${!sudahRevisi ? `
        <button class="btn btn-warning" id="btn-kembalikan" disabled
          onclick="keputusanKembalikan('${noReg}', false)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.49"/></svg> Kembalikan ke Pemohon
        </button>` : ''}
        <button class="btn btn-danger" id="btn-tolak" disabled
          onclick="keputusanTolak('${noReg}')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> Tolak Permohonan
        </button>
      </div>
    </div>` : `
    <div style="margin-top:16px">
      <a href="daftar.html" class="btn btn-outline">← Kembali ke Daftar</a>
    </div>`}
  `;
}

function renderPanelChain(noReg) {
  const bloks = chain.filter(b => b.data.noReg === noReg);

  if (bloks.length === 0) {
    document.getElementById('chain-container').innerHTML =
      `<div class="info-box warning"><span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span><span>Tidak ada blok blockchain untuk permohonan ini.</span></div>`;
    return;
  }

  const typeLabel = {
    PERMIT_APPLICATION    : 'Permohonan Awal',
    PERMIT_REVISION       : 'Revisi Pemohon',
    VERIFICATION_DECISION : 'Keputusan Verifikator',
    FIELD_SURVEY          : 'Survei Tim Teknis',
    COORDINATOR_DECISION  : 'Keputusan Koordinator',
    SECRETARY_DECISION    : 'Keputusan Sekretaris',
    HEAD_DECISION         : 'Keputusan Kepala Dinas',
    SIUP_ISSUED           : 'SIUP Diterbitkan',
    FINAL_REJECTION       : 'Penolakan Final',
    GENESIS               : 'Genesis Block'
  };

  document.getElementById('chain-container').innerHTML = `
    <div class="chain-panel">
      <div class="chain-panel-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><rect x="2" y="2" width="9" height="9" rx="1"/><rect x="13" y="2" width="9" height="9" rx="1"/><rect x="2" y="13" width="9" height="9" rx="1"/><rect x="13" y="13" width="9" height="9" rx="1"/></svg> Riwayat Blockchain — ${noReg}</div>
      <div style="font-size:12px;color:#4a8ab5;margin-bottom:18px">
        Total ${bloks.length} blok terkait permohonan ini
      </div>
      ${bloks.map((b, i) => `
        <div class="blok-item">
          <div class="blok-item-header">
            <span class="blok-type">${typeLabel[b.data.type] || b.data.type}</span>
            <span class="blok-index">Block #${b.index}</span>
          </div>
          <div class="blok-time" style="margin-bottom:10px;font-size:11px;color:#4a6a8a">
            ${formatDateTime(b.timestamp)} · Nonce: ${b.nonce?.toLocaleString('id-ID') || '0'}
          </div>
          <div class="blok-hash">hash&nbsp;&nbsp;: ${b.hash}</div>
          <div class="blok-prev">prev&nbsp;&nbsp;: ${b.prevHash}</div>
          ${b.data.status ? `<div class="blok-nonce">status: ${b.data.status}</div>` : ''}
        </div>
        ${i < bloks.length - 1 ? '<div style="text-align:center;color:#4a6a8a;font-size:20px;margin:4px 0">↕</div>' : ''}
      `).join('')}
    </div>
  `;
}

// ================================================
//  KEPUTUSAN VERIFIKATOR
// ================================================
//  TOGGLE TOMBOL KEPUTUSAN
// ================================================
function toggleKeputusanBtn() {
  const catatan = document.getElementById('inp-catatan')?.value.trim() || '';
  const valid   = catatan.length >= 10;
  const hint    = document.getElementById('catatan-hint');

  ['btn-lolos','btn-kembalikan','btn-tolak'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = !valid;
  });

  if (hint) hint.style.display = catatan.length > 0 && !valid ? 'block' : 'none';
}

// ================================================
async function keputusanLolos(noReg, sudahRevisi) {
  if (!await assertBlockchainValid(noReg)) return;
  const session = getSession();
  const catatan = document.getElementById('inp-catatan')?.value.trim() || '—';

  showMiningOverlay('Mining Keputusan Verifikator...', 'Keputusan diproses ke blockchain');
  try {
    await addBlock(chain, {
      type            : BLOCK_TYPE.VERIFICATION_DECISION,
      noReg,
      status          : 'PROSES_SURVEI',
      keputusan       : 'LOLOS',
      catatan,
      verifikatorId   : session.id,
      verifikatorNama : session.namaLengkap,
      putaran         : sudahRevisi ? 2 : 1
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Silakan refresh halaman.', 'danger');
    return;
  }
  hideMiningOverlay();

  showToast(`Permohonan ${noReg} diteruskan ke Tim Teknis!`, 'success');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

async function keputusanKembalikan(noReg, sudahRevisi) {
  if (!await assertBlockchainValid(noReg)) return;
  const session = getSession();
  const catatan = document.getElementById('inp-catatan')?.value.trim();

  showMiningOverlay('Mining Blok Pengembalian...', 'Berkas dikembalikan ke pemohon');
  try {
    await addBlock(chain, {
      type            : BLOCK_TYPE.VERIFICATION_DECISION,
      noReg,
      status          : 'DIKEMBALIKAN',
      keputusan       : 'KEMBALIKAN',
      catatan,
      verifikatorId   : session.id,
      verifikatorNama : session.namaLengkap,
      putaran         : 1
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Silakan refresh halaman.', 'danger');
    return;
  }
  hideMiningOverlay();
  showToast(`Berkas ${noReg} dikembalikan ke pemohon.`, 'warning');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

async function keputusanTolak(noReg) {
  if (!await assertBlockchainValid(noReg)) return;
  const session = getSession();
  const catatan = document.getElementById('inp-catatan')?.value.trim();
  const sudahRevisi = cekSudahRevisi(chain, noReg);

  showMiningOverlay('Mining Blok Penolakan...', 'Keputusan penolakan diteruskan ke Kepala Dinas');
  try {
    await addBlock(chain, {
      type            : BLOCK_TYPE.VERIFICATION_DECISION,
      noReg,
      status          : 'PENDING_KEPUTUSAN',
      keputusan       : 'TOLAK',
      catatan,
      verifikatorId   : session.id,
      verifikatorNama : session.namaLengkap,
      putaran         : sudahRevisi ? 2 : 1
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Silakan refresh halaman.', 'danger');
    return;
  }
  hideMiningOverlay();
  showToast(`Permohonan ${noReg} ditolak & diteruskan ke Kepala Dinas.`, 'warning');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

// ================================================
//  PROFIL
// ================================================
async function initProfil() {
  const session = requireAuth('verifikator');
  if (!session) return;

  initSidebar('verifikator', 'profil', MENU_VERIFIKATOR);
  renderTopbarUser(session);

  chain = await initChain();

  const stats   = hitungStats(chain);
  const initials= session.namaLengkap.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  document.getElementById('profil-container').innerHTML = `

    <!-- Header Profil -->
    <div class="profil-header">
      <div class="profil-avatar-lg">${initials}</div>
      <div class="profil-meta">
        <h3>${session.namaLengkap}</h3>
        <p>NIP: ${session.nip || '—'}</p>
        <p>${session.jabatan || 'Staf Verifikator'}</p>
        <div class="profil-role-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> Verifikator</div>
      </div>
    </div>

    <!-- Statistik Aktivitas -->
    <div class="detail-section" style="margin-bottom:14px">
      <div class="detail-section-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> Statistik Aktivitas</div>
      <div class="detail-grid">
        <div><div class="dg-key">Total Permohonan Ditangani</div><div class="dg-val" style="font-size:20px;font-weight:800;color:var(--navy)">${stats.masuk}</div></div>
        <div><div class="dg-key">Menunggu Verifikasi</div><div class="dg-val" style="font-size:20px;font-weight:800;color:var(--warning)">${stats.pending}</div></div>
        <div><div class="dg-key">Lolos Verifikasi</div><div class="dg-val" style="font-size:20px;font-weight:800;color:var(--success)">${stats.lolos}</div></div>
        <div><div class="dg-key">Ditolak/Dikembalikan</div><div class="dg-val" style="font-size:20px;font-weight:800;color:var(--danger)">${stats.tolak}</div></div>
      </div>
    </div>

    <!-- Form Edit Profil -->
    <div class="detail-section">
      <div class="detail-section-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> Edit Informasi Profil</div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Nama Lengkap</label>
          <input class="form-control" id="pf-nama" type="text" value="${session.namaLengkap}" placeholder="Nama lengkap"/>
        </div>
        <div class="form-group">
          <label class="form-label">NIP</label>
          <input class="form-control" id="pf-nip" type="text" value="${session.nip || ''}" placeholder="Nomor Induk Pegawai"/>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Jabatan</label>
        <input class="form-control" id="pf-jabatan" type="text" value="${session.jabatan || ''}" placeholder="Jabatan"/>
      </div>

      <div style="border-top:1px solid var(--gray-100);margin:18px 0;padding-top:18px">
        <div class="form-group" style="margin-bottom:8px">
          <label class="form-label">Password Baru <span style="color:var(--gray-400);font-weight:400">(kosongkan jika tidak ingin mengubah)</span></label>
          <input class="form-control" id="pf-pass" type="password" placeholder="Password baru (min. 6 karakter)"/>
        </div>
        <div class="form-group">
          <label class="form-label">Konfirmasi Password Baru</label>
          <input class="form-control" id="pf-pass2" type="password" placeholder="Ulangi password baru"/>
        </div>
      </div>

      <div id="profil-error" class="info-box danger" style="display:none;margin-bottom:14px">
        <span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></span><span id="profil-error-msg"></span>
      </div>

      <button class="btn btn-primary" onclick="simpanProfil()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Simpan Perubahan</button>
    </div>
  `;
}

async function simpanProfil() {
  const session  = getSession();
  const nama     = document.getElementById('pf-nama').value.trim();
  const nip      = document.getElementById('pf-nip').value.trim();
  const jabatan  = document.getElementById('pf-jabatan').value.trim();
  const pass     = document.getElementById('pf-pass').value;
  const pass2    = document.getElementById('pf-pass2').value;
  const errEl    = document.getElementById('profil-error');
  const errMsg   = document.getElementById('profil-error-msg');

  errEl.style.display = 'none';

  if (!nama) { errEl.style.display='flex'; errMsg.textContent='Nama tidak boleh kosong.'; return; }
  if (pass && pass.length < 6) { errEl.style.display='flex'; errMsg.textContent='Password minimal 6 karakter.'; return; }
  if (pass && pass !== pass2) { errEl.style.display='flex'; errMsg.textContent='Konfirmasi password tidak cocok.'; return; }

  const payload = { id: session.id, namaLengkap: nama, nip, jabatan };
  if (pass) payload.password = pass;

  const result = await updateProfil(payload);
  if (!result.ok) {
    errEl.style.display = 'flex';
    errMsg.textContent = result.msg || 'Gagal menyimpan profil.';
    return;
  }

  renderTopbarUser(getSession());
  showToast('Profil berhasil disimpan!', 'success');
  setTimeout(() => initProfil(), 800);
}

// ================================================
//  UTILITY
// ================================================
function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
