// ================================================
//  AUTH.JS — Sistem Autentikasi & Manajemen Sesi
//  Sistem Perizinan SIUP — DPMPTSP Kota Medan
//  Menggunakan API Laravel Backend
// ================================================

const BASE_URL = 'http://blockchain.local/api';
const SESSION_KEY = 'siup_session';

// ── Role Redirect ──
const ROLE_REDIRECT_ROOT = {
  pemohon      : '/pemohon/index.html',
  verifikator  : '/verifikator/index.html',
  timteknis    : '/timteknis/index.html',
  koordinator  : '/koordinator/index.html',
  sekretaris   : '/sekretaris/index.html',
  kepala_dinas : '/ketua/index.html',
  admin        : '/admin/index.html'
};

// ── Role Meta ──
const ROLE_META = {
  pemohon      : { label:'Pemohon',      color:'var(--c-pemohon)',      icon:'' },
  verifikator  : { label:'Verifikator',  color:'var(--c-verifikator)',  icon:'' },
  timteknis    : { label:'Tim Teknis',   color:'var(--c-timteknis)',    icon:'' },
  koordinator  : { label:'Koordinator',  color:'var(--c-koordinator)',  icon:'' },
  sekretaris   : { label:'Sekretaris',   color:'var(--c-sekretaris)',   icon:'' },
  kepala_dinas : { label:'Kepala Dinas', color:'var(--c-kepala-dinas)', icon:'' }
};

// ================================================
//  API HELPER
// ================================================
async function apiPost(endpoint, data) {
  const res = await fetch(BASE_URL + endpoint, {
    method  : 'POST',
    headers : { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body    : JSON.stringify(data)
  });
  return res.json();
}

async function apiGet(endpoint) {
  const res = await fetch(BASE_URL + endpoint, {
    headers: { 'Accept': 'application/json' }
  });
  return res.json();
}

// ================================================
//  LOGIN
// ================================================
async function login(username, password) {
  try {
    const result = await apiPost('/login', { username, password });
    if (result.ok) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(result.session));
      return { ok: true, session: result.session };
    }
    return { ok: false, msg: result.msg || 'Login gagal!' };
  } catch (err) {
    return { ok: false, msg: 'Tidak dapat terhubung ke server!' };
  }
}

// ================================================
//  REGISTER
// ================================================
async function register(data) {
  try {
    const result = await apiPost('/register', data);
    return result;
  } catch (err) {
    return { ok: false, msg: 'Tidak dapat terhubung ke server!' };
  }
}

// ================================================
//  UPDATE PROFIL
// ================================================
async function updateProfil(data) {
  try {
    const result = await apiPost('/profil/update', data);
    if (result.ok) {
      const session = getSession();
      const newSession = { ...session, ...data };
      localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
    }
    return result;
  } catch (err) {
    return { ok: false, msg: 'Tidak dapat terhubung ke server!' };
  }
}

// ================================================
//  SESSION MANAGEMENT
// ================================================
function getSession() {
  const s = localStorage.getItem(SESSION_KEY);
  return s ? JSON.parse(s) : null;
}

function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = '/index.html';
}

function requireAuth(requiredRole) {
  const session = getSession();
  if (!session) {
    window.location.href = '/index.html';
    return null;
  }
  if (requiredRole && session.role !== requiredRole) {
    const dest = ROLE_REDIRECT_ROOT[session.role];
    if (dest) window.location.href = dest;
    return null;
  }
  return session;
}

function redirectIfLoggedIn() {
  const session = getSession();
  if (session) {
    const dest = ROLE_REDIRECT_ROOT[session.role];
    if (dest) window.location.href = dest;
  }
}

// ================================================
//  UI HELPERS
// ================================================
function renderTopbarUser(session) {
  const el = document.getElementById('topbar-user');
  if (!el || !session) return;
  const meta     = ROLE_META[session.role] || {};
  const initials = session.namaLengkap.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const foto     = session.avatar || localStorage.getItem('foto_' + session.id) || session.foto || null;
  const avatarHtml = foto
    ? `<div class="tb-avatar" style="background:transparent;padding:0;overflow:hidden;"><img src="${foto}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" alt="foto"/></div>`
    : `<div class="tb-avatar" style="background:${meta.color || '#1a56db'}">${initials}</div>`;
  el.innerHTML = `
    <div class="tb-user">
      ${session.role !== 'admin' ? `
      <a href="notifikasi.html" class="tb-bell" title="Notifikasi" style="position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:8px;color:var(--gray-500);text-decoration:none;transition:background .15s" onmouseenter="this.style.background='var(--gray-100)'" onmouseleave="this.style.background='transparent'">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        <span id="tb-bell-badge" style="display:none;position:absolute;top:2px;right:2px;background:#dc2626;color:#fff;font-size:10px;font-weight:700;min-width:16px;height:16px;border-radius:8px;align-items:center;justify-content:center;padding:0 4px;line-height:16px;text-align:center"></span>
      </a>` : ''}
      <div class="tb-info">
        <div class="tb-name">${session.namaLengkap}</div>
        <div class="tb-role">${meta.label || session.role}</div>
      </div>
      ${avatarHtml}
      <button class="tb-logout" onclick="logout()" title="Keluar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg></button>
    </div>
  `;

  // Update badge notifikasi (async, tidak blocking)
  updateBellBadge(session);
}

async function updateBellBadge(session) {
  const badge = document.getElementById('tb-bell-badge');
  const sbBadge = document.getElementById('sb-notif-badge');
  if (!badge && !sbBadge) return;
  try {
    const c = (typeof chain !== 'undefined' && chain.length) ? chain : await initChain();
    const notifs = await getNotifikasi(c, session.role, session);
    const count = notifs.filter(n => n.type === 'action' || n.type === 'alert').length;
    if (count > 0) {
      const text = count > 9 ? '9+' : String(count);
      if (badge) { badge.textContent = text; badge.style.display = 'flex'; }
      if (sbBadge) { sbBadge.textContent = text; sbBadge.style.display = 'flex'; }
    } else {
      if (badge) badge.style.display = 'none';
      if (sbBadge) sbBadge.style.display = 'none';
    }
  } catch (e) {
    // diam — jangan ganggu render topbar kalau gagal
  }
}

function toggleSidebar() {
  const el = document.getElementById('sidebar');
  if (!el) return;
  el.classList.toggle('open');
  let overlay = document.querySelector('.sidebar-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.onclick = () => { el.classList.remove('open'); overlay.classList.remove('show'); };
    document.body.appendChild(overlay);
  }
  overlay.classList.toggle('show', el.classList.contains('open'));
}

function initSidebar(role, activePage, menuItems) {
  const el = document.getElementById('sidebar');
  if (!el) return;
  el.innerHTML = `
    <div class="sb-logo">
      <div class="sb-logo-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></div>
      <div class="sb-logo-text">
        <h2>DPMPTSP</h2>
        <p>Sistem Perizinan SIUP</p>
      </div>
    </div>
    <nav class="sb-nav">
      <div class="sb-section-label">MENU</div>
      ${menuItems.map(item => `
        <a href="${item.href}" class="sb-item ${activePage === item.id ? 'active' : ''}">
          <span class="sb-icon">${item.icon}</span>
          <span class="sb-label">${item.label}</span>
          ${item.id === 'notifikasi' ? '<span id="sb-notif-badge" style="display:none;margin-left:auto;background:#dc2626;color:#fff;font-size:10px;font-weight:700;min-width:18px;height:18px;border-radius:9px;align-items:center;justify-content:center;padding:0 5px;line-height:18px;text-align:center">0</span>' : ''}
        </a>
      `).join('')}
    </nav>
    <div class="sb-footer">
      <button class="sb-logout" onclick="logout()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg> Keluar</button>
    </div>
  `;
}

function showToast(msg, type = 'info') {
  const existing = document.querySelector('.toast-wrap');
  if (existing) existing.remove();
  const container = document.createElement('div');
  container.className = 'toast-wrap';
  const colors = { success:'#059669', danger:'#dc2626', warning:'#d97706', info:'#1a56db' };
  container.innerHTML = `
    <div class="toast toast-${type}" style="border-left-color:${colors[type] || colors.info}">
      ${msg}
    </div>
  `;
  document.body.appendChild(container);
  setTimeout(() => container.remove(), 3500);
}

function statusBadge(status) {
  const map = {
    // Status lama (legacy)
    'DRAFT'                  : ['badge-gray',    '📝 Draft'],
    'MENUNGGU_VERIFIKASI'    : ['badge-warning',  '⏳ Menunggu Verifikasi'],
    'LOLOS_VERIFIKASI'       : ['badge-navy',     '✓ Lolos Verifikasi'],
    'SURVEI_LAPANGAN'        : ['badge-info',     '🔍 Survei Lapangan'],
    'LOLOS_SURVEI'           : ['badge-navy',     '✓ Lolos Survei'],
    'DISETUJUI_KOORDINATOR'  : ['badge-navy',     '✓ Koordinator'],
    'DISETUJUI_SEKRETARIS'   : ['badge-navy',     '✓ Sekretaris'],
    'MENUNGGU_KETUA'         : ['badge-warning',  '⏳ Kepala Dinas'],
    // Status blockchain aktual
    'PROSES_VERIFIKASI'      : ['badge-warning',  '⏳ Menunggu Verifikasi'],
    'DIKEMBALIKAN'           : ['badge-danger',   '↩️ Perlu Revisi'],
    'PROSES_SURVEI'          : ['badge-info',     '🔍 Survei Lapangan'],
    'PROSES_KOORDINASI'      : ['badge-navy',     '📋 Review Koordinator'],
    'PROSES_ADMINISTRASI'    : ['badge-navy',     '📝 Proses Sekretaris'],
    'PROSES_KEPUTUSAN'       : ['badge-warning',  '⏳ Menunggu Kepala Dinas'],
    'PENDING_KEPUTUSAN'      : ['badge-warning',  '⏳ Menunggu Kepala Dinas'],
    'APPROVED'               : ['badge-success',  '✅ SIUP Diterbitkan'],
    'REJECTED'                      : ['badge-danger',   '❌ Ditolak'],
    'BLOCKCHAIN_INVALID'     : ['badge-danger',   '⚠️ Blockchain Invalid'],
  };
  const [cls, label] = map[status] || ['badge-gray', status];
  return `<span class="badge ${cls}">${label}</span>`;
}

// ================================================
//  LAPORAN REKAP — Dipakai sekretaris & kepala dinas
// ================================================
function renderLaporan(chain, session) {
  const container = document.getElementById('page-content');
  if (!container) return;

  // Ambil semua noReg unik
  const noRegs = [...new Set(
    (window.chain||[]).filter(b => b.data && b.data.noReg && b.data.type !== 'GENESIS').map(b => b.data.noReg)
  )];

  // Hitung statistik
  let approved = 0, rejected = 0, proses = 0;
  const perBulan = {};

  noRegs.forEach(nr => {
    const bloks = (window.chain||[]).filter(b => b.data && b.data.noReg === nr);
    const lastBlok = bloks[bloks.length - 1];
    const status = lastBlok?.data?.status || '';

    if (status === 'APPROVED') approved++;
    else if (status === 'REJECTED') rejected++;
    else proses++;

    // Ambil tanggal dari blok pertama permohonan
    const firstBlok = bloks.find(b => b.data.type === 'PERMIT_APPLICATION');
    if (firstBlok) {
      const tgl = new Date(firstBlok.timestamp);
      const key = `${tgl.getFullYear()}-${String(tgl.getMonth()+1).padStart(2,'0')}`;
      perBulan[key] = (perBulan[key] || 0) + 1;
    }
  });

  const total = noRegs.length;

  // Urutkan bulan
  const bulanKeys = Object.keys(perBulan).sort();
  const bulanLabels = bulanKeys.map(k => {
    const [y, m] = k.split('-');
    const nama = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    return `${nama[parseInt(m)-1]} ${y}`;
  });
  const bulanData = bulanKeys.map(k => perBulan[k]);

  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
      <div>
        <h2 style="font-family:var(--font-display);font-size:18px;font-weight:700;color:var(--gray-900)">📊 Laporan Rekap Permohonan</h2>
        <p style="font-size:13px;color:var(--gray-500);margin-top:8px">Rekap seluruh permohonan SIUP dalam sistem.</p>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:24px">
        <span style="font-size:13px;font-weight:600;color:var(--gray-500)">${new Date().toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}</span>
        <div style="display:flex;gap:10px">
          <button class="btn btn-outline btn-sm" onclick="exportExcel()">📥 Export Excel</button>
          <button class="btn btn-gold btn-sm" onclick="exportPDF()">🖨️ Export PDF</button>
        </div>
      </div>
    </div>

    <!-- Grafik -->
    <div style="display:grid;grid-template-columns:3fr 2fr;gap:20px;margin-bottom:24px">
      <div class="card">
        <div class="card-header"><h3>📈 Permohonan Per Bulan</h3></div>
        <div class="card-body" style="padding:20px">
          <canvas id="chartBar" height="80"></canvas>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>Distribusi Status</h3></div>
        <div class="card-body" style="padding:20px;display:flex;align-items:center;justify-content:center">
          <canvas id="chartPie" style="max-height:200px"></canvas>
        </div>
      </div>
    </div>

    ${total === 0 ? '<div class="info-box info"><span class="ib-icon">ℹ️</span><span>Belum ada data permohonan dalam sistem.</span></div>' : ''}
  `;

  // Render grafik setelah DOM ready
  setTimeout(() => {
    renderBarChart(bulanLabels, bulanData);
    renderPieChart(approved, rejected, proses);
  }, 100);
}

function renderBarChart(labels, data) {
  const ctx = document.getElementById('chartBar');
  if (!ctx) return;
  if (window._chartBar) window._chartBar.destroy();
  window._chartBar = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels.length > 0 ? labels : ['Belum ada data'],
      datasets: [{
        label: 'Jumlah Permohonan',
        data: data.length > 0 ? data : [0],
        backgroundColor: 'rgba(37,99,235,0.7)',
        borderColor: 'rgba(37,99,235,1)',
        borderWidth: 1,
        borderRadius: 6,
        maxBarThickness: 60,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1 } }
      }
    }
  });
}

function renderPieChart(approved, rejected, proses) {
  const ctx = document.getElementById('chartPie');
  if (!ctx) return;
  if (window._chartPie) window._chartPie.destroy();
  window._chartPie = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['SIUP Terbit', 'Ditolak', 'Diproses'],
      datasets: [{
        data: [approved, rejected, proses],
        backgroundColor: ['#16a34a','#dc2626','#d97706'],
        borderWidth: 2,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 12 } } }
      }
    }
  });
}

function exportExcel() {
  if (typeof XLSX === 'undefined') {
    showToast('Library Excel belum dimuat, coba refresh halaman', 'warning');
    return;
  }
  const noRegs = [...new Set(
    (window.chain||[]).filter(b => b.data && b.data.noReg && b.data.type !== 'GENESIS').map(b => b.data.noReg)
  )];

  const rows = noRegs.map(nr => {
    const bloks  = (window.chain||[]).filter(b => b.data && b.data.noReg === nr);
    const first  = bloks.find(b => b.data.type === 'PERMIT_APPLICATION');
    const last   = bloks[bloks.length - 1];
    return {
      'No. Registrasi' : nr,
      'Nama Pemohon'   : first?.data?.namaPemohon || '—',
      'Nama Usaha'     : first?.data?.namaUsaha   || '—',
      'Jenis Usaha'    : first?.data?.jenisUsaha  || '—',
      'Tanggal Ajuan'  : first ? new Date(first.timestamp).toLocaleDateString('id-ID') : '—',
      'Status'         : last?.data?.status || '—',
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Laporan Rekap');
  XLSX.writeFile(wb, `Laporan_Rekap_SIUP_${new Date().toLocaleDateString('id-ID').replace(/\//g,'-')}.xlsx`);
  showToast('File Excel berhasil didownload!', 'success');
}

function exportPDF() {
  showToast('Membuat PDF...', 'info');
  window.print();
}