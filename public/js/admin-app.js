// ================================================
//  ADMIN APP — Konfigurasi & Helper Shared
// ================================================

const BASE_API = 'https://blockchain-siup.my.id/api';

const MENU_ADMIN = [
  { id: 'dashboard', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`, label: 'Dashboard',         href: 'index.html'      },
  { id: 'monitoring', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`, label: 'Monitoring',        href: 'monitoring.html' },
  { id: 'staf',      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`, label: 'Kelola Staf',      href: 'staf.html'     },
  { id: 'pemohon',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`, label: 'Kelola Pemohon',  href: 'pemohon.html'  },
  { id: 'jenis-usaha', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M3 3h18v4H3z"/><path d="M3 10h18v11H3z"/><line x1="9" y1="15" x2="15" y2="15"/></svg>`, label: 'Kelola Jenis Usaha', href: 'jenis-usaha.html' },
  { id: 'log',       icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`, label: 'Log Aktivitas',   href: 'log.html'      },
  { id: 'profil',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`, label: 'Profil Saya',     href: 'profil.html'   },
];

function initAdminSidebar(activePage) {
  initSidebar('admin', activePage, MENU_ADMIN);
}

// ── Format tanggal ──
function formatTglAdmin(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

// ── Badge status aktif ──
function badgeAktif(isActive) {
  return isActive
    ? '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:99px;font-size:11px;font-weight:700;background:#f0fdf4;color:#16a34a;border:1px solid #bbf7d0">● Aktif</span>'
    : '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:99px;font-size:11px;font-weight:700;background:#fef2f2;color:#dc2626;border:1px solid #fecaca">● Nonaktif</span>';
}

// ── Badge role ──
const ROLE_LABEL = {
  verifikator  : { label: 'Verifikator',   color: '#0e7490' },
  timteknis    : { label: 'Tim Teknis',     color: '#047857' },
  koordinator  : { label: 'Koordinator',   color: '#6d28d9' },
  sekretaris   : { label: 'Sekretaris',    color: '#be185d' },
  kepala_dinas : { label: 'Kepala Dinas',  color: '#b8860b' },
  pemohon      : { label: 'Pemohon',       color: '#1d4ed8' },
  admin        : { label: 'Admin',         color: '#374151' },
};

function badgeRole(role) {
  const m = ROLE_LABEL[role] || { label: role, color: '#94a3b8' };
  return `<span style="display:inline-block;padding:2px 10px;border-radius:99px;font-size:11px;font-weight:700;background:${m.color}18;color:${m.color};border:1px solid ${m.color}30">${m.label}</span>`;
}

// ── Call API ──
async function adminFetch(url, options = {}) {
  const res = await fetch(BASE_API + url, {
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    ...options
  });
  return res.json();
}

// ── Toast (reuse global) ──
// showToast sudah ada di auth.js

// ── Modal helper ──
function bukaModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('show');
}

function tutupModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('show');
}
