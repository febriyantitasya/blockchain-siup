// ================================================
//  TIMTEKNIS-APP.JS — Logika Halaman Tim Teknis
//  Sistem Perizinan SIUP — DPMPTSP Kota Medan
//  Font: Plus Jakarta Sans + Inter
// ================================================

const MENU_TIMTEKNIS = [
  { id: 'dashboard', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`, label: 'Dashboard',         href: 'index.html'  },
  { id: 'daftar',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`, label: 'Daftar Tugas',      href: 'daftar.html' },
  { id: 'detail',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`, label: 'Detail Survei',     href: 'detail.html' },
  { id: 'jadwal',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`, label: 'Jadwal Survei',     href: 'jadwal.html' },
  { id: 'notifikasi', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`, label: 'Notifikasi', href: 'notifikasi.html' },
  { id: 'riwayat',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/></svg>`, label: 'Riwayat Aktivitas', href: 'riwayat.html' },
  { id: 'profil',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`, label: 'Profil Saya',       href: 'profil.html' }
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
function getBlokSurvei(c, noReg) {
  return c.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.FIELD_SURVEY);
}
function formatTgl(iso)  { if (!iso) return '—'; return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' }); }
function formatDateTime(iso) { if (!iso) return '—'; return new Date(iso).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }); }
function setEl(id, val)  { const el = document.getElementById(id); if (el) el.textContent = val; }

function hitungStats(c) {
  const noRegs = getSemuaNoReg(c);
  let masuk = 0, menunggu = 0, disurvei = 0;
  const statusMasuk = ['PROSES_SURVEI','PROSES_KOORDINASI',
    'PROSES_ADMINISTRASI','PROSES_ADMINISTRASI','PROSES_KEPUTUSAN','PROSES_KEPUTUSAN','APPROVED'];

  noRegs.forEach(nr => {
    const s = getStatusTerkini(c, nr);
    const blokSurvei = getBlokSurvei(c, nr);

    if (s === 'PENDING_KEPUTUSAN' && !blokSurvei) return; // skip kalau belum survei
    // Masuk jika: status relevan, atau REJECTED/PENDING_KEPUTUSAN dengan sudah survei
    if (statusMasuk.includes(s) || (s === 'REJECTED' && blokSurvei) || (s === 'PENDING_KEPUTUSAN' && blokSurvei)) {
      masuk++;
      if (s === 'PROSES_SURVEI') menunggu++;
      if (blokSurvei) disurvei++;
    }
  });
  return { masuk, menunggu, disurvei };
}

function isRelevanTimTeknis(c, noReg) {
  const s = getStatusTerkini(c, noReg);
  const blokSurvei = getBlokSurvei(c, noReg);
  // PENDING_KEPUTUSAN karena blockchain invalid
  if (s === 'PENDING_KEPUTUSAN') {
    const blokInvalid = c.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.BLOCKCHAIN_INVALID);
    if (blokInvalid) {
      // Tampilkan hanya kalau timteknis sudah pernah survei
      return !!blokSurvei;
    }
    return !!blokSurvei; // tampilkan kalau timteknis sudah pernah survei
  }
  const statusRelevan = ['PROSES_SURVEI','PROSES_KOORDINASI',
    'PROSES_ADMINISTRASI','PROSES_KEPUTUSAN','APPROVED'];
  return statusRelevan.includes(s) || (s === 'REJECTED' && !!blokSurvei);
}

// ================================================
//  INIT DASHBOARD
// ================================================
async function initDashboard() {
  const session = requireAuth('timteknis');
  if (!session) return;

  initSidebar('timteknis', 'dashboard', MENU_TIMTEKNIS);
  renderTopbarUser(session);

  const el = document.getElementById('greeting-date');
  if (el) {
    const now = new Date();
    el.innerHTML = now.toLocaleDateString('id-ID', { weekday:'long', day:'numeric', month:'long', year:'numeric' }) +
      '<br>' + now.toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' }) + ' WIB';
  }

  const namaDepan = session.namaLengkap.split(' ')[0];
  setEl('sapa-nama', namaDepan);

  chain = await initChain();
  const stats = hitungStats(chain);

  setEl('stat-masuk',    stats.masuk);
  setEl('stat-menunggu', stats.menunggu);
  setEl('stat-disurvei', stats.disurvei);

  if (stats.menunggu > 0) {
    const alertEl = document.getElementById('alert-tugas');
    if (alertEl) { alertEl.style.display = 'flex'; setEl('alert-count', stats.menunggu); }
  }
}

// ================================================
//  INIT DAFTAR
// ================================================
async function initDaftar() {
  const session = requireAuth('timteknis');
  if (!session) return;

  initSidebar('timteknis', 'daftar', MENU_TIMTEKNIS);
  renderTopbarUser(session);

  chain = await initChain();

  const params    = new URLSearchParams(window.location.search);
  const filterUrl = params.get('filter') || 'semua';

  updateTabCounts();
  switchFilter(filterUrl, document.getElementById('tab-' + filterUrl));
}

function updateTabCounts() {
  const stats = hitungStats(chain);
  setEl('cnt-semua',    stats.masuk);
  setEl('cnt-menunggu', stats.menunggu);
  setEl('cnt-disurvei', stats.disurvei);
}

function switchFilter(filter, el) {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  const tab = el || document.getElementById('tab-' + filter);
  if (tab) tab.classList.add('active');
  renderTabel(filter);
}

function renderTabel(filter) {
  const noRegs   = getSemuaNoReg(chain);
  const relevan  = noRegs.filter(nr => isRelevanTimTeknis(chain, nr));

  const filtered = relevan.filter(nr => {
    const blokSurvei = getBlokSurvei(chain, nr);
    if (filter === 'semua')    return true;
    if (filter === 'menunggu') return getStatusTerkini(chain, nr) === 'PROSES_SURVEI';
    if (filter === 'disurvei') return !!blokSurvei;
    return true;
  });

  const tbody = document.getElementById('tbl-timteknis');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6">
      <div class="empty-state">
        <div class="empty-icon"></div>
        <h4>Tidak ada tugas survei</h4>
        <p>Belum ada data untuk filter ini.</p>
      </div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.reverse().map(nr => {
    const blok    = getBlokPertama(chain, nr);
    const status  = getStatusTerkini(chain, nr);
    const blokSurvei = getBlokSurvei(chain, nr);
    const belumSurvei = status === 'PROSES_SURVEI';

    return `<tr>
      <td class="td-mono">${nr}</td>
      <td>
        <div style="font-size:13px;font-weight:600;color:var(--gray-800)">${blok?.data?.namaPemohon || '—'}</div>
        <div style="font-size:11px;color:var(--gray-400);font-family:'JetBrains Mono',monospace">${blok?.data?.nik || '—'}</div>
      </td>
      <td style="font-weight:500">${blok?.data?.namaUsaha || '—'}</td>
      <td style="color:var(--gray-600);font-size:12px;max-width:180px">${blok?.data?.alamatUsaha || '—'}</td>
      <td>
        ${statusBadge(status)}
        ${blokSurvei ? `<br><span style="font-size:11px;color:var(--gray-400);margin-top:3px;display:block">
          Sudah Disurvei
        </span>` : ''}
      </td>
      <td>
        <a href="detail.html?noreg=${nr}" class="btn btn-sm ${belumSurvei ? 'btn-success' : 'btn-outline'}">
          ${belumSurvei ? '🔧 Isi Survei' : '👁️ Lihat'}
        </a>
      </td>
    </tr>`;
  }).join('');
}

function cariPermohonan() {
  const q = document.getElementById('search-input').value.toLowerCase();
  document.querySelectorAll('#tbl-timteknis tr').forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// ================================================
//  INIT DETAIL
// ================================================
async function initDetail() {
  const session = requireAuth('timteknis');
  if (!session) return;

  initSidebar('timteknis', 'detail', MENU_TIMTEKNIS);
  renderTopbarUser(session);

  chain = await initChain();

  const params = new URLSearchParams(window.location.search);
  const noReg  = params.get('noreg');

  if (!noReg) { window.location.href = 'daftar.html'; return; }

  setEl('topbar-title', `Survei: ${noReg}`);
  setEl('breadcrumb',   `Tim Teknis / Daftar / ${noReg}`);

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
  const blok       = getBlokPertama(chain, noReg);
  const blokRevisi = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_REVISION);
  const dataAktif  = blokRevisi?.data || blok?.data;
  const status     = getStatusTerkini(chain, noReg);
  const blokSurvei = getBlokSurvei(chain, noReg);
  const sudahSurvei = !!blokSurvei;
  const bisaSurvei  = status === 'PROSES_SURVEI';

  if (!blok) {
    document.getElementById('detail-container').innerHTML =
      `<div class="info-box warning"><span class="ib-icon"></span><span>Permohonan tidak ditemukan.</span></div>`;
    return;
  }

  document.getElementById('detail-container').innerHTML = `

    <!-- Info Status -->
    <div class="info-box ${bisaSurvei ? 'warning' : sudahSurvei ? 'success' : 'info'}" style="margin-bottom:18px">
      <span class="ib-icon">${bisaSurvei ? '' : sudahSurvei ? '✅' : 'ℹ️'}</span>
      <div>
        <strong>Status: </strong>${statusBadge(status)}
        ${bisaSurvei ? '<br><span style="font-size:12px;margin-top:4px;display:block">Permohonan ini menunggu hasil survei lapangan Anda.</span>' : ''}
        ${sudahSurvei ? `<br><span style="font-size:12px;margin-top:4px;display:block">
          Survei telah dilakukan dan diteruskan ke Koordinator.
        </span>` : ''}
      </div>
    </div>

    <!-- Tombol Kembali -->
    <div style="margin-bottom:18px">
      <a href="daftar.html" class="btn btn-outline btn-sm">← Kembali ke Daftar</a>
    </div>

    <!-- Data Pemohon -->
    <div class="detail-section">
      <div class="detail-section-title"> Data Pemohon</div>
      <div class="detail-grid">
        <div><div class="dg-key">Nama Pemohon</div><div class="dg-val">${dataAktif?.namaPemohon || '—'}</div></div>
        <div><div class="dg-key">NIK</div><div class="dg-val mono">${dataAktif?.nik || '—'}</div></div>
        <div><div class="dg-key">No. HP</div><div class="dg-val">${dataAktif?.noHp || '—'}</div></div>
        <div><div class="dg-key">Kecamatan</div><div class="dg-val">${dataAktif?.kecamatan || '—'}</div></div>
      </div>
    </div>

    <!-- Data Usaha -->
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

    <!-- Hasil Survei (jika sudah dilakukan) -->
    ${sudahSurvei ? `
    <div class="detail-section">
      <div class="detail-section-title"> Hasil Survei Lapangan</div>
      <div class="hasil-survei-box" style="margin-bottom:16px">
        <div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:14px;font-weight:700;color:var(--success)">
          Survei Lapangan Selesai
        </div>
        <div style="font-size:12px;color:var(--gray-500);margin-top:4px">Disurvei oleh ${blokSurvei.data.timTeknisNama || '—'} · ${formatDateTime(blokSurvei.timestamp)}</div>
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

      <!-- Foto Survei -->
      ${blokSurvei.data.fotoSurvei && blokSurvei.data.fotoSurvei.length > 0 ? `
      <div style="margin-top:14px">
        <div class="dg-key" style="margin-bottom:8px">Foto Lokasi Usaha</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${blokSurvei.data.fotoSurvei.map(f => `
            <a href="${f.url}" target="_blank">
              <img src="${f.url}" style="width:90px;height:90px;object-fit:cover;border-radius:8px;
                border:2px solid var(--gray-200);cursor:pointer"
                onerror="this.style.display='none'"/>
            </a>
          `).join('')}
        </div>
      </div>` : ''}

    </div>` : ''}

    <!-- Form Survei (hanya jika belum survei) -->
    ${bisaSurvei ? `
    <div class="survei-section">
      <div class="survei-section-header">
        <span style="font-size:20px">🔧</span>
        <h4>Isi Hasil Survei Lapangan</h4>
      </div>
      <div class="survei-section-body">

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Tanggal Kunjungan <span class="req">*</span></label>
            <input class="form-control" id="sv-tanggal" type="date"/>
          </div>
          <div class="form-group">
            <label class="form-label">Luas Tempat Usaha (m²) <span class="req">*</span></label>
            <input class="form-control" id="sv-luas" type="number" placeholder="0" min="0"/>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Kondisi Lokasi <span class="req">*</span></label>
            <select class="form-control" id="sv-kondisi">
              <option value="">-- Pilih Kondisi --</option>
              <option>Baik dan Terawat</option>
              <option>Cukup Baik</option>
              <option>Perlu Perbaikan</option>
              <option>Tidak Sesuai Peruntukan</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Kesesuaian Data dengan Lapangan <span class="req">*</span></label>
            <select class="form-control" id="sv-kesesuaian">
              <option value="">-- Pilih --</option>
              <option>Sesuai sepenuhnya</option>
              <option>Sebagian besar sesuai</option>
              <option>Ada beberapa ketidaksesuaian</option>
              <option>Tidak sesuai</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Catatan Lapangan <span class="req">*</span></label>
          <textarea class="form-control" id="sv-catatan" rows="3"
            placeholder="Tuliskan temuan dan catatan selama kunjungan lapangan (minimal 10 karakter)..."
            oninput="toggleSurveiBtn()"></textarea>
          <div class="form-hint" id="sv-catatan-hint" style="color:var(--danger);display:none">
            Catatan minimal 10 karakter.
          </div>
        </div>

        <!-- Upload Foto Simulasi -->
        <div class="form-group">
          <label class="form-label">Foto Lokasi Usaha</label>
          <input type="file" id="sv-foto" accept=".jpg,.jpeg,.png" multiple capture="environment" style="display:none"
            onchange="previewFotoSurvei(this)"/>
          <div id="sv-foto-trigger" style="border:2px dashed var(--gray-300);border-radius:var(--r);padding:20px;
            text-align:center;cursor:pointer;background:var(--gray-50);transition:border-color var(--tr)"
            onmouseenter="this.style.borderColor='var(--c-timteknis)'"
            onmouseleave="this.style.borderColor='var(--gray-300)'"
            onclick="document.getElementById('sv-foto').click()">
            <div style="font-size:28px;margin-bottom:6px">📸</div>
            <div style="font-size:13px;color:var(--gray-500)">Klik untuk upload foto lokasi (JPG/PNG)</div>
          </div>
          <div id="sv-foto-preview" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div>
        </div>

        <div class="info-box info">
          <span class="ib-icon"></span>
          <span>Isi semua field untuk mengaktifkan tombol. Hasil survei akan diteruskan ke <strong>Koordinator</strong> untuk keputusan selanjutnya. Data <strong>tidak dapat diubah</strong> setelah dimining.</span>
        </div>

        <div class="keputusan-buttons">
          <a href="daftar.html" class="btn btn-outline">← Batal</a>
          <button class="btn btn-success" id="btn-submit-survei" disabled
            onclick="submitSurvei('${noReg}')">
             Simpan & Mining Hasil Survei
          </button>
        </div>

      </div>
    </div>` : `
    <div style="margin-top:16px">
      <a href="daftar.html" class="btn btn-outline">← Kembali ke Daftar</a>
    </div>`}
  `;

  // Set default tanggal hari ini
  const inputTgl = document.getElementById('sv-tanggal');
  if (inputTgl) inputTgl.value = new Date().toISOString().split('T')[0];
}

function renderPanelChain(noReg) {
  const bloks = chain.filter(b => b.data.noReg === noReg);

  if (bloks.length === 0) {
    document.getElementById('chain-container').innerHTML =
      `<div class="info-box warning"><span class="ib-icon"></span><span>Tidak ada blok blockchain untuk permohonan ini.</span></div>`;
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
//  TOGGLE TOMBOL SURVEI
// ================================================
function toggleSurveiBtn() {
  const catatan  = document.getElementById('sv-catatan')?.value.trim() || '';
  const valid    = catatan.length >= 10;
  const hint     = document.getElementById('sv-catatan-hint');
  const btn      = document.getElementById('btn-submit-survei');

  if (btn) btn.disabled = !valid;
  if (hint) hint.style.display = catatan.length > 0 && !valid ? 'block' : 'none';
}

// ================================================
//  SUBMIT SURVEI
// ================================================
function previewFotoSurvei(input) {
  const preview = document.getElementById('sv-foto-preview');
  const trigger = document.getElementById('sv-foto-trigger');
  if (!preview) return;
  preview.innerHTML = '';
  if (input.files && input.files.length > 0) {
    trigger.style.borderColor = 'var(--success)';
    trigger.style.background  = 'var(--success-bg)';
    trigger.innerHTML = `<div style="font-size:20px;margin-bottom:4px">✅</div>
      <div style="font-size:13px;color:var(--success);font-weight:600">${input.files.length} foto dipilih</div>`;
    Array.from(input.files).forEach(file => {
      const reader = new FileReader();
      reader.onload = e => {
        const img = document.createElement('img');
        img.src   = e.target.result;
        img.style = 'width:80px;height:80px;object-fit:cover;border-radius:8px;border:2px solid var(--success)';
        preview.appendChild(img);
      };
      reader.readAsDataURL(file);
    });
  }
}

async function submitSurvei(noReg) {
  if (!await assertBlockchainValid(noReg)) return;
  const session = getSession();

  const tanggal    = document.getElementById('sv-tanggal')?.value;
  const luas       = document.getElementById('sv-luas')?.value;
  const kondisi    = document.getElementById('sv-kondisi')?.value;
  const kesesuaian = document.getElementById('sv-kesesuaian')?.value;
  const catatan    = document.getElementById('sv-catatan')?.value.trim();

  if (!tanggal || !luas || !kondisi || !kesesuaian || !catatan) {
    showToast('Lengkapi semua field yang wajib diisi!', 'danger'); return;
  }

  // Upload foto survei jika ada
  let fotoData = [];
  const fotoInput = document.getElementById('sv-foto');
  if (fotoInput && fotoInput.files && fotoInput.files.length > 0) {
    showMiningOverlay('Mengupload Foto Survei...', 'Foto lokasi usaha sedang dikirim ke server');
    const formData = new FormData();
    formData.append('no_reg', noReg);
    Array.from(fotoInput.files).forEach((file, i) => {
      formData.append('files[]', file);
      formData.append('jenis[]', 'foto_survei_' + (i+1));
    });
    try {
      const res    = await fetch('https://blockchain-siup.my.id/api/upload/dokumen', {
        method : 'POST',
        headers: { 'Accept': 'application/json' },
        body   : formData
      });
      const result = await res.json();
      if (result.ok) fotoData = result.data;
    } catch(e) {
      console.error('Upload foto error:', e);
    }
  }

  showMiningOverlay('Mining Blok Hasil Survei...', 'Hasil survei lapangan diproses ke blockchain');

  try {
    await addBlock(chain, {
      type             : BLOCK_TYPE.FIELD_SURVEY,
      noReg,
      status           : 'PROSES_KOORDINASI',
      tanggalKunjungan : tanggal,
      luasTemp         : luas,
      kondisiLokasi    : kondisi,
      kesesuaianData   : kesesuaian,
      catatanLapangan  : catatan,
      fotoSurvei       : fotoData,
      timTeknisId      : session.id,
      timTeknisNama    : session.namaLengkap
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Silakan refresh halaman.', 'danger');
    return;
  }

  hideMiningOverlay();

  showToast(`Hasil survei ${noReg} berhasil disimpan & diteruskan ke Koordinator!`, 'success');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

// ================================================
//  PROFIL
// ================================================
async function initProfil() {
  const session = requireAuth('timteknis');
  if (!session) return;

  initSidebar('timteknis', 'profil', MENU_TIMTEKNIS);
  renderTopbarUser(session);

  chain = await initChain();
  const stats = hitungStats(chain);
  const initials = session.namaLengkap.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  document.getElementById('profil-container').innerHTML = `

    <div class="profil-header">
      <div class="profil-avatar-lg">${initials}</div>
      <div class="profil-meta">
        <h3>${session.namaLengkap}</h3>
        <p>NIP: ${session.nip || '—'}</p>
        <p>${session.jabatan || 'Staf Tim Teknis'}</p>
        <div class="profil-role-badge">🔧 Tim Teknis</div>
      </div>
    </div>

    <div class="detail-section" style="margin-bottom:14px">
      <div class="detail-section-title"> Statistik Aktivitas</div>
      <div class="stats-grid" style="margin-bottom:0">
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--blue-pale)"></div>
          <div class="stat-info"><div class="stat-value">${stats.masuk}</div><div class="stat-label">Tugas Masuk</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--warning-bg)"></div>
          <div class="stat-info"><div class="stat-value" style="color:var(--warning)">${stats.menunggu}</div><div class="stat-label">Menunggu Survei</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--info-bg)"></div>
          <div class="stat-info"><div class="stat-value" style="color:var(--info)">${stats.disurvei}</div><div class="stat-label">Sudah Disurvei</div></div>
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
      <button class="btn btn-success" onclick="simpanProfil()">Simpan Perubahan</button>
    </div>
  `;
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
