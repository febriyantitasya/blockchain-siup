// ================================================
//  SEKRETARIS-APP.JS — Logika Halaman Sekretaris
//  Sistem Perizinan SIUP — DPMPTSP Kota Medan
//  Font: Plus Jakarta Sans + Inter
// ================================================

const MENU_SEKRETARIS = [
  { id: 'dashboard', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`, label: 'Dashboard',         href: 'index.html'   },
  { id: 'daftar',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`, label: 'Daftar Permohonan', href: 'daftar.html'  },
  { id: 'detail',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`, label: 'Detail Berkas',     href: 'detail.html'  },
  { id: 'laporan',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`, label: 'Laporan Rekap',     href: 'laporan.html' },
  { id: 'notifikasi', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`, label: 'Notifikasi',       href: 'notifikasi.html' },
  { id: 'riwayat',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/></svg>`, label: 'Riwayat Aktivitas', href: 'riwayat.html'    },
  { id: 'profil',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`, label: 'Profil Saya',       href: 'profil.html'  }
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
function formatTgl(iso)      { if (!iso) return '—'; return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' }); }
function formatDateTime(iso) { if (!iso) return '—'; return new Date(iso).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }); }
function setEl(id, val)      { const el = document.getElementById(id); if (el) el.textContent = val; }

function getStatusSekreLabel(c, nr) {
  const blokSekre = c.find(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.SECRETARY_DECISION);
  if (!blokSekre) return ['#be185d', 'Menunggu'];
  if (blokSekre.data.keputusan === 'SETUJU') return ['#16a34a', 'Disetujui'];
  if (blokSekre.data.keputusan === 'TOLAK') return ['#dc2626', 'Ditolak'];
  return ['#94a3b8', blokSekre.data.keputusan];
}

function isRelevanSekretaris(c, noReg) {
  const s = getStatusTerkini(c, noReg);
  // PENDING_KEPUTUSAN — tampil kalau sekretaris pernah tangani (tolak) atau blockchain invalid
  if (s === 'PENDING_KEPUTUSAN') {
    // Kalau sekretaris sudah pernah kasih keputusan — tetap tampil (read-only)
    if (c.some(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.SECRETARY_DECISION)) return true;
    // Kalau blockchain invalid — sembunyikan dari sekretaris
    return false;
  }
  const statusRelevan = ['PROSES_ADMINISTRASI','PROSES_KEPUTUSAN','APPROVED'];
  if (statusRelevan.includes(s)) return true;
  if (s === 'REJECTED') return c.some(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.SECRETARY_DECISION);
  return false;
}

function hitungStats(c) {
  const noRegs = getSemuaNoReg(c);
  let total = 0, menunggu = 0, setuju = 0, tolak = 0;
  noRegs.forEach(nr => {
    if (!isRelevanSekretaris(c, nr)) return;
    total++;
    // Berdasarkan keputusan sekretaris saja
    const blokSekre = c.find(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.SECRETARY_DECISION);
    if (!blokSekre) {
      menunggu++; // belum diproses sekretaris
    } else if (blokSekre.data.keputusan === 'SETUJU') {
      setuju++;
    } else if (blokSekre.data.keputusan === 'TOLAK') {
      tolak++;
    }
  });
  return { total, menunggu, setuju, tolak };
}

// ================================================
//  INIT DASHBOARD
// ================================================
async function initDashboard() {
  const session = requireAuth('sekretaris');
  if (!session) return;

  initSidebar('sekretaris', 'dashboard', MENU_SEKRETARIS);
  renderTopbarUser(session);

  const el = document.getElementById('greeting-date');
  if (el) {
    const now = new Date();
    el.innerHTML = now.toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }) +
      '<br>' + now.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' }) + ' WIB';
  }
  setEl('sapa-nama', session.namaLengkap.split(' ')[0]);

  chain = await initChain();
  const stats = hitungStats(chain);

  setEl('stat-total',    stats.total);
  setEl('stat-menunggu', stats.menunggu);
  setEl('stat-setuju',   stats.setuju);
  setEl('stat-tolak',    stats.tolak);

  if (stats.menunggu > 0) {
    const alertEl = document.getElementById('alert-menunggu');
    if (alertEl) { alertEl.style.display = 'flex'; setEl('alert-count', stats.menunggu); }
  }
}

// ================================================
//  INIT DAFTAR
// ================================================
async function initDaftar() {
  const session = requireAuth('sekretaris');
  if (!session) return;

  initSidebar('sekretaris', 'daftar', MENU_SEKRETARIS);
  renderTopbarUser(session);

  chain = await initChain();

  const params    = new URLSearchParams(window.location.search);
  const filterUrl = params.get('filter') || 'semua';

  updateTabCounts();
  switchFilter(filterUrl, document.getElementById('tab-' + filterUrl));
}

function updateTabCounts() {
  const stats = hitungStats(chain);
  setEl('cnt-semua',    stats.total);
  setEl('cnt-menunggu', stats.menunggu);
  setEl('cnt-setuju',   stats.setuju);
  setEl('cnt-tolak',    stats.tolak);
}

function switchFilter(filter, el) {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  const tab = el || document.getElementById('tab-' + filter);
  if (tab) tab.classList.add('active');
  renderTabel(filter);
}

function renderTabel(filter) {
  const noRegs  = getSemuaNoReg(chain);
  const relevan = noRegs.filter(nr => isRelevanSekretaris(chain, nr));

  const filtered = relevan.filter(nr => {
    const s = getStatusTerkini(chain, nr);
    if (filter === 'semua')    return true;
    if (filter === 'menunggu') return ['PROSES_ADMINISTRASI'].includes(s);
    if (filter === 'setuju')   return ['PROSES_KEPUTUSAN','PROSES_KEPUTUSAN','APPROVED'].includes(s);
    if (filter === 'tolak')    return s === 'REJECTED';
    return true;
  });

  const tbody = document.getElementById('tbl-sekretaris');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7">
      <div class="empty-state">
        <div class="empty-icon"></div>
        <h4>Tidak ada permohonan</h4>
        <p>Belum ada data untuk filter ini.</p>
      </div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.reverse().map(nr => {
    const blok   = getBlokPertama(chain, nr);
    const status = getStatusTerkini(chain, nr);
    const isBaru = ['PROSES_ADMINISTRASI'].includes(status);

    return `<tr>
      <td class="td-mono">${nr}</td>
      <td>
        <div style="font-size:13px;font-weight:600;color:var(--gray-800)">${blok?.data?.namaPemohon || '—'}</div>
        <div style="font-size:11px;color:var(--gray-400);font-family:'JetBrains Mono',monospace">${blok?.data?.nik || '—'}</div>
      </td>
      <td style="font-weight:500">${blok?.data?.namaUsaha || '—'}</td>
      <td style="color:var(--gray-600)">${blok?.data?.jenisUsaha || '—'}</td>
      <td style="color:var(--gray-500);font-size:12px">${formatTgl(blok?.timestamp)}</td>
      <td><span class="badge" style="background:${getStatusSekreLabel(chain,nr)[0]}20;color:${getStatusSekreLabel(chain,nr)[0]};border:1px solid ${getStatusSekreLabel(chain,nr)[0]}40;padding:3px 10px;border-radius:99px;font-size:11px;font-weight:600">${getStatusSekreLabel(chain,nr)[1]}</span></td>
      <td>
        <a href="detail.html?noreg=${nr}" class="btn btn-sm ${isBaru ? 'btn-primary' : 'btn-outline'}"
          style="${isBaru ? 'background:var(--c-sekretaris);border-color:var(--c-sekretaris)' : ''}">
          ${isBaru ? 'Beri Keputusan' : '👁️ Lihat'}
        </a>
      </td>
    </tr>`;
  }).join('');
}

function cariPermohonan() {
  const q = document.getElementById('search-input').value.toLowerCase();
  document.querySelectorAll('#tbl-sekretaris tr').forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// ================================================
//  INIT DETAIL
// ================================================
async function initDetail() {
  const session = requireAuth('sekretaris');
  if (!session) return;

  initSidebar('sekretaris', 'detail', MENU_SEKRETARIS);
  renderTopbarUser(session);

  chain = await initChain();

  const params = new URLSearchParams(window.location.search);
  const noReg  = params.get('noreg');

  if (!noReg) { window.location.href = 'daftar.html'; return; }

  setEl('topbar-title', `Detail: ${noReg}`);
  setEl('breadcrumb',   `Sekretaris / Daftar / ${noReg}`);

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
  const blok        = getBlokPertama(chain, noReg);
  const blokRevisi  = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_REVISION);
  const dataAktif   = blokRevisi?.data || blok?.data;
  const blokVerif   = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION && b.data.keputusan === 'LOLOS');
  const blokSurvei  = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.FIELD_SURVEY);
  const blokKoord   = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.COORDINATOR_DECISION);
  const status      = getStatusTerkini(chain, noReg);
  const bisaKeputusan = ['PROSES_ADMINISTRASI'].includes(status);

  if (!blok) {
    document.getElementById('detail-container').innerHTML =
      `<div class="info-box warning"><span class="ib-icon"></span><span>Permohonan tidak ditemukan.</span></div>`;
    return;
  }

  document.getElementById('detail-container').innerHTML = `

    <div class="info-box ${bisaKeputusan ? 'warning' : 'info'}" style="margin-bottom:18px">
      <span class="ib-icon">${bisaKeputusan ? '' : 'ℹ️'}</span>
      <div>
        <strong>Status: </strong>${statusBadge(status)}
        ${bisaKeputusan ? '<br><span style="font-size:12px;margin-top:4px;display:block">Baca seluruh data permohonan sebelum memberikan keputusan.</span>' : ''}
      </div>
    </div>

    <div style="margin-bottom:18px">
      <a href="daftar.html" class="btn btn-outline btn-sm">← Kembali ke Daftar</a>
    </div>

    <!-- 1. Data Pemohon -->
    <div class="detail-section">
      <div class="detail-section-title"> Data Pemohon</div>
      <div class="detail-grid">
        <div><div class="dg-key">Nama Pemohon</div><div class="dg-val">${dataAktif?.namaPemohon || '—'}</div></div>
        <div><div class="dg-key">NIK</div><div class="dg-val mono">${dataAktif?.nik || '—'}</div></div>
        <div><div class="dg-key">No. HP</div><div class="dg-val">${dataAktif?.noHp || '—'}</div></div>
        <div><div class="dg-key">Email</div><div class="dg-val">${dataAktif?.email || '—'}</div></div>
        <div><div class="dg-key">Kecamatan</div><div class="dg-val">${dataAktif?.kecamatan || '—'}</div></div>
        <div><div class="dg-key">Kelurahan</div><div class="dg-val">${dataAktif?.kelurahan || '—'}</div></div>
        <div class="detail-grid col-1"><div class="dg-key">Alamat</div><div class="dg-val">${dataAktif?.alamat || '—'}</div></div>
      </div>
    </div>

    <!-- 2. Data Usaha -->
    <div class="detail-section">
      <div class="detail-section-title">Data Usaha</div>
      <div class="detail-grid">
        <div><div class="dg-key">Nama Usaha</div><div class="dg-val">${dataAktif?.namaUsaha || '—'}</div></div>
        <div><div class="dg-key">Jenis Usaha</div><div class="dg-val">${dataAktif?.jenisUsaha || '—'}</div></div>
        <div><div class="dg-key">Bidang Usaha</div><div class="dg-val">${dataAktif?.bidangUsaha || '—'}</div></div>
        <div><div class="dg-key">Modal Usaha</div><div class="dg-val">${fmtRupiah(dataAktif?.modal)}</div></div>
        <div><div class="dg-key">Tenaga Kerja</div><div class="dg-val">${dataAktif?.jumlahTK || '0'} orang</div></div>
        <div><div class="dg-key">Alamat Usaha</div><div class="dg-val">${dataAktif?.alamatUsaha || '—'}</div></div>
      </div>
    </div>
    <div class="detail-section">
      <div class="detail-section-title">Dokumen Dilampirkan</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${(dataAktif?.dokumen || []).length > 0
          ? (dataAktif.dokumen).map(d => {
              const nama  = typeof d === 'object' ? d.jenis : d;
              const url   = typeof d === 'object' ? d.url : null;
              const label = nama.charAt(0).toUpperCase() + nama.slice(1);
              return url
                ? `<a href="${url}" target="_blank" style="background:var(--blue-pale);border:1px solid var(--blue-bdr);color:var(--blue);
                    font-size:11.5px;font-weight:600;padding:6px 14px;border-radius:99px;text-decoration:none;display:inline-flex;align-items:center;gap:4px">${label}</a>`
                : `<span style="background:var(--success-bg);border:1px solid var(--success-bdr);color:var(--success);
                    font-size:11.5px;font-weight:600;padding:6px 14px;border-radius:99px">${label}</span>`;
            }).join('')
          : '<span style="color:var(--gray-400);font-size:13px">Tidak ada dokumen terlampir</span>'
        }
      </div>
    </div>


    <!-- 3. Hasil Verifikasi -->
    <div class="detail-section">
      <div class="detail-section-title"> Hasil Verifikasi Berkas</div>
      ${blokVerif ? `
      <div class="hasil-box success">
        <span class="hasil-box-icon">✅</span>
        <div>
          <div class="hasil-box-title">Lolos Verifikasi Berkas</div>
          <div class="hasil-box-meta">Oleh ${blokVerif.data.verifikatorNama || '—'} · ${formatDateTime(blokVerif.timestamp)}</div>
          ${blokVerif.data.catatan && blokVerif.data.catatan !== '—' ? `
          <div style="font-size:12.5px;color:var(--gray-600);margin-top:6px;line-height:1.6">${blokVerif.data.catatan}</div>` : ''}
        </div>
      </div>` : `<div style="color:var(--gray-400);font-size:13px">Data verifikasi tidak ditemukan.</div>`}
    </div>

    <!-- 4. Hasil Survei Tim Teknis -->
    <div class="detail-section">
      <div class="detail-section-title">🔧 Hasil Survei Tim Teknis</div>
      ${blokSurvei ? `
      <div class="hasil-box info" style="margin-bottom:14px">
        <span class="hasil-box-icon">🔧</span>
        <div>
          <div class="hasil-box-title">Survei Lapangan Selesai</div>
          <div class="hasil-box-meta">Oleh ${blokSurvei.data.timTeknisNama || '—'} · ${formatDateTime(blokSurvei.timestamp)}</div>
        </div>
      </div>
      <div class="detail-grid">
        <div><div class="dg-key">Tanggal Kunjungan</div><div class="dg-val">${blokSurvei.data.tanggalKunjungan || '—'}</div></div>
        <div><div class="dg-key">Luas Tempat Usaha</div><div class="dg-val">${blokSurvei.data.luasTemp || '—'} m²</div></div>
        <div><div class="dg-key">Kondisi Lokasi</div><div class="dg-val">${blokSurvei.data.kondisiLokasi || '—'}</div></div>
        <div><div class="dg-key">Kesesuaian Data</div><div class="dg-val">${blokSurvei.data.kesesuaianData || '—'}</div></div>
      </div>
      <div style="margin-top:14px">
        <div class="dg-key" style="margin-bottom:6px">Catatan Lapangan</div>
        <div style="font-size:13px;color:var(--gray-700);line-height:1.7;padding:12px 14px;
          background:var(--gray-50);border-radius:var(--r-sm);border:1px solid var(--gray-200)">
          ${blokSurvei.data.catatanLapangan || '—'}
        </div>
      </div>
      ${blokSurvei.data.fotoSurvei && blokSurvei.data.fotoSurvei.length > 0 ? `
      <div style="margin-top:12px">
        <div class="dg-key" style="margin-bottom:8px">Foto Lokasi Usaha</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${blokSurvei.data.fotoSurvei.map(f => `
            <a href="${f.url}" target="_blank">
              <img src="${f.url}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;
                border:2px solid var(--gray-200);cursor:pointer" onerror="this.style.display='none'"/>
            </a>
          `).join('')}
        </div>
      </div>` : ''}` : `<div style="color:var(--gray-400);font-size:13px">Data survei tidak ditemukan.</div>`}
    </div>

    <!-- 5. Keputusan Koordinator -->
    <div class="detail-section">
      <div class="detail-section-title"> Keputusan Koordinator</div>
      ${blokKoord ? `
      <div class="hasil-box ${blokKoord.data.keputusan === 'SETUJU' ? 'success' : 'danger'}">
        <span class="hasil-box-icon">${blokKoord.data.keputusan === 'SETUJU' ? '✅' : '❌'}</span>
        <div>
          <div class="hasil-box-title">${blokKoord.data.keputusan === 'SETUJU' ? 'Disetujui Koordinator' : 'Ditolak Koordinator'}</div>
          <div class="hasil-box-meta">Oleh ${blokKoord.data.koordinatorNama || '—'} · ${formatDateTime(blokKoord.timestamp)}</div>
          ${blokKoord.data.catatan ? `
          <div style="font-size:12.5px;color:var(--gray-600);margin-top:6px;line-height:1.6">${blokKoord.data.catatan}</div>` : ''}
        </div>
      </div>` : `<div style="color:var(--gray-400);font-size:13px">Data keputusan koordinator tidak ditemukan.</div>`}
    </div>

    <!-- 6. Form Keputusan Sekretaris -->
    ${bisaKeputusan ? `
    <div class="keputusan-section">
      <h4>Keputusan Sekretaris</h4>
      <div class="form-group">
        <label class="form-label">Catatan Keputusan <span class="req">*</span></label>
        <textarea class="form-control" id="inp-catatan" rows="3"
          placeholder="Wajib diisi minimal 10 karakter sebelum memberikan keputusan..."
          oninput="toggleKeputusanBtn()"></textarea>
        <div class="form-hint" id="catatan-hint" style="color:var(--danger);display:none">
          Catatan wajib diisi minimal 10 karakter.
        </div>
      </div>
      <div class="info-box info" style="margin-bottom:14px">
        <span class="ib-icon"></span>
        <span>Isi catatan terlebih dahulu untuk mengaktifkan tombol. Keputusan <strong>tidak dapat dibatalkan</strong> setelah dimining.</span>
      </div>
      <div class="keputusan-buttons">
        <button class="btn btn-success" id="btn-setuju" disabled onclick="keputusanSetuju('${noReg}')">
          Setujui & Teruskan ke Kepala Dinas
        </button>
        <button class="btn btn-danger" id="btn-tolak" disabled onclick="keputusanTolak('${noReg}')">
          Tolak Permohonan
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
      `<div class="info-box warning"><span class="ib-icon"></span><span>Tidak ada blok untuk permohonan ini.</span></div>`;
    return;
  }

  const typeLabel = {
    PERMIT_APPLICATION    : 'Permohonan Awal',
    PERMIT_REVISION       : 'Revisi Pemohon',
    VERIFICATION_DECISION : 'Keputusan Verifikator',
    FIELD_SURVEY          : 'Hasil Survei Tim Teknis',
    COORDINATOR_DECISION  : 'Keputusan Koordinator',
    SECRETARY_DECISION    : 'Keputusan Sekretaris',
    HEAD_DECISION         : 'Keputusan Kepala Dinas',
    SIUP_ISSUED           : 'SIUP Diterbitkan',
    FINAL_REJECTION       : 'Penolakan Final',
    GENESIS               : 'Genesis Block'
  };

  document.getElementById('chain-container').innerHTML = `
    <div class="chain-panel">
      <div class="chain-panel-title"> Riwayat Blockchain — ${noReg}</div>
      <div style="font-size:12px;color:#4a8ab5;margin-bottom:18px">Total ${bloks.length} blok terkait permohonan ini</div>
      ${bloks.map((b, i) => `
        <div class="blok-item">
          <div class="blok-item-header">
            <span class="blok-type">${typeLabel[b.data.type] || b.data.type}</span>
            <span class="blok-index">Block #${b.index}</span>
          </div>
          <div class="blok-time">${formatDateTime(b.timestamp)} · Nonce: ${b.nonce?.toLocaleString('id-ID') || '0'}</div>
          <div class="blok-hash">hash&nbsp;&nbsp;: ${b.hash}</div>
          <div class="blok-prev">prev&nbsp;&nbsp;: ${b.prevHash}</div>
          ${b.data.status ? `<div class="blok-status">status: ${b.data.status}</div>` : ''}
        </div>
        ${i < bloks.length - 1 ? '<div style="text-align:center;color:#4a6a8a;font-size:20px;margin:4px 0">↕</div>' : ''}
      `).join('')}
    </div>
  `;
}

// ================================================
//  TOGGLE TOMBOL KEPUTUSAN
// ================================================
function toggleKeputusanBtn() {
  const catatan = document.getElementById('inp-catatan')?.value.trim() || '';
  const valid   = catatan.length >= 10;
  const hint    = document.getElementById('catatan-hint');

  ['btn-setuju', 'btn-tolak'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = !valid;
  });
  if (hint) hint.style.display = catatan.length > 0 && !valid ? 'block' : 'none';
}

// ================================================
//  KEPUTUSAN
// ================================================
async function keputusanSetuju(noReg) {
  if (!await assertBlockchainValid(noReg)) return;
  const session = getSession();
  const catatan = document.getElementById('inp-catatan')?.value.trim() || '—';

  showMiningOverlay('Mining Keputusan Sekretaris...', 'Persetujuan diproses ke blockchain');
  try {
    await addBlock(chain, {
      type           : BLOCK_TYPE.SECRETARY_DECISION,
      noReg,
      status         : 'PROSES_KEPUTUSAN',
      keputusan      : 'SETUJU',
      catatan,
      sekretarisId   : session.id,
      sekretarisNama : session.namaLengkap
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Silakan refresh halaman.', 'danger');
    return;
  }
  hideMiningOverlay();

  showToast(`Permohonan ${noReg} disetujui & diteruskan ke Kepala Dinas!`, 'success');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

async function keputusanTolak(noReg) {
  if (!await assertBlockchainValid(noReg)) return;
  const session = getSession();
  const catatan = document.getElementById('inp-catatan')?.value.trim();

  showMiningOverlay('Mining Blok Penolakan...', 'Keputusan penolakan diteruskan ke Kepala Dinas');
  try {
    await addBlock(chain, {
      type           : BLOCK_TYPE.SECRETARY_DECISION,
      noReg,
      status         : 'PENDING_KEPUTUSAN',
      keputusan      : 'TOLAK',
      catatan,
      sekretarisId   : session.id,
      sekretarisNama : session.namaLengkap
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Silakan refresh halaman.', 'danger');
    return;
  }
  hideMiningOverlay();

  showToast(`Permohonan ${noReg} ditolak Sekretaris & diteruskan ke Kepala Dinas.`, 'warning');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

// ================================================
//  PROFIL
// ================================================
async function initProfil() {
  const session = requireAuth('sekretaris');
  if (!session) return;

  initSidebar('sekretaris', 'profil', MENU_SEKRETARIS);
  renderTopbarUser(session);

  chain = await initChain();
  const stats    = hitungStats(chain);
  const initials = session.namaLengkap.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  document.getElementById('profil-container').innerHTML = `

    <div class="profil-header">
      <div class="profil-avatar-lg">${initials}</div>
      <div class="profil-meta">
        <h3>${session.namaLengkap}</h3>
        <p>NIP: ${session.nip || '—'}</p>
        <p>${session.jabatan || 'Sekretaris DPMPTSP'}</p>
        <div class="profil-role-badge">📝 Sekretaris</div>
      </div>
    </div>

    <div class="detail-section" style="margin-bottom:14px">
      <div class="detail-section-title"> Statistik Aktivitas</div>
      <div class="stats-grid" style="margin-bottom:0">
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--blue-pale)">📥</div>
          <div class="stat-info"><div class="stat-value">${stats.total}</div><div class="stat-label">Tugas Masuk</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--warning-bg)"></div>
          <div class="stat-info"><div class="stat-value" style="color:var(--warning)">${stats.menunggu}</div><div class="stat-label">Menunggu Keputusan</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--success-bg)">✅</div>
          <div class="stat-info"><div class="stat-value" style="color:var(--success)">${stats.setuju}</div><div class="stat-label">Disetujui</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--danger-bg)">❌</div>
          <div class="stat-info"><div class="stat-value" style="color:var(--danger)">${stats.tolak}</div><div class="stat-label">Ditolak</div></div>
        </div>
      </div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title"> Edit Informasi Profil</div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Nama Lengkap</label>
          <input class="form-control" id="pf-nama" type="text" value="${session.namaLengkap}"/>
        </div>
        <div class="form-group">
          <label class="form-label">NIP</label>
          <input class="form-control" id="pf-nip" type="text" value="${session.nip || ''}"/>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Jabatan</label>
        <input class="form-control" id="pf-jabatan" type="text" value="${session.jabatan || ''}"/>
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
        <span class="ib-icon">❌</span><span id="profil-error-msg"></span>
      </div>
      <button class="btn btn-primary" onclick="simpanProfil()" style="background:var(--c-sekretaris);border-color:var(--c-sekretaris)">Simpan Perubahan</button>
    </div>
  `;
}

async function initLaporan() {
  const session = requireAuth('sekretaris');
  if (!session) return;
  initSidebar('sekretaris', 'laporan', MENU_SEKRETARIS);
  renderTopbarUser(session);
  chain = await initChain();
  window.chain = chain;
  renderLaporanSekretaris(chain, session);
}

async function simpanProfil() {
  const session = getSession();
  const nama    = document.getElementById('pf-nama').value.trim();
  const nip     = document.getElementById('pf-nip').value.trim();
  const jabatan = document.getElementById('pf-jabatan').value.trim();
  const pass    = document.getElementById('pf-pass').value;
  const pass2   = document.getElementById('pf-pass2').value;
  const errEl   = document.getElementById('profil-error');
  const errMsg  = document.getElementById('profil-error-msg');

  errEl.style.display = 'none';
  if (!nama) { errEl.style.display='flex'; errMsg.textContent='Nama tidak boleh kosong.'; return; }
  if (pass && pass.length < 6) { errEl.style.display='flex'; errMsg.textContent='Password minimal 6 karakter.'; return; }
  if (pass && pass !== pass2)  { errEl.style.display='flex'; errMsg.textContent='Konfirmasi password tidak cocok.'; return; }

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
