// ================================================
//  KETUA-APP.JS — Logika Halaman Kepala Dinas
//  Sistem Perizinan SIUP — DPMPTSP Kota Medan
//  Font: Plus Jakarta Sans + Inter
// ================================================

const MENU_KETUA = [
  { id: 'dashboard', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`, label: 'Dashboard',            href: 'index.html'    },
  { id: 'daftar',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`, label: 'Daftar Permohonan',    href: 'daftar.html'   },
  { id: 'detail',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`, label: 'Detail Berkas',        href: 'detail.html'   },
  { id: 'laporan',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`, label: 'Laporan Rekap',        href: 'laporan.html'  },
  { id: 'explorer',  icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="2" y="2" width="9" height="9" rx="1"/><rect x="13" y="2" width="9" height="9" rx="1"/><rect x="2" y="13" width="9" height="9" rx="1"/><rect x="13" y="13" width="9" height="9" rx="1"/></svg>`, label: 'Blockchain Explorer',  href: 'explorer.html' },
  { id: 'notifikasi', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`, label: 'Notifikasi',          href: 'notifikasi.html' },
  { id: 'riwayat',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/></svg>`, label: 'Riwayat Aktivitas',   href: 'riwayat.html'    },
  { id: 'profil',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`, label: 'Profil Saya',          href: 'profil.html'   }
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
  // Skip blok yang tidak punya status (misal: BLOCKCHAIN_INVALID tidak punya field status)
  const bloks = c.filter(b => b.data.noReg === noReg && b.data.status != null);
  return bloks.length ? bloks[bloks.length - 1].data.status : null;
}
function formatTgl(iso)      { if (!iso) return '—'; return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' }); }
function formatTglShort(iso) { if (!iso) return '—'; return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' }); }
function formatDateTime(iso) { if (!iso) return '—'; return new Date(iso).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }); }
function setEl(id, val)      { const el = document.getElementById(id); if (el) el.textContent = val; }

function fmtRupiah(val) {
  if (!val && val !== 0) return '—';
  return 'Rp ' + Number(val).toLocaleString('id-ID');
}

function statusBadge(status) {
  const map = {
    'PROSES_VERIFIKASI':   ['#f59e0b','#fffbeb','Verifikator'],
    'DIKEMBALIKAN':        ['#dc2626','#fef2f2','Dikembalikan'],
    'PROSES_SURVEI':       ['#047857','#f0fdf4','Tim Teknis'],
    'PROSES_KOORDINASI':   ['#6d28d9','#f5f3ff','Koordinator'],
    'PROSES_ADMINISTRASI': ['#be185d','#fdf2f8','Sekretaris'],
    'PROSES_KEPUTUSAN':    ['#b8860b','#fefce8','Kepala Dinas'],
    'PENDING_KEPUTUSAN':   ['#dc2626','#fef2f2','Kepala Dinas'],
    'APPROVED':            ['#16a34a','#f0fdf4','SIUP Diterbitkan'],
    'REJECTED':            ['#dc2626','#fef2f2','Permohonan Ditolak'],
  };
  const [color, bg, label] = map[status] || ['#94a3b8','#f8fafc', status||'—'];
  return '<span style="display:inline-flex;align-items:center;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:700;background:' + bg + ';color:' + color + ';border:1px solid ' + color + '30">' + label + '</span>';
}

function getCatatanVerifikator(c, noReg) {
  const blok = c.filter(b => b.data.noReg===noReg && b.data.type===BLOCK_TYPE.VERIFICATION_DECISION && b.data.keputusan==='DIKEMBALIKAN').pop();
  return blok?.data?.catatan || '';
}

function hitungStats(c) {
  const noRegs = getSemuaNoReg(c);
  let total = 0, menunggu = 0, approved = 0, rejected = 0, proses = 0;
  const suratPersetujuanSet = new Set(window._suratPersetujuanNoRegs || []);
  const suratPenolakanSet   = new Set(window._suratPenolakanNoRegs   || []);
  noRegs.forEach(nr => {
    total++;
    if (suratPersetujuanSet.has(nr)) { approved++; return; }
    if (suratPenolakanSet.has(nr))   { rejected++; return; }
    const s = getStatusTerkini(c, nr);
    if (['PROSES_KEPUTUSAN','PENDING_KEPUTUSAN'].includes(s)) menunggu++;
    else if (!['APPROVED','REJECTED'].includes(s)) proses++;
  });
  return { total, menunggu, approved, rejected, proses };
}

// ================================================
//  INIT DASHBOARD
// ================================================
async function initDashboard() {
  const session = requireAuth('kepala_dinas');
  if (!session) return;

  initSidebar('ketua', 'dashboard', MENU_KETUA);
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
  setEl('stat-approved', stats.approved);
  setEl('stat-rejected', stats.rejected);
  setEl('stat-proses',   stats.proses || 0);
  setEl('stat-blok',     chain.length);

  if (stats.menunggu > 0) {
    const alertEl = document.getElementById('alert-menunggu');
    if (alertEl) { alertEl.style.display = 'flex'; setEl('alert-count', stats.menunggu); }
  }
}

// ================================================
//  INIT DAFTAR
// ================================================
async function initDaftar() {
  const session = requireAuth('kepala_dinas');
  if (!session) return;

  initSidebar('ketua', 'daftar', MENU_KETUA);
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
  setEl('cnt-approved', stats.approved);
  setEl('cnt-rejected', stats.rejected);
  setEl('cnt-proses',   stats.proses);
}

function switchFilter(filter, el) {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  const tab = el || document.getElementById('tab-' + filter);
  if (tab) tab.classList.add('active');
  renderTabel(filter);
}

function renderTabel(filter) {
  const noRegs = getSemuaNoReg(chain);
  const filtered = noRegs.filter(nr => {
    const s = getStatusTerkini(chain, nr);
    if (filter === 'semua')    return true;
    if (filter === 'menunggu') return ['PROSES_KEPUTUSAN','PENDING_KEPUTUSAN'].includes(s);
    if (filter === 'approved') return s === 'APPROVED';
    if (filter === 'rejected') return s === 'REJECTED';
    if (filter === 'proses')   return !['PROSES_KEPUTUSAN','APPROVED','REJECTED'].includes(s);
    return true;
  });

  // Validasi chain sekali untuk semua permohonan
  const invalidNoRegs = new Set();
  const noRegsAll = getSemuaNoReg(chain);
  noRegsAll.forEach(nr => {
    const bloksNr = chain.filter(b => b.data.noReg === nr).sort((a, b) => a.index - b.index);
    const adaBlokInvalid = bloksNr.find(b => b.data.type === BLOCK_TYPE.BLOCKCHAIN_INVALID);
    if (adaBlokInvalid) { invalidNoRegs.add(nr); return; }
    for (let i = 1; i < bloksNr.length; i++) {
      if (bloksNr[i].prevHash !== bloksNr[i-1].hash) { invalidNoRegs.add(nr); return; }
    }
  });

  const tbody = document.getElementById('tbl-ketua');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7">
      <div class="empty-state"><div class="empty-icon"></div>
      <h4>Tidak ada permohonan</h4><p>Belum ada data untuk filter ini.</p></div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.reverse().map(nr => {
    const blok   = getBlokPertama(chain, nr);
    const status = getStatusTerkini(chain, nr);
    const isBaru = ['PROSES_KEPUTUSAN','PENDING_KEPUTUSAN'].includes(status);
    const isApproved = status === 'APPROVED';
    const isPending  = status === 'PENDING_KEPUTUSAN';

    // Cek invalid dari chain
    const isChainInvalid = invalidNoRegs.has(nr);
    const blokHeadDecision = chain.filter(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.HEAD_DECISION).slice(-1)[0];
    const isSuratInvalid = blokHeadDecision?.data?.keputusan === 'SURAT_INVALID' || isChainInvalid;

    // Cari siapa yang menolak untuk PENDING_KEPUTUSAN
    let aktorTolak = '';
    let isBlockchainInvalid = false;
    if (isPending) {
      const bloks = chain.filter(b => b.data.noReg === nr);
      // Cek apakah ada blok BLOCKCHAIN_INVALID
      const blokInvalid = bloks.find(b => b.data.type === BLOCK_TYPE.BLOCKCHAIN_INVALID);
      if (blokInvalid) {
        isBlockchainInvalid = true;
      } else {
        const blokTolak = bloks.slice().reverse().find(b =>
          ['VERIFICATION_DECISION','COORDINATOR_DECISION','SECRETARY_DECISION'].includes(b.data.type)
          && b.data.keputusan === 'TOLAK'
        );
        const aktorMap = {
          VERIFICATION_DECISION : 'Verifikator',
          COORDINATOR_DECISION  : 'Koordinator',
          SECRETARY_DECISION    : 'Sekretaris'
        };
        if (blokTolak) aktorTolak = aktorMap[blokTolak.data.type] || '';
      }
    }

    return `<tr>
      <td class="td-mono">${nr}</td>
      <td>
        <div style="font-size:13px;font-weight:600">${blok?.data?.namaPemohon || '—'}</div>
        <div style="font-size:11px;color:var(--gray-400);font-family:'JetBrains Mono',monospace">${blok?.data?.nik || '—'}</div>
      </td>
      <td style="font-weight:500">${blok?.data?.namaUsaha || '—'}</td>
      <td style="color:var(--gray-600)">${blok?.data?.jenisUsaha || '—'}</td>
      <td style="color:var(--gray-500);font-size:12px">${formatTglShort(blok?.timestamp)}</td>
      <td>
        ${isSuratInvalid
          ? '<span style="display:inline-flex;align-items:center;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:700;background:#fef2f2;color:#dc2626;border:1px solid #fca5a530">🚨 Blockchain Invalid</span>'
          : statusBadge(status)}
        <div style="margin-top:4px">
          ${isChainInvalid
            ? '<span style="display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:600;color:#dc2626;background:#fef2f2;border:1px solid #fca5a5;padding:2px 8px;border-radius:99px">⚠️ Blockchain Invalid</span>'
            : '<span style="display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:600;color:#16a34a;background:#f0fdf4;border:1px solid #86efac;padding:2px 8px;border-radius:99px">✅ Blockchain Valid</span>'}
        </div>
        ${isPending && aktorTolak && !isBlockchainInvalid ? `<div style="margin-top:4px;font-size:11px;font-weight:600;color:var(--danger);
          background:var(--danger-bg);border:1px solid var(--danger-bdr);padding:2px 8px;border-radius:99px;display:inline-block">
          Rek. Tolak oleh ${aktorTolak}
        </div>` : ''}
      </td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <a href="detail.html?noreg=${nr}" class="btn btn-sm ${isBaru ? 'btn-primary' : 'btn-outline'}">
            ${isBaru ? '👑 Putuskan' : '👁️ Lihat'}
          </a>
          ${status === 'REJECTED' && chain.some(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.HEAD_DECISION)
            ? `<a href="surat.html?noreg=${nr}&type=tolak" class="btn btn-sm btn-outline">Surat</a>` : ''}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function cariPermohonan() {
  const q = document.getElementById('search-input').value.toLowerCase();
  document.querySelectorAll('#tbl-ketua tr').forEach(row => {
    row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

// ================================================
//  INIT DETAIL
// ================================================
async function _initDetailBase() {
  const session = requireAuth('kepala_dinas');
  if (!session) return;

  initSidebar('ketua', 'detail', MENU_KETUA);
  renderTopbarUser(session);

  chain = await initChain();

  const params = new URLSearchParams(window.location.search);
  const noReg  = params.get('noreg');

  if (!noReg) { window.location.href = 'daftar.html'; return; }

  setEl('topbar-title', `Detail: ${noReg}`);
  setEl('breadcrumb',   `Kepala Dinas / Daftar / ${noReg}`);

  // renderPanelInfo dipanggil dari HTML
  renderPanelChain(noReg);
}

function switchDetailTab(tab) {
  document.querySelectorAll('.detail-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('dtab-' + tab).classList.add('active');
  document.getElementById('panel-info').style.display  = tab === 'info'  ? '' : 'none';
  document.getElementById('panel-chain').style.display = tab === 'chain' ? '' : 'none';
}

function _renderPanelInfoBase(noReg, session) {
  const blok       = getBlokPertama(chain, noReg);
  const blokRevisi = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_REVISION);
  const dataAktif  = blokRevisi?.data || blok?.data;
  const blokVerif  = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.VERIFICATION_DECISION && b.data.keputusan === 'LOLOS');
  const blokSurvei = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.FIELD_SURVEY);
  const blokKoord  = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.COORDINATOR_DECISION);
  const blokSekre  = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.SECRETARY_DECISION);
  const blokKetua  = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.HEAD_DECISION);
  const status     = getStatusTerkini(chain, noReg);
  const bisaKeputusan = ['PROSES_KEPUTUSAN','PENDING_KEPUTUSAN'].includes(status);
  const sudahPutus = !!blokKetua;

  if (!blok) {
    document.getElementById('detail-container').innerHTML =
      `<div class="info-box warning"><span class="ib-icon"></span><span>Permohonan tidak ditemukan.</span></div>`;
    return;
  }

  document.getElementById('detail-container').innerHTML = `

    <div class="info-box ${bisaKeputusan ? (status === 'PENDING_KEPUTUSAN' ? 'danger' : 'warning') : sudahPutus ? 'success' : 'info'}" style="margin-bottom:18px">
      <span class="ib-icon">${bisaKeputusan ? (status === 'PENDING_KEPUTUSAN' ? '' : '') : sudahPutus ? '✅' : 'ℹ️'}</span>
      <div>
        <strong>Status: </strong>${statusBadge(status)}
        ${status === 'PENDING_KEPUTUSAN' ? (() => {
          const blokInvalidCek = chain.filter(b => b.data.noReg === noReg).find(b => b.data.type === BLOCK_TYPE.BLOCKCHAIN_INVALID);
          if (blokInvalidCek) {
            return '<br><span style="font-size:12px;margin-top:4px;display:block;color:#7c2d12;background:#fef2f2;padding:6px 10px;border-radius:6px;border:1px solid #fca5a5">⚠️ Permohonan ini diblokir karena <strong>integritas blockchain tidak valid</strong>. Kepala Dinas perlu mengeluarkan surat penolakan resmi atas dasar pelanggaran integritas data.</span>';
          }
          return '<br><span style="font-size:12px;margin-top:4px;display:block;color:var(--danger)">Permohonan ini <strong>ditolak oleh aktor perantara</strong>. Kepala Dinas perlu mengeluarkan surat penolakan resmi.</span>';
        })() : ''}
        ${bisaKeputusan && status !== 'PENDING_KEPUTUSAN' ? '<br><span style="font-size:12px;margin-top:4px;display:block">Baca seluruh riwayat permohonan sebelum memberikan keputusan final.</span>' : ''}
        ${sudahPutus ? `<br><span style="font-size:12px;margin-top:4px;display:block">
          Keputusan sudah diberikan pada ${formatDateTime(blokKetua.timestamp)}.
        </span>` : ''}
      </div>
    </div>

    <div style="margin-bottom:18px;display:flex;gap:10px;flex-wrap:wrap">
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
          ${blokVerif.data.catatan && blokVerif.data.catatan !== '—'
            ? `<div style="font-size:12px;color:var(--gray-600);margin-top:5px">${blokVerif.data.catatan}</div>` : ''}
        </div>
      </div>` : `<div style="color:var(--gray-400);font-size:13px">Data tidak ditemukan.</div>`}
    </div>

    <!-- 4. Hasil Survei -->
    <div class="detail-section">
      <div class="detail-section-title">🔧 Hasil Survei Tim Teknis</div>
      ${blokSurvei ? `
      <div class="hasil-box info" style="margin-bottom:12px">
        <span class="hasil-box-icon">🔧</span>
        <div>
          <div class="hasil-box-title">Survei Lapangan Selesai</div>
          <div class="hasil-box-meta">Oleh ${blokSurvei.data.timTeknisNama || '—'} · ${formatDateTime(blokSurvei.timestamp)}</div>
        </div>
      </div>
      <div class="detail-grid">
        <div><div class="dg-key">Tanggal Kunjungan</div><div class="dg-val">${blokSurvei.data.tanggalKunjungan || '—'}</div></div>
        <div><div class="dg-key">Luas Tempat</div><div class="dg-val">${blokSurvei.data.luasTemp || '—'} m²</div></div>
        <div><div class="dg-key">Kondisi Lokasi</div><div class="dg-val">${blokSurvei.data.kondisiLokasi || '—'}</div></div>
        <div><div class="dg-key">Kesesuaian Data</div><div class="dg-val">${blokSurvei.data.kesesuaianData || '—'}</div></div>
      </div>
      <div style="margin-top:12px">
        <div class="dg-key" style="margin-bottom:5px">Catatan Lapangan</div>
        <div style="font-size:13px;color:var(--gray-700);line-height:1.7;padding:10px 14px;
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
      </div>` : ''}` : `<div style="color:var(--gray-400);font-size:13px">Data tidak ditemukan.</div>`}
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
          ${blokKoord.data.catatan ? `<div style="font-size:12px;color:var(--gray-600);margin-top:5px">${blokKoord.data.catatan}</div>` : ''}
        </div>
      </div>` : `<div style="color:var(--gray-400);font-size:13px">Data tidak ditemukan.</div>`}
    </div>

    <!-- 6. Keputusan Sekretaris -->
    <div class="detail-section">
      <div class="detail-section-title">📝 Keputusan Sekretaris</div>
      ${blokSekre ? `
      <div class="hasil-box ${blokSekre.data.keputusan === 'SETUJU' ? 'success' : 'danger'}">
        <span class="hasil-box-icon">${blokSekre.data.keputusan === 'SETUJU' ? '✅' : '❌'}</span>
        <div>
          <div class="hasil-box-title">${blokSekre.data.keputusan === 'SETUJU' ? 'Disetujui Sekretaris' : 'Ditolak Sekretaris'}</div>
          <div class="hasil-box-meta">Oleh ${blokSekre.data.sekretarisNama || '—'} · ${formatDateTime(blokSekre.timestamp)}</div>
          ${blokSekre.data.catatan ? `<div style="font-size:12px;color:var(--gray-600);margin-top:5px">${blokSekre.data.catatan}</div>` : ''}
        </div>
      </div>` : `<div style="color:var(--gray-400);font-size:13px">Data tidak ditemukan.</div>`}
    </div>

    <!-- Rekomendasi Penolakan (khusus PENDING_KEPUTUSAN) -->
    ${status === 'PENDING_KEPUTUSAN' ? (() => {
      const blokTolak = chain.filter(b => b.data.noReg === noReg).slice().reverse().find(b =>
        ['VERIFICATION_DECISION','COORDINATOR_DECISION','SECRETARY_DECISION'].includes(b.data.type)
        && b.data.keputusan === 'TOLAK'
      );
      const aktorMap = {
        VERIFICATION_DECISION : ' Verifikator',
        COORDINATOR_DECISION  : ' Koordinator',
        SECRETARY_DECISION    : '📝 Sekretaris'
      };
      const aktorLabel = blokTolak ? (aktorMap[blokTolak.data.type] || '—') : '—';
      const aktorNamaKey = {
        VERIFICATION_DECISION : 'verifikatorNama',
        COORDINATOR_DECISION  : 'koordinatorNama',
        SECRETARY_DECISION    : 'sekretarisNama'
      };
      const namaAktor = blokTolak ? (blokTolak.data[aktorNamaKey[blokTolak.data.type]] || '—') : '—';
      return `
      <div class="detail-section" style="border:2px solid var(--danger-bdr);background:var(--danger-bg)">
        <div class="detail-section-title" style="color:var(--danger)">Rekomendasi Penolakan</div>
        <div class="hasil-box danger" style="margin-bottom:14px">
          <span class="hasil-box-icon">❌</span>
          <div>
            <div class="hasil-box-title">Ditolak oleh ${aktorLabel}</div>
            <div class="hasil-box-meta">Oleh ${namaAktor} · ${formatDateTime(blokTolak?.timestamp)}</div>
          </div>
        </div>
        <div class="detail-grid">
          <div><div class="dg-key">Aktor Penolak</div><div class="dg-val">${aktorLabel} — ${namaAktor}</div></div>
          <div><div class="dg-key">Tanggal Penolakan</div><div class="dg-val">${formatDateTime(blokTolak?.timestamp)}</div></div>
        </div>
        <div style="margin-top:12px">
          <div class="dg-key" style="margin-bottom:6px">Alasan Penolakan</div>
          <div style="font-size:13px;color:var(--danger);line-height:1.7;padding:12px 14px;
            background:#fff;border-radius:var(--r-sm);border:1px solid var(--danger-bdr)">
            ${blokTolak?.data?.catatan || '—'}
          </div>
        </div>
        <div class="info-box danger" style="margin-top:14px;margin-bottom:0">
          <span class="ib-icon">👑</span>
          <span>Kepala Dinas perlu mengeluarkan <strong>surat penolakan resmi</strong> berdasarkan rekomendasi di atas.</span>
        </div>
      </div>`;
    })() : ''}

    <!-- 7. Form Keputusan / Hasil Keputusan -->
    ${bisaKeputusan ? `
    <div class="keputusan-section">
      <h4>👑 Keputusan Kepala Dinas</h4>
      <div class="form-group">
        <label class="form-label">Pertimbangan / Catatan Keputusan <span class="req">*</span></label>
        <textarea class="form-control" id="inp-catatan" rows="4"
          placeholder="Tuliskan pertimbangan dan catatan keputusan Anda (minimal 10 karakter)..."
          oninput="toggleKeputusanBtn()"></textarea>
        <div class="form-hint" id="catatan-hint" style="color:var(--danger);display:none">
          Catatan wajib diisi minimal 10 karakter.
        </div>
      </div>

      <!-- Upload Surat Word -->
      <div class="form-group" style="margin-top:16px">
        <label class="form-label">Upload Surat Keputusan (.docx) <span style="color:var(--gray-400);font-weight:400">Opsional</span></label>
        <input type="file" id="inp-surat-word" accept=".docx,.doc,.pdf" style="display:none"
          onchange="previewSuratWord(this)"/>
        <div id="surat-word-trigger" style="border:2px dashed var(--gray-300);border-radius:var(--r);
          padding:14px 18px;cursor:pointer;background:var(--gray-50);transition:all .2s;
          display:flex;align-items:center;gap:12px"
          onmouseenter="this.style.borderColor='var(--blue)'"
          onmouseleave="this.style.borderColor='var(--gray-300)'"
          onclick="document.getElementById('inp-surat-word').click()">
          <span style="font-size:24px">📄</span>
          <div>
            <div id="surat-word-label" style="font-size:13px;font-weight:600;color:var(--gray-600)">Klik untuk upload surat (.docx atau .pdf)</div>
            <div style="font-size:11.5px;color:var(--gray-400);margin-top:2px">Format Word (.docx) atau PDF langsung</div>
          </div>
        </div>
      </div>

      <div class="info-box warning" style="margin-bottom:14px">
        <span class="ib-icon"></span>
        <span>Ini adalah <strong>keputusan final</strong>. Setelah dimining ke blockchain, keputusan <strong>tidak dapat dibatalkan</strong>.</span>
      </div>
      <div class="keputusan-buttons">
        <button class="btn btn-gold" id="btn-terbitkan" disabled onclick="keputusanTerbitkanSIUP('${noReg}')">
          Terbitkan SIUP
        </button>
        <button class="btn btn-danger" id="btn-tolak" disabled onclick="keputusanTolak('${noReg}', ${isBlockchainInvalid})">
          ${isBlockchainInvalid ? '⚠️ Terbitkan Surat Pernyataan Invalid' : 'Tolak Permohonan'}
        </button>
      </div>
    </div>` : sudahPutus ? `
    <div class="detail-section" style="border-color:${status === 'APPROVED' ? 'var(--success-bdr)' : 'var(--danger-bdr)'}">
      <div class="detail-section-title">${status === 'APPROVED' ? 'Keputusan Kepala Dinas' : 'Keputusan Kepala Dinas'}</div>
      <div class="hasil-box ${status === 'APPROVED' ? 'success' : 'danger'}">
        <span class="hasil-box-icon">${status === 'APPROVED' ? '📄' : '❌'}</span>
        <div>
          <div class="hasil-box-title">${status === 'APPROVED' ? 'SIUP Diterbitkan' : 'Permohonan Ditolak'}</div>
          ${blokKetua?.data?.suratUrl ? `
          <div style="margin-top:10px">
            <a href="${blokKetua.data.suratUrl}" target="_blank" download
              style="display:inline-flex;align-items:center;gap:6px;padding:8px 16px;
              background:var(--gold-pale);border:1px solid var(--gold);color:var(--gold-dark);
              border-radius:var(--r-sm);font-size:13px;font-weight:600;text-decoration:none">
              📥 Download Surat PDF
            </a>
          </div>` : ''}
          <div class="hasil-box-meta">Oleh ${blokKetua.data.ketuaNama || session.namaLengkap} · ${formatDateTime(blokKetua.timestamp)}</div>
          ${blokKetua.data.catatan ? `<div style="font-size:12px;color:var(--gray-600);margin-top:5px">${blokKetua.data.catatan}</div>` : ''}
        </div>
      </div>
    </div>` : ''}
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
    PERMIT_APPLICATION   : 'Permohonan Awal',     PERMIT_REVISION       : 'Revisi Pemohon',
    VERIFICATION_DECISION: 'Keputusan Verifikator', FIELD_SURVEY         : 'Hasil Survei Tim Teknis',
    COORDINATOR_DECISION : 'Keputusan Koordinator', SECRETARY_DECISION   : 'Keputusan Sekretaris',
    HEAD_DECISION        : 'Keputusan Kepala Dinas', SIUP_ISSUED         : 'SIUP Diterbitkan',
    FINAL_REJECTION      : 'Penolakan Final',        GENESIS             : 'Genesis Block'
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
//  TOGGLE TOMBOL
// ================================================
function toggleKeputusanBtn() {
  const catatan   = document.getElementById('inp-catatan')?.value.trim() || '';
  const fileInput = document.getElementById('inp-surat-word');
  const adaFile   = fileInput && fileInput.files && fileInput.files.length > 0;
  const valid     = catatan.length >= 10 && adaFile;
  const hint      = document.getElementById('catatan-hint');
  const suratHint = document.getElementById('surat-hint');
  ['btn-terbitkan','btn-tolak'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = !valid;
  });
  if (hint) hint.style.display = catatan.length > 0 && catatan.length < 10 ? 'block' : 'none';
  if (suratHint) suratHint.style.display = !adaFile ? 'block' : 'none';
}

// ================================================
//  KEPUTUSAN KEPALA DINAS
// ================================================
function previewSuratWord(input) {
  const label   = document.getElementById('surat-word-label');
  const trigger = document.getElementById('surat-word-trigger');
  if (input.files && input.files[0]) {
    const file = input.files[0];
    if (label) label.textContent = '📄 ' + file.name;
    if (trigger) {
      trigger.style.borderColor = 'var(--success)';
      trigger.style.background  = 'var(--success-bg)';
      trigger.style.borderStyle = 'solid';
    }
  }
  toggleKeputusanBtn(); // update validasi tombol
}


// Ambil URL surat dari blockchain atau fallback ke API
async function getSuratUrl(noReg) {
  // Cek di blockchain dulu
  const blokKadis = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.HEAD_DECISION);
  if (blokKadis?.data?.suratUrl) return blokKadis.data.suratUrl;

  // Fallback ke API
  try {
    const res  = await fetch('https://blockchain-siup.my.id/api/surat?noReg=' + encodeURIComponent(noReg));
    const data = await res.json();
    if (data.ok && data.url) return data.url;
  } catch(e) {}
  return null;
}

async function uploadSuratWord(noReg, type) {
  const fileInput = document.getElementById('inp-surat-word');
  if (!fileInput || !fileInput.files || fileInput.files.length === 0) return null;

  const _session = getSession();
  const formData = new FormData();
  formData.append('files[]', fileInput.files[0]);
  formData.append('jenis[]', type === 'siup' ? 'surat_persetujuan' : type === 'invalid' ? 'surat_invalid_siup' : 'surat_penolakan');
  formData.append('no_reg', noReg);
  formData.append('user_id', _session?.id ?? '');

  try {
    const res    = await fetch('https://blockchain-siup.my.id/api/upload/dokumen', {
      method : 'POST',
      headers: { 'Accept': 'application/json' },
      body   : formData
    });
    const result = await res.json();
    console.log('Upload response:', JSON.stringify(result));
    // Handle berbagai struktur response
    if (result.ok && result.data && result.data.length > 0) {
      return result.data[0];
    } else if (result.ok && result.data && result.data.url) {
      return result.data;
    } else if (result.success && result.data && result.data.length > 0) {
      return result.data[0];
    } else if (result.url) {
      return result;
    } else if (result.data && result.data.url) {
      return result.data;
    }
  } catch(e) {
    console.error('Upload surat error:', e);
  }
  return null;
}

// ================================================
//  GENERATE SURAT OTOMATIS
// ================================================

// Generate nomor surat: 001/DPMPTSP/[bulan-romawi]/[tahun]
function generateNomorSurat(urutan) {
  const romawi = ['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  const now = new Date();
  const no = String(urutan).padStart(3, '0');
  return `${no}/DPMPTSP/${romawi[now.getMonth()+1]}/${now.getFullYear()}`;
}

// Konversi angka ke Rupiah
function toRupiah(angka) {
  if (!angka) return '—';
  return 'Rp ' + Number(angka).toLocaleString('id-ID') + ',-';
}

// Format tanggal panjang untuk surat
function formatTglSurat(date) {
  return new Date(date).toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' });
}

// Generate QR code sebagai data URL
async function generateQRDataUrl(noReg) {
  return new Promise((resolve, reject) => {
    const div = document.createElement('div');
    div.style.cssText = 'position:absolute;left:-9999px;top:-9999px;';
    document.body.appendChild(div);
    try {
      new QRCode(div, {
        text: `${window.location.origin}/verifikasi.html?noreg=${encodeURIComponent(noReg)}`,
        width: 100, height: 100,
        colorDark: '#000000', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M
      });
      setTimeout(() => {
        const img = div.querySelector('img') || div.querySelector('canvas');
        const src = img ? (img.src || img.toDataURL()) : '';
        document.body.removeChild(div);
        resolve(src);
      }, 300);
    } catch(e) {
      if (document.body.contains(div)) document.body.removeChild(div);
      reject(e);
    }
  });
}

// Generate HTML surat → convert ke PDF → return blob URL
async function generateSuratPDF(noReg, jenis, data) {
  // jenis: 'siup' | 'tolak' | 'invalid'
  const { session, blokApp, nomorSurat, catatan, hashBlok, timestampDeteksi } = data;

  const namaUsaha    = blokApp?.data?.namaUsaha    || '—';
  const jenisUsaha   = blokApp?.data?.jenisUsaha   || '—';
  const bidangUsaha  = blokApp?.data?.bidangUsaha  || '—';
  const alamatUsaha  = blokApp?.data?.alamatUsaha  || '—';
  const modalUsaha   = blokApp?.data?.modalUsaha   || null;
  const namaPemohon  = blokApp?.data?.namaPemohon  || '—';
  const nik          = blokApp?.data?.nik          || '—';
  const tglPengajuan = blokApp?.timestamp ? formatTglSurat(blokApp.timestamp) : (blokApp?.mined_at ? formatTglSurat(blokApp.mined_at) : '—');
  const tglSekarang  = formatTglSurat(new Date());
  const namaKadis    = session?.namaLengkap || '—';
  const jabatanKadis = session?.jabatan || 'Kepala Dinas DPMPTSP';

  // Generate QR
  let qrSrc = '';
  try { qrSrc = await generateQRDataUrl(noReg); } catch(e) { qrSrc = ''; }

  const qrHtml = qrSrc
    ? `<img src="${qrSrc}" width="80" height="80" style="display:block"/>`
    : `<div style="width:80px;height:80px;border:1px solid #ccc;display:flex;align-items:center;justify-content:center;font-size:9px;color:#999">QR</div>`;

  // KOP yang sama untuk semua surat
  const kopHtml = `
    <div style="display:flex;align-items:center;gap:16px;border-bottom:3px solid #000;padding-bottom:10px;margin-bottom:6px">
      <div style="width:70px;height:70px;border:2px solid #1e293b;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:#f8fafc">
        <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
      </div>
      <div style="flex:1;text-align:center">
        <div style="font-size:10pt">PEMERINTAH KOTA MEDAN</div>
        <div style="font-size:14pt;font-weight:bold;text-transform:uppercase;letter-spacing:0.5px">Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu</div>
      </div>
    </div>
    <div style="text-align:center;font-size:10pt;border-bottom:1.5px solid #000;padding-bottom:6px;margin-bottom:16px">KOTA MEDAN</div>`;

  // TTD (QR + nama kadis)
  const ttdKananHtml = `
    <div style="text-align:center;font-size:11pt">
      <div style="display:flex;flex-direction:column;align-items:center;gap:4px;margin-bottom:10px">
        ${qrHtml}
        <div style="font-size:7pt;color:#555;text-align:center;max-width:90px;line-height:1.3">Scan untuk verifikasi keaslian surat</div>
      </div>
      <div style="margin-bottom:4px">Medan, ${tglSekarang}</div>
      <div style="font-weight:bold">a.n. Kepala Dinas DPMPTSP</div>
      <div style="font-size:10pt;color:#444">${namaKadis}</div>
    </div>`;

  let bodyHtml = '';

  if (jenis === 'siup') {
    bodyHtml = `
      <div style="text-align:center;margin-bottom:16px">
        <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;text-decoration:underline;letter-spacing:1px">Surat Izin Usaha Perdagangan</div>
        <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;text-decoration:underline;letter-spacing:1px">( S I U P )</div>
        <div style="font-size:11pt;margin-top:4px">Nomor: <strong>${nomorSurat}</strong></div>
      </div>
      <div style="text-align:justify;line-height:1.8;font-size:11pt;margin-bottom:14px">
        Berdasarkan permohonan yang telah diajukan dan telah memenuhi persyaratan administrasi serta teknis yang ditetapkan, maka dengan ini <strong>Kepala Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu</strong> memberikan Surat Izin Usaha Perdagangan kepada:
      </div>
      <div style="margin-bottom:14px">
        <div style="font-weight:bold;font-size:11pt;margin-bottom:8px">I. DATA PEMILIK USAHA</div>
        <table style="width:100%;border-collapse:collapse;font-size:11pt">
          <tr><td style="width:45%;padding:3px 6px">Nama Pemilik</td><td style="width:5%;text-align:center">:</td><td><strong>${namaPemohon}</strong></td></tr>
          <tr><td style="padding:3px 6px">NIK</td><td style="text-align:center">:</td><td>${nik}</td></tr>
          <tr><td style="padding:3px 6px">Nomor Registrasi</td><td style="text-align:center">:</td><td>${noReg}</td></tr>
        </table>
      </div>
      <div style="margin-bottom:14px">
        <div style="font-weight:bold;font-size:11pt;margin-bottom:8px">II. DATA PERUSAHAAN</div>
        <table style="width:100%;border-collapse:collapse;font-size:11pt">
          <tr><td style="width:45%;padding:3px 6px">Nama Usaha</td><td style="width:5%;text-align:center">:</td><td><strong>${namaUsaha}</strong></td></tr>
          <tr><td style="padding:3px 6px">Jenis Usaha</td><td style="text-align:center">:</td><td>${jenisUsaha}</td></tr>
          <tr><td style="padding:3px 6px">Bidang Usaha</td><td style="text-align:center">:</td><td>${bidangUsaha}</td></tr>
          <tr><td style="padding:3px 6px">Alamat Usaha</td><td style="text-align:center">:</td><td>${alamatUsaha}</td></tr>
          ${modalUsaha ? `<tr><td style="padding:3px 6px">Modal Usaha</td><td style="text-align:center">:</td><td>${toRupiah(modalUsaha)}</td></tr>` : ''}
        </table>
      </div>
      <div style="text-align:justify;line-height:1.8;margin-bottom:20px;font-size:11pt">
        Surat Izin Usaha Perdagangan ini berlaku selama perusahaan masih menjalankan kegiatan usahanya dan tidak melanggar ketentuan peraturan perundang-undangan yang berlaku.
      </div>`;
  } else if (jenis === 'tolak') {
    bodyHtml = `
      <div style="text-align:center;margin-bottom:16px">
        <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;text-decoration:underline;letter-spacing:1px">Surat Penolakan Permohonan</div>
        <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;text-decoration:underline;letter-spacing:1px">Izin Usaha Perdagangan</div>
        <div style="font-size:11pt;margin-top:4px">Nomor: <strong>${nomorSurat}</strong></div>
      </div>
      <div style="text-align:justify;line-height:1.8;font-size:11pt;margin-bottom:14px">
        Berdasarkan hasil evaluasi dan penelaahan terhadap permohonan Surat Izin Usaha Perdagangan yang telah diajukan, dengan ini kami menyampaikan bahwa permohonan berikut <strong>tidak dapat kami setujui</strong>:
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11pt;margin-bottom:14px">
        <tr><td style="width:45%;padding:3px 6px">Nomor Registrasi</td><td style="width:5%;text-align:center">:</td><td><strong>${noReg}</strong></td></tr>
        <tr><td style="padding:3px 6px">Nama Pemohon</td><td style="text-align:center">:</td><td>${namaPemohon}</td></tr>
        <tr><td style="padding:3px 6px">NIK</td><td style="text-align:center">:</td><td>${nik}</td></tr>
        <tr><td style="padding:3px 6px">Nama Usaha</td><td style="text-align:center">:</td><td>${namaUsaha}</td></tr>
        <tr><td style="padding:3px 6px">Jenis Usaha</td><td style="text-align:center">:</td><td>${jenisUsaha}</td></tr>
        <tr><td style="padding:3px 6px">Tanggal Pengajuan</td><td style="text-align:center">:</td><td>${tglPengajuan}</td></tr>
      </table>
      <div style="font-weight:bold;font-size:11pt;margin-bottom:6px">Alasan Penolakan:</div>
      <div style="border:1px solid #ccc;border-radius:4px;padding:12px 14px;background:#fafafa;margin-bottom:14px;font-size:11pt;line-height:1.7">${catatan || '—'}</div>
      <div style="text-align:justify;line-height:1.8;margin-bottom:20px;font-size:11pt">
        Pemohon dapat mengajukan permohonan kembali setelah memenuhi persyaratan yang diperlukan dan melengkapi dokumen sesuai ketentuan yang berlaku.
      </div>`;
  } else {
    // invalid
    bodyHtml = `
      <div style="text-align:center;margin-bottom:16px">
        <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;text-decoration:underline;letter-spacing:1px">Surat Pernyataan</div>
        <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;text-decoration:underline;letter-spacing:1px">Ketidakvalidan Integritas Data Blockchain</div>
        <div style="font-size:11pt;margin-top:4px">Nomor: <strong>${nomorSurat}</strong></div>
      </div>
      <div style="text-align:justify;line-height:1.8;font-size:11pt;margin-bottom:14px">
        Yang bertanda tangan di bawah ini, Kepala Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu, dengan ini menyatakan bahwa sistem blockchain perizinan telah mendeteksi <strong>pelanggaran integritas data</strong> pada permohonan berikut:
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11pt;margin-bottom:14px">
        <tr><td style="width:45%;padding:3px 6px">Nomor Registrasi</td><td style="width:5%;text-align:center">:</td><td><strong>${noReg}</strong></td></tr>
        <tr><td style="padding:3px 6px">Nama Pemohon</td><td style="text-align:center">:</td><td>${namaPemohon}</td></tr>
        <tr><td style="padding:3px 6px">NIK</td><td style="text-align:center">:</td><td>${nik}</td></tr>
        <tr><td style="padding:3px 6px">Nama Usaha</td><td style="text-align:center">:</td><td>${namaUsaha}</td></tr>
        <tr><td style="padding:3px 6px">Jenis Usaha</td><td style="text-align:center">:</td><td>${jenisUsaha}</td></tr>
        <tr><td style="padding:3px 6px">Tanggal Pengajuan</td><td style="text-align:center">:</td><td>${tglPengajuan}</td></tr>
        <tr><td style="padding:3px 6px">Waktu Deteksi Insiden</td><td style="text-align:center">:</td><td>${timestampDeteksi || tglSekarang}</td></tr>
      </table>
      <div style="border:1.5px solid #dc2626;border-radius:4px;padding:12px 14px;background:#fff8f8;margin-bottom:14px;font-size:10.5pt;line-height:1.7">
        <div style="font-weight:bold;color:#dc2626;margin-bottom:8px">⚠ Data Forensik Blockchain</div>
        <table style="width:100%;border-collapse:collapse;font-size:10.5pt">
          <tr><td style="width:45%;padding:3px 6px">Hash Blok Terakhir Valid</td><td style="width:5%;text-align:center">:</td><td style="font-family:monospace;font-size:9pt;word-break:break-all">${hashBlok || '—'}</td></tr>
        </table>
      </div>
      <div style="text-align:justify;line-height:1.8;margin-bottom:20px;font-size:11pt">
        Surat pernyataan ini diterbitkan sebagai bukti resmi bahwa telah terjadi pelanggaran integritas data blockchain. Segala tindak lanjut akan dilaksanakan sesuai ketentuan peraturan perundang-undangan yang berlaku.
      </div>`;
  }

  // Catatan kiri bawah
  const catatanKiri = `
    <div style="max-width:55%;font-size:10.5pt;line-height:1.6">
      <p style="margin-bottom:6px"><strong>Catatan Verifikasi:</strong></p>
      <p style="font-size:10pt;color:#444">Surat ini diterbitkan secara digital dan tercatat dalam sistem blockchain DPMPTSP. Keaslian surat dapat diverifikasi dengan memindai kode QR di samping.</p>
      <p style="font-size:9pt;color:#888;margin-top:6px">Hash: <span style="font-family:monospace">${hashBlok ? hashBlok.substring(0,20) + '...' : '—'}</span></p>
    </div>`;

  const watermarkText = jenis === 'siup' ? 'RESMI' : jenis === 'tolak' ? 'DITOLAK' : 'TIDAK VALID';
  const watermarkColor = jenis === 'siup' ? 'rgba(0,128,0,0.06)' : 'rgba(180,0,0,0.05)';

  const fullHtml = `
    <!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/>
    <style>
      * { margin:0; padding:0; box-sizing:border-box; }
      body { font-family:'Times New Roman',Times,serif; font-size:12pt; color:#000; background:#fff; }
      .page { width:210mm; min-height:297mm; margin:0 auto; padding:20mm 25mm 20mm 35mm; position:relative; }
      .watermark { position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-size:72pt;font-weight:bold;color:${watermarkColor};white-space:nowrap;pointer-events:none;z-index:0; }
      .footer { position:absolute;bottom:10mm;left:35mm;right:25mm;border-top:1px solid #ccc;padding-top:4px;font-size:8pt;color:#666;display:flex;justify-content:space-between; }
    </style></head><body>
    <div class="page">
      <div class="watermark">${watermarkText}</div>
      ${kopHtml}
      ${bodyHtml}
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:10px;gap:20px">
        ${catatanKiri}
        ${ttdKananHtml}
      </div>
      <div class="footer">
        <span>Diterbitkan oleh Sistem Informasi Perizinan DPMPTSP</span>
        <span>${noReg} &nbsp;|&nbsp; ${tglSekarang}</span>
      </div>
    </div>
    </body></html>`;

  // Convert HTML ke PDF pakai html2canvas + jsPDF
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:794px;height:1123px;border:none;';
    document.body.appendChild(iframe);
    iframe.onload = async () => {
      try {
        const canvas = await html2canvas(iframe.contentDocument.body, {
          scale: 1.5, useCORS: true, allowTaint: true, backgroundColor: '#ffffff',
          width: 794, height: 1123
        });
        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
        pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
        const pdfBlob = pdf.output('blob');
        document.body.removeChild(iframe);
        resolve(pdfBlob);
      } catch (e) {
        document.body.removeChild(iframe);
        reject(e);
      }
    };
    iframe.contentDocument.open();
    iframe.contentDocument.write(fullHtml);
    iframe.contentDocument.close();
  });
}

// Upload PDF blob ke server → return { url, filename }
async function uploadPDFBlob(noReg, jenis, pdfBlob) {
  const noRegClean = noReg.replace(/\//g, '_');
  const ts = Math.floor(Date.now() / 1000);
  const jenisFileName = jenis === 'siup' ? 'surat_persetujuan' : jenis === 'invalid' ? 'surat_invalid_siup' : 'surat_penolakan';
  const filename = `${jenisFileName}_${noRegClean}_${ts}.pdf`;

  const formData = new FormData();
  formData.append('files[]', pdfBlob, filename);
  formData.append('jenis[]', jenisFileName);
  formData.append('noReg', noReg);

  const res = await fetch(BASE_API + '/upload/dokumen', {
    method: 'POST',
    headers: { 'Accept': 'application/json' },
    body: formData
  });
  const result = await res.json();
  if (!result.ok || !result.data || !result.data[0]) throw new Error('Upload gagal');
  return result.data[0];
}

async function keputusanTerbitkanSIUP(noReg) {
  const session = getSession();
  const catatan = document.getElementById('inp-catatan')?.value.trim() || '—';
  const noSIUP  = `SIUP-${new Date().getFullYear()}-${noReg.split('/').pop()}`;

  // Hitung nomor surat
  const bloksKadis = chain.filter(b => b.data.type === BLOCK_TYPE.HEAD_DECISION);
  const nomorSurat = generateNomorSurat(bloksKadis.length + 1);
  const blokApp    = getBlokPertama(chain, noReg);

  // Generate surat otomatis
  showMiningOverlay('Membuat Surat SIUP...', 'Sistem sedang generate dokumen PDF');
  let suratData;
  try {
    const pdfBlob = await generateSuratPDF(noReg, 'siup', { session, blokApp, nomorSurat, catatan, hashBlok: chain.filter(b=>b.data.noReg===noReg).slice(-1)[0]?.hash });
    suratData = await uploadPDFBlob(noReg, 'siup', pdfBlob);
  } catch (e) {
    hideMiningOverlay();
    showToast('Gagal generate surat. Coba lagi.', 'danger');
    return;
  }

  showMiningOverlay('Mining Keputusan Kepala Dinas...', 'SIUP sedang diterbitkan ke blockchain');
  try {
    await addBlock(chain, {
      type      : BLOCK_TYPE.HEAD_DECISION,
      noReg, status: 'APPROVED', keputusan: 'TERBITKAN_SIUP',
      catatan, noSIUP, nomorSurat,
      suratUrl  : suratData.url,
      suratNama : suratData.filename,
      ketuaId   : session.id,
      ketuaNama : session.namaLengkap,
      ketuaJabatan: session.jabatan || 'Kepala Dinas DPMPTSP'
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain.', 'danger');
    return;
  }

  hideMiningOverlay();
  showToast(`SIUP berhasil diterbitkan! No: ${noSIUP}`, 'success');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

async function keputusanTolak(noReg, isInvalid = false) {
  const session  = getSession();
  const catatan  = document.getElementById('inp-catatan')?.value.trim() || '—';
  const blokApp  = getBlokPertama(chain, noReg);
  const bloksKadis = chain.filter(b => b.data.type === BLOCK_TYPE.HEAD_DECISION);
  const nomorSurat = generateNomorSurat(bloksKadis.length + 1);
  const hashBlok   = chain.filter(b => b.data.noReg === noReg).slice(-1)[0]?.hash || '';
  const jenis      = isInvalid ? 'invalid' : 'tolak';

  showMiningOverlay('Membuat Surat...', isInvalid ? 'Sistem sedang generate surat pernyataan invalid' : 'Sistem sedang generate surat penolakan');

  let suratData;
  try {
    const pdfBlob = await generateSuratPDF(noReg, jenis, {
      session, blokApp, nomorSurat, catatan, hashBlok,
      timestampDeteksi: formatTglSurat(new Date())
    });
    suratData = await uploadPDFBlob(noReg, jenis, pdfBlob);
  } catch (e) {
    hideMiningOverlay();
    showToast('Gagal generate surat. Coba lagi.', 'danger');
    return;
  }

  showMiningOverlay('Mining Keputusan Kepala Dinas...', 'Surat sedang diproses ke blockchain');
  try {
    await addBlock(chain, {
      type     : BLOCK_TYPE.HEAD_DECISION,
      noReg,
      status   : 'REJECTED',
      keputusan: isInvalid ? 'SURAT_INVALID' : 'TOLAK',
      catatan, nomorSurat,
      suratUrl : suratData.url,
      suratNama: suratData.filename,
      ketuaId  : session.id,
      ketuaNama: session.namaLengkap,
      ketuaJabatan: session.jabatan || 'Kepala Dinas DPMPTSP'
    }, (n, h) => updateMiningProgress(n, h));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain.', 'danger');
    return;
  }

  hideMiningOverlay();
  showToast(isInvalid ? 'Surat Pernyataan Invalid berhasil diterbitkan.' : `Permohonan ${noReg} ditolak. Surat penolakan diterbitkan.`, 'danger');
  setTimeout(() => window.location.href = 'daftar.html', 1800);
}

// ================================================
//  BLOCKCHAIN EXPLORER
// ================================================
async function _initExplorerBase() {
  const session = requireAuth('kepala_dinas');
  if (!session) return;

  initSidebar('ketua', 'explorer', MENU_KETUA);
  renderTopbarUser(session);

  chain = await initChain();
  renderExplorer('semua');
}

function validateChain(c) {
  // Validasi per noReg — setiap permohonan punya chain sendiri
  const noRegs = [...new Set(c.filter(b => b.data.noReg).map(b => b.data.noReg))];
  for (const nr of noRegs) {
    const bloks = c.filter(b => b.data.noReg === nr).sort((a, b) => a.index - b.index);
    // Jika ada blok BLOCKCHAIN_INVALID → chain ini selalu invalid, apapun kondisi hash
    const adaBlokInvalid = bloks.find(b => b.data.type === BLOCK_TYPE.BLOCKCHAIN_INVALID);
    if (adaBlokInvalid) {
      return { valid: false, blockIndex: adaBlokInvalid.index, noReg: nr };
    }
    for (let i = 1; i < bloks.length; i++) {
      if (bloks[i].prevHash !== bloks[i-1].hash) {
        return { valid: false, blockIndex: bloks[i].index, noReg: nr };
      }
    }
  }
  return { valid: true };
}

function renderExplorer(filter) {
  document.querySelectorAll('.explorer-filter-btn').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('efbtn-' + filter);
  if (btn) btn.classList.add('active');

  const noRegs = getSemuaNoReg(chain);
  const validity = validateChain(chain);

  const filtered = noRegs.filter(nr => {
    const s = getStatusTerkini(chain, nr);
    if (filter === 'semua')    return true;
    if (filter === 'approved') return s === 'APPROVED';
    if (filter === 'rejected') return s === 'REJECTED';
    if (filter === 'proses')   return !['APPROVED','REJECTED'].includes(s);
    return true;
  });

  document.getElementById('explorer-container').innerHTML = `

    <!-- Header Explorer -->
    <div class="explorer-header">
      <div class="explorer-header-left">
        <h3> Blockchain Explorer</h3>
        <p>Timeline lengkap seluruh permohonan dalam sistem · ${chain.length} total blok</p>
      </div>
      <div class="${validity.valid ? 'chain-valid-badge valid' : 'chain-valid-badge invalid'}">
        ${validity.valid
          ? '<span>🔒</span><span>Semua Chain Valid</span>'
          : `<span></span><span>Chain Tidak Valid (${validity.noReg} · Block #${validity.blockIndex})</span>`}
      </div>
    </div>

    <!-- Filter -->
    <div class="explorer-filter">
      <button class="explorer-filter-btn ${filter==='semua'?'active':''}"    id="efbtn-semua"    onclick="renderExplorer('semua')">Semua (${noRegs.length})</button>
      <button class="explorer-filter-btn ${filter==='proses'?'active':''}"   id="efbtn-proses"   onclick="renderExplorer('proses')">🔄 Sedang Berjalan</button>
      <button class="explorer-filter-btn ${filter==='approved'?'active':''}" id="efbtn-approved" onclick="renderExplorer('approved')">SIUP Terbit</button>
      <button class="explorer-filter-btn ${filter==='rejected'?'active':''}" id="efbtn-rejected" onclick="renderExplorer('rejected')">Ditolak</button>
    </div>

    <!-- Timeline per Permohonan -->
    ${filtered.length === 0 ? `
    <div class="empty-state"><div class="empty-icon"></div>
    <h4>Tidak ada data</h4><p>Belum ada permohonan untuk filter ini.</p></div>` :
    filtered.map(nr => renderTimelineCard(nr)).join('')}
  `;
}

function renderTimelineCard(noReg) {
  const blok   = getBlokPertama(chain, noReg);
  const status = getStatusTerkini(chain, noReg);
  const bloks  = chain.filter(b => b.data.noReg === noReg);

  // Definisi tahapan
  const steps = [
    { key: 'pengajuan',   label: 'Pengajuan Berkas',      type: BLOCK_TYPE.PERMIT_APPLICATION,    icon: '' },
    { key: 'verifikasi',  label: 'Verifikasi Berkas',     type: BLOCK_TYPE.VERIFICATION_DECISION, icon: '' },
    { key: 'survei',      label: 'Survei Tim Teknis',     type: BLOCK_TYPE.FIELD_SURVEY,          icon: '🔧' },
    { key: 'koordinator', label: 'Keputusan Koordinator', type: BLOCK_TYPE.COORDINATOR_DECISION,  icon: '' },
    { key: 'sekretaris',  label: 'Keputusan Sekretaris',  type: BLOCK_TYPE.SECRETARY_DECISION,    icon: '📝' },
    { key: 'ketuadinas',  label: 'Keputusan Kepala Dinas',type: BLOCK_TYPE.HEAD_DECISION,         icon: '👑' },
  ];

  const stepsHtml = steps.map(step => {
    const blokStep = bloks.find(b => b.data.type === step.type);
    let state = 'waiting', meta = '', note = '', hashHtml = '';

    if (blokStep) {
      const isRejected = blokStep.data.keputusan === 'TOLAK' ||
                         blokStep.data.status === 'REJECTED' ||
                         blokStep.data.status === 'PENDING_KEPUTUSAN';
      state = isRejected ? 'rejected' : 'done';
      meta  = formatDateTime(blokStep.timestamp);

      if (blokStep.data.catatan && blokStep.data.catatan !== '—') note = blokStep.data.catatan;
      else if (blokStep.data.catatanLapangan) note = blokStep.data.catatanLapangan;

      hashHtml = `
        <div class="hash-detail" style="margin-top:6px">
          <div class="hash-detail-row"><span>hash</span><span>${blokStep.hash}</span></div>
          <div class="hash-detail-row"><span>prev</span><span>${blokStep.prevHash}</span></div>
          <div class="hash-detail-row"><span>block</span><span>#${blokStep.index} · nonce: ${blokStep.nonce?.toLocaleString('id-ID') || '0'}</span></div>
        </div>`;
    } else {
      // Cek apakah step ini adalah step berikutnya (pending)
      const prevStep = steps[steps.indexOf(step) - 1];
      if (!prevStep || bloks.find(b => b.data.type === prevStep.type)) {
        if (!['APPROVED','REJECTED'].includes(status)) state = 'pending';
      }
    }

    return `
      <div class="tl-step ${state}">
        <div class="tl-dot">${step.icon}</div>
        <div class="tl-content">
          <div class="tl-label">${step.label}</div>
          ${meta ? `<div class="tl-meta">${meta}</div>` : '<div class="tl-meta" style="color:var(--gray-300)">Belum diproses</div>'}
          ${note ? `<div class="tl-note">${note}</div>` : ''}
          ${hashHtml}
        </div>
      </div>`;
  }).join('');

  // Status akhir
  let finalBadge = '';
  if (status === 'APPROVED') {
    const blokKadisTmp = bloks.find(b => b.data.type === BLOCK_TYPE.HEAD_DECISION);
    finalBadge = `<div style="margin-top:10px;padding:10px 14px;background:var(--success-bg);border:1px solid var(--success-bdr);border-radius:var(--r-sm)">
      <span style="font-size:13px;font-weight:700;color:var(--success)">SIUP Diterbitkan</span>
      ${blokKadisTmp?.data?.noSIUP ? `<span style="font-size:12px;color:var(--gray-500);margin-left:8px">No: ${blokKadisTmp.data.noSIUP}</span>` : ''}
      <a href="surat.html?noreg=${noReg}&type=siup" style="float:right;font-size:11px;color:var(--success);font-weight:600">Cetak SIUP →</a>
    </div>`;
  } else if (status === 'REJECTED') {
    finalBadge = `<div style="margin-top:10px;padding:10px 14px;background:var(--danger-bg);border:1px solid var(--danger-bdr);border-radius:var(--r-sm)">
      <span style="font-size:13px;font-weight:700;color:var(--danger)">Permohonan Ditolak</span>
    </div>`;
  }

  return `
    <div class="perm-timeline-card">
      <div class="perm-timeline-head" onclick="toggleTimeline('tl-${noReg}')">
        <div>
          <div class="perm-timeline-noreg">${noReg}</div>
          <div class="perm-timeline-nama">${blok?.data?.namaPemohon || '—'} · ${blok?.data?.namaUsaha || '—'}</div>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          ${statusBadge(status)}
          <span style="color:var(--gray-400);font-size:12px" id="arrow-${noReg}">▼</span>
        </div>
      </div>
      <div class="perm-timeline-body" id="tl-${noReg}">
        <div class="timeline-steps">${stepsHtml}</div>
        ${finalBadge}
      </div>
    </div>`;
}

function toggleTimeline(id) {
  const el    = document.getElementById(id);
  const noreg = id.replace('tl-', '');
  const arrow = document.getElementById('arrow-' + noreg);
  if (el) {
    el.classList.toggle('open');
    if (arrow) arrow.textContent = el.classList.contains('open') ? '▲' : '▼';
  }
}

// ================================================
//  SURAT
// ================================================
async function initSurat() {
  const session = requireAuth('kepala_dinas');
  if (!session) return;

  initSidebar('ketua', 'detail', MENU_KETUA);
  renderTopbarUser(session);

  chain = await initChain();

  const params = new URLSearchParams(window.location.search);
  const noReg  = params.get('noreg');
  const type   = params.get('type') || 'siup';

  if (!noReg) { window.location.href = 'daftar.html'; return; }

  setEl('topbar-title', type === 'siup' ? 'Surat Izin Usaha (SIUP)' : 'Surat Penolakan');
  setEl('breadcrumb',   `Kepala Dinas / ${type === 'siup' ? 'SIUP' : 'Surat Penolakan'} / ${noReg}`);

  renderSurat(noReg, type, session);
}

function renderSurat(noReg, type, session) {
  const blok      = getBlokPertama(chain, noReg);
  const blokRevisi= chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_REVISION);
  const data      = blokRevisi?.data || blok?.data;
  const blokKetua = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.HEAD_DECISION);
  // SIUP_ISSUED block dihapus — noSIUP ada di HEAD_DECISION

  if (!blok || !blokKetua) {
    document.getElementById('surat-container').innerHTML =
      `<div class="info-box warning"><span class="ib-icon"></span><span>Data surat tidak ditemukan.</span></div>`;
    return;
  }

  const tglSurat    = formatTgl(blokKetua.timestamp);
  const namaKetua   = blokKetua.data.ketuaNama || session.namaLengkap;
  const jabatanKetua= blokKetua.data.ketuaJabatan || 'Kepala Dinas DPMPTSP Kota Medan';
  const noSIUP      = blokKetua.data.noSIUP || '—';

  const isSIUP = type === 'siup';

  const isiSurat = isSIUP ? `
    <p>Yang bertanda tangan di bawah ini, Kepala Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu (DPMPTSP) Kota Medan, dengan ini menerangkan bahwa:</p>

    <table class="surat-data-table">
      <tr><td>Nama Pemohon</td><td>:</td><td><strong>${data?.namaPemohon || '—'}</strong></td></tr>
      <tr><td>NIK</td><td>:</td><td>${data?.nik || '—'}</td></tr>
      <tr><td>Alamat</td><td>:</td><td>${data?.alamat || '—'}, ${data?.kecamatan || '—'}</td></tr>
      <tr><td>Nama Usaha</td><td>:</td><td><strong>${data?.namaUsaha || '—'}</strong></td></tr>
      <tr><td>Jenis Usaha</td><td>:</td><td>${data?.jenisUsaha || '—'}</td></tr>
      <tr><td>Bidang Usaha</td><td>:</td><td>${data?.bidangUsaha || '—'}</td></tr>
      <tr><td>Modal Usaha</td><td>:</td><td>${fmtRupiah(data?.modal)}</td></tr>
      <tr><td>Jumlah Tenaga Kerja</td><td>:</td><td>${data?.jumlahTK || '0'} orang</td></tr>
      <tr><td>Alamat Usaha</td><td>:</td><td>${data?.alamatUsaha || '—'}</td></tr>
    </table>

    <p>Telah memenuhi seluruh persyaratan dan dinyatakan <strong>LAYAK</strong> untuk diberikan izin usaha berdasarkan hasil verifikasi berkas, survei lapangan, dan pertimbangan teknis yang dilakukan oleh pejabat berwenang.</p>

    <p>Izin ini berlaku sejak tanggal ditetapkan dan wajib diperpanjang sesuai dengan ketentuan yang berlaku.</p>

    <p style="margin-top:16px"><strong>Pertimbangan:</strong><br>${blokKetua.data.catatan || '—'}</p>
  ` : `
    <p>Yang bertanda tangan di bawah ini, Kepala Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu (DPMPTSP) Kota Medan, setelah melakukan evaluasi dan pertimbangan yang matang terhadap permohonan Surat Izin Usaha Perdagangan (SIUP) dari:</p>

    <table class="surat-data-table">
      <tr><td>Nama Pemohon</td><td>:</td><td><strong>${data?.namaPemohon || '—'}</strong></td></tr>
      <tr><td>NIK</td><td>:</td><td>${data?.nik || '—'}</td></tr>
      <tr><td>Nama Usaha</td><td>:</td><td><strong>${data?.namaUsaha || '—'}</strong></td></tr>
      <tr><td>Jenis Usaha</td><td>:</td><td>${data?.jenisUsaha || '—'}</td></tr>
      <tr><td>Alamat Usaha</td><td>:</td><td>${data?.alamatUsaha || '—'}</td></tr>
    </table>

    <p>Menyatakan bahwa permohonan SIUP tersebut <strong>DITOLAK</strong> dengan alasan sebagai berikut:</p>
    <p class="indent"><strong>${blokKetua.data.catatan || '—'}</strong></p>
    <p>Pemohon dapat mengajukan permohonan kembali setelah memenuhi persyaratan yang ditetapkan.</p>
  `;

  document.getElementById('surat-container').innerHTML = `
    <div class="surat-wrap">

      <div class="surat-actions">
        <a href="detail.html?noreg=${noReg}" class="btn btn-outline btn-sm">← Kembali ke Detail</a>
        <button class="btn btn-gold" onclick="window.print()">🖨️ Cetak Surat</button>
      </div>

      <div class="surat-paper" id="surat-paper">

        <!-- Kop Surat -->
        <div class="surat-kop">
          <div class="surat-kop-logo">🏛️</div>
          <div class="surat-kop-text">
            <h2>Pemerintah Kota Medan</h2>
            <h3>Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu</h3>
            <p>Jl. Jend. Besar A.H. Nasution No.32, Medan · Telp. (061) 7364135</p>
          </div>
        </div>

        <!-- Judul Surat -->
        <div class="surat-title">
          <h3>${isSIUP ? 'Surat Izin Usaha Perdagangan (SIUP)' : 'Surat Keterangan Penolakan Permohonan SIUP'}</h3>
        </div>
        <div class="surat-nomor">
          Nomor: ${isSIUP ? noSIUP : `TOLAK-${noReg}`}
        </div>

        <!-- Isi Surat -->
        <div class="surat-body">
          ${isiSurat}
        </div>

        <!-- TTD -->
        <div class="surat-ttd">
          <div class="surat-ttd-kanan">
            <div class="ttd-kota">Medan, ${tglSurat}</div>
            <div class="ttd-jabatan">${jabatanKetua},</div>
            <br/><br/><br/>
            <div class="ttd-nama">${namaKetua}</div>
            <div class="ttd-nip">NIP. ${session.nip || '—'}</div>
          </div>
          <div style="clear:both"></div>
        </div>

        <!-- Hash Blockchain -->
        <div class="surat-hash">
           Dokumen ini diverifikasi dengan teknologi blockchain · Hash Blok Keputusan: ${blokKetua.hash} · No. Reg: ${noReg} · Diterbitkan: ${formatDateTime(blokKetua.timestamp)}
        </div>

      </div>
    </div>
  `;
}

// ================================================
//  PROFIL
// ================================================
async function _initProfilBase() {
  const session = requireAuth('kepala_dinas');
  if (!session) return;

  initSidebar('ketua', 'profil', MENU_KETUA);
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
        <p>${session.jabatan || 'Kepala Dinas DPMPTSP Kota Medan'}</p>
        <div class="profil-role-badge">👑 Kepala Dinas</div>
      </div>
    </div>

    <div class="detail-section" style="margin-bottom:14px">
      <div class="detail-section-title"> Statistik Sistem</div>
      <div class="stats-grid stats-grid-5" style="margin-bottom:0">
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--blue-pale)"></div>
          <div class="stat-info"><div class="stat-value">${stats.total}</div><div class="stat-label">Total Permohonan</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--warning-bg)"></div>
          <div class="stat-info"><div class="stat-value" style="color:var(--warning)">${stats.menunggu}</div><div class="stat-label">Menunggu Keputusan</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--success-bg)">📄</div>
          <div class="stat-info"><div class="stat-value" style="color:var(--success)">${stats.approved}</div><div class="stat-label">SIUP Diterbitkan</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--danger-bg)">❌</div>
          <div class="stat-info"><div class="stat-value" style="color:var(--danger)">${stats.rejected}</div><div class="stat-label">Ditolak</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:var(--gold-pale)"></div>
          <div class="stat-info"><div class="stat-value" style="color:var(--gold)">${chain.length}</div><div class="stat-label">Total Blok</div></div>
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
      <button class="btn btn-gold" onclick="simpanProfil()">Simpan Perubahan</button>
    </div>
  `;
}

async function _initLaporanBase() {
  // Ditangani oleh initLaporan() di laporan.html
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
  setTimeout(() => _initProfilBase(), 800);
}

// Load semua surat keputusan untuk halaman detail kadis
async function loadKadisSuratWrap(noReg) {
  try {
    const res  = await fetch('https://blockchain-siup.my.id/api/surat-list?noReg=' + encodeURIComponent(noReg));
    const data = await res.json();
    if (!data.ok || !data.data || data.data.length === 0) return;

    const iconDl = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/></svg>';

    let html = '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">';
    data.data.forEach(function(s) {
      if (s.jenis === 'persetujuan') {
        html += '<a href="'+s.file_url+'" target="_blank" download style="display:inline-flex;align-items:center;gap:6px;padding:8px 16px;background:var(--gold-pale);border:1px solid var(--gold);color:var(--gold-dark);border-radius:var(--r-sm);font-size:13px;font-weight:600;text-decoration:none">'+iconDl+' Download Surat SIUP</a>';
      } else if (s.jenis === 'penolakan') {
        html += '<a href="'+s.file_url+'" target="_blank" download style="display:inline-flex;align-items:center;gap:6px;padding:8px 16px;background:#fef9c3;border:1px solid #fde047;color:#a16207;border-radius:var(--r-sm);font-size:13px;font-weight:600;text-decoration:none">'+iconDl+' Download Surat Penolakan</a>';
      } else if (s.jenis === 'invalid') {
        html += '<a href="'+s.file_url+'" target="_blank" download style="display:inline-flex;align-items:center;gap:6px;padding:8px 16px;background:#fef2f2;border:1px solid #fca5a5;color:#dc2626;border-radius:var(--r-sm);font-size:13px;font-weight:600;text-decoration:none">'+iconDl+' Download Surat Keterangan Invalid</a>';
      }
    });
    html += '</div>';

    var wrap1 = document.getElementById('kadis-surat-wrap');
    var wrap2 = document.getElementById('surat-url-wrap');
    if (wrap1) wrap1.innerHTML = html;
    if (wrap2) wrap2.innerHTML = html;
  } catch(e) {}
}
