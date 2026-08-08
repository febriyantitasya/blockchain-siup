// ================================================
//  PEMOHON-APP.JS — Logika Halaman Pemohon
//  Simulasi Blockchain SIUP DPMPTSP Kota Medan
// ================================================

// Menu sidebar pemohon
const MENU_PEMOHON = [
  { id: 'dashboard', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`, label: 'Dashboard',         href: 'index.html'  },
  { id: 'ajukan',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`, label: 'Ajukan Izin',        href: 'ajukan.html' },
  { id: 'daftar',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`, label: 'Daftar Permohonan', href: 'daftar.html' },
  { id: 'revisi',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,  label: 'Revisi Berkas',     href: 'revisi.html' },
  { id: 'notifikasi', icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`, label: 'Notifikasi',        href: 'notifikasi.html' },
  { id: 'riwayat',   icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/></svg>`, label: 'Riwayat Aktivitas',  href: 'riwayat.html'    },
  { id: 'profil',    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,  label: 'Profil Saya',       href: 'profil.html' }
];

// Inisialisasi sidebar pemohon
function initPemohonSidebar(activePage) {
  initSidebar('pemohon', activePage, MENU_PEMOHON);
}

// Chain global
let chain = [];


// ── Blockchain helper functions ──
function getBlokPertama(c, noReg) {
  return c.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
}
function hitungStats(c) {
  const noRegs = [...new Set(c.filter(b=>b.data.type===BLOCK_TYPE.PERMIT_APPLICATION).map(b=>b.data.noReg))];
  let masuk=0, pending=0, lolos=0, tolak=0;
  noRegs.forEach(nr => {
    masuk++;
    const s = getStatusTerkini(c, nr);
    if(s==='PROSES_VERIFIKASI'||s==='DIKEMBALIKAN') pending++;
    else if(s==='APPROVED') lolos++;
    else if(s==='REJECTED'||s==='PENDING_KEPUTUSAN') tolak++;
  });
  return { masuk, pending, lolos, tolak };
}

function getSemuaNoReg(c) {
  const seen = new Set();
  c.forEach(b => { if (b.data.noReg && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION) seen.add(b.data.noReg); });
  return [...seen];
}
function formatTgl(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' });
}
function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}
function statusBadge(status) {
  const map = {
    'PROSES_VERIFIKASI':  ['#f59e0b','#fffbeb','Menunggu Verifikasi'],
    'DIKEMBALIKAN':       ['#dc2626','#fef2f2','Dikembalikan'],
    'PROSES_SURVEI':      ['#047857','#f0fdf4','Survei Lapangan'],
    'PROSES_KOORDINASI':  ['#6d28d9','#f5f3ff','Review Koordinator'],
    'PROSES_ADMINISTRASI':['#be185d','#fdf2f8','Proses Sekretaris'],
    'PROSES_KEPUTUSAN':   ['#b8860b','#fefce8','Keputusan Kadis'],
    'APPROVED':           ['#16a34a','#f0fdf4','SIUP Diterbitkan'],
    'REJECTED':           ['#dc2626','#fef2f2','Ditolak'],
    'PENDING_KEPUTUSAN':  ['#dc2626','#fef2f2','Ditolak'],
  };
  const [color, bg, label] = map[status] || ['#94a3b8','#f8fafc', status||'—'];
  return '<span style="display:inline-flex;align-items:center;padding:4px 10px;border-radius:99px;font-size:11px;font-weight:700;background:' + bg + ';color:' + color + ';border:1px solid ' + color + '30">' + label + '</span>';
}

// ── UI Helper functions ──
function setEl(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof val === 'string' && val.includes('<')) el.innerHTML = val;
  else el.textContent = val;
}

function getSession() {
  try { return JSON.parse(localStorage.getItem('siup_session')); } catch(e) { return null; }
}

// ================================================
//  DASHBOARD
// ================================================
async function initDashboard() {
  // Cek login, wajib role pemohon
  const session = requireAuth('pemohon');
  if (!session) return;

  initPemohonSidebar('dashboard');
  renderTopbarUser(session);
  document.getElementById('topbar-title').textContent = 'Dashboard';
  document.getElementById('breadcrumb').textContent   = 'Pemohon / Dashboard';

  // Nama sapaan
  const namaDepan = session.namaLengkap.split(' ')[0];
  document.getElementById('sapa-nama').textContent = namaDepan;

  // Load chain
  chain = await initChain();

  // Ambil permohonan milik pemohon ini
  const semua   = chain.filter(b => b.data.type === BLOCK_TYPE.PERMIT_APPLICATION && b.data.pemohonId === session.id);
  const noRegs  = [...new Set(semua.map(b => b.data.noReg))];

  // Hitung status terkini setiap permohonan
  let pending = 0, proses = 0, selesai = 0, tolak = 0;
  noRegs.forEach(nr => {
    const latest = getStatusTerkini(chain, nr);
    if (latest === 'PROSES_VERIFIKASI' || latest === 'DIKEMBALIKAN') pending++;
    else if (latest === 'APPROVED') selesai++;
    else if (latest === 'REJECTED') tolak++;
    else proses++;
  });

  // Tampilkan statistik
  document.getElementById('stat-total').textContent   = noRegs.length;
  document.getElementById('stat-pending').textContent = pending;
  document.getElementById('stat-proses').textContent  = proses;
  document.getElementById('stat-selesai').textContent = selesai;

  // Tabel permohonan terakhir
  renderTabelDashboard(noRegs.slice(-5).reverse(), session);
}

function renderTabelDashboard(noRegs, session) {
  const tbody = document.getElementById('tbl-dashboard');
  if (noRegs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:28px;color:var(--gray-400)">
      Belum ada permohonan. <a href="ajukan.html" style="color:var(--blue)">Ajukan sekarang →</a>
    </td></tr>`;
    return;
  }
  tbody.innerHTML = noRegs.map(nr => {
    const blok   = chain.find(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
    const status = getStatusTerkini(chain, nr);
    const blokHD = chain.filter(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.HEAD_DECISION).slice(-1)[0];
    const isSuratInvalid = blokHD?.data?.keputusan === 'SURAT_INVALID';
    return `<tr>
      <td class="td-mono">${nr}</td>
      <td>${blok?.data?.namaUsaha || '—'}</td>
      <td>${isSuratInvalid ? '<span class="badge badge-danger">🚨 Surat Invalid</span>' : statusBadge(status)}</td>
      <td>${fmtDate(blok?.timestamp)}</td>
    </tr>`;
  }).join('');
}

// ================================================
//  AJUKAN SIUP — FORM 4 LANGKAH
// ================================================
let stepSaat = 1;

async function initAjukan() {
  const session = requireAuth('pemohon');
  if (!session) return;

  initPemohonSidebar('ajukan');
  renderTopbarUser(session);
  document.getElementById('topbar-title').textContent = 'Ajukan Izin Usaha';
  document.getElementById('breadcrumb').textContent   = 'Pemohon / Ajukan Izin';

  chain = await initChain();
  tampilStep(1);
}

function tampilStep(n) {
  stepSaat = n;
  // Update dots & panels
  for (let i = 1; i <= 4; i++) {
    const dot   = document.getElementById('wz-dot-' + i);
    const panel = document.getElementById('step-panel-' + i);
    const line  = document.getElementById('wz-line-' + i);

    dot.classList.remove('active', 'done');
    panel.classList.remove('active');
    if (line) line.classList.toggle('done', i < n);

    if (i < n)  dot.classList.add('done');
    if (i === n){ dot.classList.add('active'); panel.classList.add('active'); }
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function langkahSelanjutnya(dari) {
  // Validasi tiap langkah
  if (dari === 1) {
    const nama   = val('f-nama-pemohon');
    const nik    = val('f-nik');
    const hp     = val('f-hp');
    const email  = val('f-email');
    const alamat = val('f-alamat');
    const kec    = val('f-kecamatan');
    const kel    = val('f-kelurahan');
    if (!nama || !nik || !hp || !email || !alamat || !kec || !kel) {
      showToast('Lengkapi semua field yang wajib diisi!', 'danger'); return;
    }
    if (nik.length !== 16) { showToast('NIK harus 16 digit!', 'danger'); return; }
  }
  if (dari === 2) {
    const nib         = val('f-nib');
    const namaUsaha   = val('f-nama-usaha');
    const jenisUsaha  = val('f-jenis-usaha');
    const alamatUsaha = val('f-alamat-usaha');
    const modal       = val('f-modal');
    if (!nib || !namaUsaha || !jenisUsaha || !alamatUsaha || !modal) {
      showToast('Lengkapi data usaha!', 'danger'); return;
    }
    if (!/^\d{13}$/.test(nib)) {
      showToast('NIB harus terdiri dari 13 digit angka!', 'danger'); return;
    }
  }
  if (dari === 3) {
    // Isi ringkasan di step 4
    isiRingkasan();
  }
  tampilStep(dari + 1);
}

function langkahSebelumnya(dari) {
  tampilStep(dari - 1);
}

function isiRingkasan() {
  document.getElementById('sum-nama').textContent    = val('f-nama-pemohon');
  document.getElementById('sum-nik').textContent     = val('f-nik');
  document.getElementById('sum-hp').textContent      = val('f-hp');
  document.getElementById('sum-email').textContent   = val('f-email');
  document.getElementById('sum-kec').textContent     = val('f-kecamatan') + ', ' + val('f-kelurahan');
  document.getElementById('sum-nib').textContent     = val('f-nib');
  document.getElementById('sum-usaha').textContent   = val('f-nama-usaha');
  document.getElementById('sum-jenis').textContent   = val('f-jenis-usaha');
  document.getElementById('sum-modal').textContent   = fmtRupiah(val('f-modal'));
  document.getElementById('sum-tk').textContent      = (val('f-tk') || '0') + ' orang';
}

// Submit → mining
// Guard diam-diam: mencegah submitPermohonan() double-fire kalau tombol
// keklik 2x cepat. Tombol TETAP terlihat normal — cuma proses keduanya
// diabaikan tanpa efek apapun ke tampilan, biar gak membingungkan pemohon awam.
let _sedangSubmitPermohonan = false;

async function submitPermohonan() {
  if (_sedangSubmitPermohonan) return;
  _sedangSubmitPermohonan = true;

  try {
    await _submitPermohonanInner();
  } finally {
    _sedangSubmitPermohonan = false;
  }
}

async function _submitPermohonanInner() {
  // Validasi centang pernyataan
  if (!document.getElementById('f-setuju').checked) {
    const warn = document.getElementById('warn-setuju');
    const label = document.getElementById('label-setuju');
    if (warn) warn.style.display = 'block';
    if (label) label.style.borderColor = 'var(--danger)';
    label.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Centang pernyataan kebenaran data terlebih dahulu!', 'danger');
    return;
  }

  // Validasi dokumen — minimal 2 diupload
  if (typeof validateDokumen === 'function' && !validateDokumen()) return;

  // Cek NIB masih punya permohonan aktif atau tidak — dilakukan di sini,
  // SEBELUM mining blockchain dimulai, biar kalau ditolak, tidak ada block
  // yang sudah terlanjur ke-mining/tersimpan.
  const nibInput = val('f-nib');
  try {
    const cekNibRes = await fetch(BASE_API + '/permohonan/cek-nib?nib=' + encodeURIComponent(nibInput));
    const cekNib    = await cekNibRes.json();
    if (cekNib.ok && cekNib.aktif) {
      showToast(cekNib.msg || 'NIB ini masih memiliki permohonan yang sedang berjalan.', 'danger');
      return;
    }
  } catch (e) {
    console.error('Gagal cek status NIB:', e);
    showToast('Gagal memverifikasi status NIB. Silakan coba lagi.', 'danger');
    return;
  }

  const session = getSession();
  const noReg   = await generateNoReg();

  const data = {
    type         : BLOCK_TYPE.PERMIT_APPLICATION,
    noReg,
    status       : 'PROSES_VERIFIKASI',
    pemohonId    : session.id,
    pemohonNama  : session.namaLengkap,
    // Data Diri
    namaPemohon  : val('f-nama-pemohon'),
    nik          : val('f-nik'),
    noHp         : val('f-hp'),
    email        : val('f-email'),
    kecamatan    : val('f-kecamatan'),
    kelurahan    : val('f-kelurahan'),
    alamat       : val('f-alamat'),
    // Data Usaha
    nib          : val('f-nib'),
    namaUsaha    : val('f-nama-usaha'),
    jenisUsaha   : val('f-jenis-usaha'),
    bidangUsaha  : val('f-bidang'),
    alamatUsaha  : val('f-alamat-usaha'),
    modal        : val('f-modal'),
    jumlahTK     : val('f-tk') || '0',
    // Dokumen (simulasi)
    dokumen      : getDokumenChecked(),
    isRevisi     : false, // belum pernah dikembalikan
    loopCount    : 0      // counter revisi (maks 1)
  };

  // Upload dokumen ke server
  showMiningOverlay('Mengupload Dokumen...', 'Dokumen sedang dikirim ke server');
  
  const formData = new FormData();
  formData.append('no_reg', noReg);
  
  const checkboxes = document.querySelectorAll('.doc-check input[type=checkbox]:checked');
  let uploadCount = 0;
  checkboxes.forEach(cb => {
    // Pakai global variable _uploadedFiles yang disimpan saat preview
    const globalFile = (typeof _uploadedFiles !== 'undefined') ? _uploadedFiles[cb.value] : null;
    const fileInput  = document.getElementById('file-' + cb.value);
    const file       = globalFile || (fileInput && fileInput.files && fileInput.files[0]);
    if (file) {
      formData.append('files[]', file);
      formData.append('jenis[]', cb.value);
      uploadCount++;
    }
  });

  let dokumenData = [];
  try {
    const uploadRes = await fetch('http://blockchain.local/api/upload/dokumen', {
      method : 'POST',
      headers: { 'Accept': 'application/json' },
      body   : formData
    });
    const uploadResult = await uploadRes.json();
    if (uploadResult.ok) {
      dokumenData = uploadResult.data;
    }
  } catch(e) {
    console.error('Upload error:', e);
  }

  // Update data dengan dokumen yang sudah diupload
  data.dokumen = dokumenData.map(d => ({ jenis: d.jenis, filename: d.filename, url: d.url }));

  // Buat genesis block khusus untuk permohonan ini
  showMiningOverlay('Mining Genesis Block...', `Membuat rantai blockchain untuk ${noReg}`);
  let blok;
  try {
    const genesis = await createGenesisForPermohonan(noReg);
    chain.push(genesis);

    // Tambah block PERMIT_APPLICATION
    showMiningOverlay('Mining Blok Permohonan...', 'Permohonan SIUP Anda sedang diproses ke blockchain');

    blok = await addBlock(chain, data, (nonce, hash) => {
      updateMiningProgress(nonce, hash);
    });
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Silakan coba lagi.', 'danger');
    return;
  }

  // Simpan permohonan ke database Laravel
  try {
    await apiPost('/permohonan', {
      no_reg       : noReg,
      nib          : data.nib,
      user_id      : session.id,
      nama_pemohon : data.namaPemohon,
      nik          : data.nik,
      no_hp        : data.noHp,
      email        : data.email,
      kecamatan    : data.kecamatan,
      kelurahan    : data.kelurahan,
      alamat       : data.alamat,
      nama_usaha   : data.namaUsaha,
      jenis_usaha  : data.jenisUsaha,
      bidang_usaha : data.bidangUsaha,
      modal        : data.modal,
      jumlah_tk    : data.jumlahTK,
      alamat_usaha : data.alamatUsaha,
      dokumen      : dokumenData,
      status       : 'PROSES_VERIFIKASI'
    });
  } catch(e) {
    console.error('Error simpan permohonan:', e);
  }

  hideMiningOverlay();

  // Tampilkan modal sukses
  document.getElementById('suc-noreg').textContent  = noReg;
  document.getElementById('suc-hash').textContent   = blok.hash;
  document.getElementById('suc-blok').textContent   = `Block #${blok.index} · Nonce: ${blok.nonce.toLocaleString('id-ID')}`;
  document.getElementById('modal-sukses').classList.add('show');
}

function getDokumenChecked() {
  const checks = document.querySelectorAll('.doc-check input[type=checkbox]:checked');
  return Array.from(checks).map(c => c.value);
}

function tutupModalSukses() {
  document.getElementById('modal-sukses').classList.remove('show');
  window.location.href = 'daftar.html';
}

// ================================================
//  STATUS PERMOHONAN
// ================================================
async function initDaftar() {
  const session = requireAuth('pemohon');
  if (!session) return;

  initPemohonSidebar('daftar');
  renderTopbarUser(session);
  document.getElementById('topbar-title').textContent = 'Daftar Permohonan';
  document.getElementById('breadcrumb').textContent   = 'Pemohon / Daftar Permohonan';

  chain = await initChain();
  renderDaftarStatus(session, 'semua');
}

function renderDaftarStatus(session, filter) {
  // Ambil semua permohonan milik pemohon
  const semua  = chain.filter(b => b.data.type === BLOCK_TYPE.PERMIT_APPLICATION && b.data.pemohonId === session.id);
  const noRegs = [...new Set(semua.map(b => b.data.noReg))];

  // Hitung per filter
  const counts = { semua: noRegs.length, pending: 0, proses: 0, selesai: 0, tolak: 0 };
  noRegs.forEach(nr => {
    const s = getStatusTerkini(chain, nr);
    if (s === 'PROSES_VERIFIKASI' || s === 'DIKEMBALIKAN') counts.pending++;
    else if (s === 'APPROVED') counts.selesai++;
    else if (s === 'REJECTED') counts.tolak++;
    else counts.proses++;
  });
  // Update stat cards jika ada (opsional — elemen mungkin sudah dihapus)
  const elSemua   = document.getElementById('cnt-semua');
  const elPending = document.getElementById('cnt-pending');
  const elProses  = document.getElementById('cnt-proses');
  const elSelesai = document.getElementById('cnt-selesai');
  if (elSemua)   elSemua.textContent   = counts.semua;
  if (elPending) elPending.textContent = counts.pending;
  if (elProses)  elProses.textContent  = counts.proses;
  if (elSelesai) elSelesai.textContent = counts.selesai;

  // Filter
  const filtered = noRegs.filter(nr => {
    if (filter === 'semua') return true;
    const s = getStatusTerkini(chain, nr);
    if (filter === 'pending') return s === 'PROSES_VERIFIKASI' || s === 'DIKEMBALIKAN';
    if (filter === 'proses')  return !['PROSES_VERIFIKASI','DIKEMBALIKAN','APPROVED','REJECTED'].includes(s);
    if (filter === 'selesai') return s === 'APPROVED';
    if (filter === 'tolak')   return s === 'REJECTED';
    return true;
  });

  const container = document.getElementById('daftar-status');
  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"></div><h4>Tidak ada permohonan</h4><p>Belum ada data untuk kategori ini.</p></div>`;
    return;
  }

  container.innerHTML = filtered.reverse().map(nr => {
    const blok   = chain.find(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
    const blokRevisi = chain.find(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.PERMIT_REVISION);
    const dataAktif  = blokRevisi?.data || blok?.data;
    const status = getStatusTerkini(chain, nr);
    const blokArr= chain.filter(b => b.data.noReg === nr);
    const blokTerakhir = blokArr[blokArr.length - 1];

    return `
    <div class="perm-card">
      <div class="perm-card-head">
        <div>
          <div class="perm-noreg">${nr}</div>
          <div class="perm-jenis">SIUP · ${dataAktif?.jenisUsaha || '—'}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          ${statusBadge(status)}
          <span style="font-size:11px;color:var(--gray-400)">${fmtDate(blok?.timestamp)}</span>
        </div>
      </div>
      <div class="perm-card-body">
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-bottom:14px">
          <div><div class="sg-key">Nama Usaha</div><div class="sg-val">${dataAktif?.namaUsaha || '—'}</div></div>
          <div><div class="sg-key">Kecamatan</div><div class="sg-val">${dataAktif?.kecamatan || '—'}</div></div>
          <div><div class="sg-key">Modal</div><div class="sg-val">${fmtRupiah(dataAktif?.modal)}</div></div>
        </div>
        ${renderTimelineStatus(status)}
        
        <!-- Dokumen yang diupload pemohon -->
        ${dataAktif?.dokumen && dataAktif.dokumen.length > 0 ? `
        <div style="margin-top:14px">
          <div class="hash-label" style="margin-bottom:8px">Dokumen Dilampirkan</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${dataAktif.dokumen.map(d => {
              const nama  = typeof d === 'object' ? d.jenis : d;
              const url   = typeof d === 'object' ? d.url : null;
              const label = nama.charAt(0).toUpperCase() + nama.slice(1);
              return url
                ? `<a href="${url}" target="_blank" style="background:var(--blue-pale);border:1px solid var(--blue-bdr);color:var(--blue);
                    font-size:11.5px;font-weight:600;padding:5px 12px;border-radius:99px;text-decoration:none">${label}</a>`
                : `<span style="background:var(--success-bg);border:1px solid var(--success-bdr);color:var(--success);
                    font-size:11.5px;font-weight:600;padding:5px 12px;border-radius:99px">${label}</span>`;
            }).join('')}
          </div>
        </div>` : ''}

        <div class="hash-box">
          <div class="hash-label">Hash Blok Terakhir (SHA-256)</div>
          <div class="hash-value">${blokTerakhir?.hash || '—'}</div>
        </div>
        ${status === 'DIKEMBALIKAN' ? `<div style="margin-top:10px"><a href="revisi.html?noreg=${nr}" class="btn btn-warning btn-sm"> Perbaiki Berkas</a></div>` : ''}
        ${(status === 'APPROVED' || status === 'REJECTED') ? (() => {
          const blokKetua = chain.find(b => b.data.noReg === nr && b.data.type === BLOCK_TYPE.HEAD_DECISION);
          return blokKetua?.data?.suratUrl ? `
            <div style="margin-top:12px">
              <a href="${blokKetua.data.suratUrl}" target="_blank" download
                style="display:inline-flex;align-items:center;gap:6px;padding:8px 16px;
                background:var(--gold-pale);border:1px solid var(--gold);color:var(--gold-dark);
                border-radius:var(--r-sm);font-size:12.5px;font-weight:600;text-decoration:none">
                Download Surat
              </a>
            </div>` : '';
        })() : ''}
      </div>
    </div>`;
  }).join('');
}

function renderTimelineStatus(status) {
  const STEPS = [
    { label: 'Permohonan Dikirim',    statuses: ['PROSES_VERIFIKASI','DIKEMBALIKAN','PROSES_SURVEI','PROSES_KOORDINASI','PROSES_ADMINISTRASI','PROSES_KEPUTUSAN','PENDING_KEPUTUSAN','APPROVED','REJECTED'] },
    { label: 'Verifikasi Berkas',     statuses: ['PROSES_SURVEI','PROSES_KOORDINASI','PROSES_ADMINISTRASI','PROSES_KEPUTUSAN','PENDING_KEPUTUSAN','APPROVED','REJECTED'] },
    { label: 'Survei Lapangan',       statuses: ['PROSES_KOORDINASI','PROSES_ADMINISTRASI','PROSES_KEPUTUSAN','PENDING_KEPUTUSAN','APPROVED','REJECTED'] },
    { label: 'Persetujuan Berjenjang',statuses: ['PROSES_KEPUTUSAN','PENDING_KEPUTUSAN','APPROVED','REJECTED'] },
    { label: 'Keputusan Kepala Dinas',statuses: ['APPROVED','REJECTED'] }
  ];

  if (status === 'REJECTED') {
    return '<div class="info-box danger" style="margin-top:12px;margin-bottom:0"><span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></span><span>Permohonan ini telah <strong>ditolak</strong>. Anda tidak dapat mengajukan revisi.</span></div>';
  }
  if (status === 'DIKEMBALIKAN') {
    return '<div class="info-box warning" style="margin-top:12px;margin-bottom:0"><span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.49"/></svg></span><span>Berkas <strong>dikembalikan</strong> oleh Verifikator. Segera perbaiki dan kirim ulang.</span></div>';
  }

  return `<div class="timeline" style="margin-top:14px">
    ${STEPS.map((s, i) => {
      const done    = s.statuses.includes(status);
      const current = !done && STEPS[i-1]?.statuses.includes(status);
      return `<div class="tl-item ${done?'done':''} ${current?'current':''}">
        <div class="tl-dot">${done ? '✓' : (i+1)}</div>
        <div class="tl-content"><div class="tl-title">${s.label}</div></div>
      </div>`;
    }).join('')}
  </div>`;
}

function filterStatus(el, filter) {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  const session = getSession();
  renderDaftarStatus(session, filter);
}

// ================================================
//  DAFTAR PERMOHONAN - render tabel
// ================================================

// ================================================
//  DETAIL PERMOHONAN
// ================================================
async function initDetail() {
  const session = requireAuth('pemohon');
  if (!session) return;

  initPemohonSidebar('daftar');
  renderTopbarUser(session);
  document.getElementById('topbar-title').textContent = 'Detail Permohonan';
  document.getElementById('breadcrumb').textContent   = 'Pemohon / Daftar / Detail';

  chain = await initChain();

  const params = new URLSearchParams(window.location.search);
  const noReg  = params.get('noreg');
  if (!noReg) { window.location.href = 'daftar.html'; return; }

  const blokAwal   = chain.find(b => b.data.noReg===noReg && b.data.type===BLOCK_TYPE.PERMIT_APPLICATION);
  const blokRevisi = chain.find(b => b.data.noReg===noReg && b.data.type===BLOCK_TYPE.PERMIT_REVISION);
  const dataAktif  = blokRevisi?.data || blokAwal?.data;
  const status     = getStatusTerkini(chain, noReg);
  const bloksAll   = chain.filter(b => b.data.noReg===noReg && b.data.type!=='GENESIS');

  // Render ke detail-container
  const container = document.getElementById('detail-container');
  if (!container) return;

  // Hero
  document.getElementById('detail-noreg')?.setAttribute && null;
  setEl('detail-noreg',  noReg);
  setEl('detail-usaha',  dataAktif?.namaUsaha||'—');
  setEl('detail-pemohon',dataAktif?.namaPemohon||session.namaLengkap||'—');
  setEl('detail-jenis',  dataAktif?.jenisUsaha||'—');
  setEl('detail-status-wrap', statusBadge(status));

  // Aktor keputusan
  const blokVerifs = bloksAll.filter(b=>b.data.type===BLOCK_TYPE.VERIFICATION_DECISION).sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
  const blokSurvei = bloksAll.find(b=>b.data.type===BLOCK_TYPE.FIELD_SURVEY);
  const blokKoord  = bloksAll.find(b=>b.data.type===BLOCK_TYPE.COORDINATOR_DECISION);
  const blokSekre  = bloksAll.find(b=>b.data.type===BLOCK_TYPE.SECRETARY_DECISION);
  const blokKadis  = bloksAll.find(b=>b.data.type===BLOCK_TYPE.HEAD_DECISION);

  // Render riwayat
  let html = '';

  // Data usaha
  html += '<div class="ds-card">'
    + '<div class="ds-card-head"><div class="ds-card-head-icon" style="background:#eff6ff"><svg viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg></div>'
    + '<div class="ds-card-head-title">Data Usaha</div></div>'
    + '<div class="ds-card-body"><div class="ds-grid">'
    + '<div><div class="ds-item-key">NIB</div><div class="ds-item-val" style="font-family:JetBrains Mono,monospace">' + (dataAktif?.nib||'—') + '</div></div>'
    + '<div><div class="ds-item-key">Nama Usaha</div><div class="ds-item-val">' + (dataAktif?.namaUsaha||'—') + '</div></div>'
    + '<div><div class="ds-item-key">Jenis Usaha</div><div class="ds-item-val">' + (dataAktif?.jenisUsaha||'—') + '</div></div>'
    + '<div><div class="ds-item-key">Bidang Usaha</div><div class="ds-item-val">' + (dataAktif?.bidangUsaha||'—') + '</div></div>'
    + '<div><div class="ds-item-key">Modal Usaha</div><div class="ds-item-val">' + fmtRupiah(dataAktif?.modal) + '</div></div>'
    + '<div><div class="ds-item-key">Tenaga Kerja</div><div class="ds-item-val">' + (dataAktif?.jumlahTK||0) + ' orang</div></div>'
    + '<div><div class="ds-item-key">Kecamatan</div><div class="ds-item-val">' + (dataAktif?.kecamatan||'—') + '</div></div>'
    + '</div></div></div>';

  // Riwayat verifikasi
  if (blokVerifs.length > 0) {
    html += '<div class="ds-card"><div class="ds-card-head"><div class="ds-card-head-icon" style="background:#f0fdfe"><svg viewBox="0 0 24 24" fill="none" stroke="#0e7490" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></div>'
      + '<div class="ds-card-head-title">Verifikasi Berkas</div></div><div class="ds-card-body">';
    blokVerifs.forEach(function(blok, idx) {
      var kep=blok.data.keputusan, color=kep==='LOLOS'?'#16a34a':kep==='DIKEMBALIKAN'?'#d97706':'#dc2626';
      var bg=kep==='LOLOS'?'var(--success-bg)':kep==='DIKEMBALIKAN'?'#fffbeb':'var(--danger-bg)';
      var bdr=kep==='LOLOS'?'var(--success-bdr)':kep==='DIKEMBALIKAN'?'#fde68a':'var(--danger-bdr)';
      var label=kep==='LOLOS'?'Lolos Verifikasi':kep==='DIKEMBALIKAN'?'Dikembalikan — Perlu Revisi':'Ditolak';
      html += '<div style="display:flex;align-items:flex-start;gap:10px;padding:10px 14px;border-radius:10px;background:'+bg+';border:1px solid '+bdr+';'+(idx>0?'margin-top:8px':'')+'">'
        + '<div style="width:26px;height:26px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;border:1.5px solid '+color+'40">'
        + '<svg viewBox="0 0 24 24" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px">'
        + (kep==='LOLOS'?'<polyline points="20 6 9 17 4 12"/>':kep==='DIKEMBALIKAN'?'<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.49"/>':'<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>')
        + '</svg></div>'
        + '<div><div style="font-size:12.5px;font-weight:700;color:'+color+'">'+label+'</div>'
        + '<div style="font-size:11px;color:var(--gray-500);margin-top:2px">'+formatDateTime(blok.timestamp)+'</div>'
        + (blok.data.catatan&&blok.data.catatan!=='—'?'<div style="font-size:11.5px;color:var(--gray-600);margin-top:6px;background:rgba(255,255,255,.6);padding:6px 10px;border-radius:6px">'+blok.data.catatan+'</div>':'')
        + '</div></div>';
    });
    html += '</div></div>';
  }

  // Survei
  if (blokSurvei) {
    html += '<div class="ds-card"><div class="ds-card-head"><div class="ds-card-head-icon" style="background:#f0fdf4"><svg viewBox="0 0 24 24" fill="none" stroke="#047857" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div>'
      + '<div class="ds-card-head-title">Survei Lapangan</div></div>'
      + '<div class="ds-card-body"><div class="hasil-box info" style="margin-bottom:0">'
      + '<div class="hasil-box-icon"><svg viewBox="0 0 24 24" fill="none" stroke="var(--info)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div>'
      + '<div><div class="hasil-box-title">Survei Selesai</div>'
      + '<div class="hasil-box-meta">' + formatDateTime(blokSurvei.timestamp) + '</div>'
      + (blokSurvei.data.catatanLapangan?'<div style="font-size:11.5px;color:var(--gray-600);margin-top:6px">'+blokSurvei.data.catatanLapangan+'</div>':'')
      + '</div></div></div></div>';
  }

  // Keputusan koordinator
  if (blokKoord) {
    var kep=blokKoord.data.keputusan, ok=kep==='SETUJU';
    html += '<div class="ds-card"><div class="ds-card-head"><div class="ds-card-head-icon" style="background:#f5f3ff"><svg viewBox="0 0 24 24" fill="none" stroke="#6d28d9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>'
      + '<div class="ds-card-head-title">Keputusan Koordinator</div></div>'
      + '<div class="ds-card-body"><div class="hasil-box '+(ok?'success':'danger')+'" style="margin-bottom:0">'
      + '<div class="hasil-box-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(ok?'<polyline points="20 6 9 17 4 12"/>':'<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>')+'</svg></div>'
      + '<div><div class="hasil-box-title">'+(ok?'Disetujui':'Ditolak')+'</div>'
      + '<div class="hasil-box-meta">' + formatDateTime(blokKoord.timestamp) + '</div>'
      + (blokKoord.data.catatan&&blokKoord.data.catatan!=='—'?'<div style="font-size:11.5px;color:var(--gray-600);margin-top:6px">'+blokKoord.data.catatan+'</div>':'')
      + '</div></div></div></div>';
  }

  // Keputusan sekretaris
  if (blokSekre) {
    var kep=blokSekre.data.keputusan, ok=kep==='SETUJU';
    html += '<div class="ds-card"><div class="ds-card-head"><div class="ds-card-head-icon" style="background:#fdf2f8"><svg viewBox="0 0 24 24" fill="none" stroke="#be185d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></div>'
      + '<div class="ds-card-head-title">Keputusan Sekretaris</div></div>'
      + '<div class="ds-card-body"><div class="hasil-box '+(ok?'success':'danger')+'" style="margin-bottom:0">'
      + '<div class="hasil-box-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(ok?'<polyline points="20 6 9 17 4 12"/>':'<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>')+'</svg></div>'
      + '<div><div class="hasil-box-title">'+(ok?'Diteruskan ke Kepala Dinas':'Ditolak')+'</div>'
      + '<div class="hasil-box-meta">' + formatDateTime(blokSekre.timestamp) + '</div>'
      + (blokSekre.data.catatan&&blokSekre.data.catatan!=='—'?'<div style="font-size:11.5px;color:var(--gray-600);margin-top:6px">'+blokSekre.data.catatan+'</div>':'')
      + '</div></div></div></div>';
  }

  // Keputusan kepala dinas
  if (blokKadis) {
    var kep=blokKadis.data.keputusan, ok=kep==='APPROVED';
    html += '<div class="ds-card"><div class="ds-card-head"><div class="ds-card-head-icon" style="background:#fefce8"><svg viewBox="0 0 24 24" fill="none" stroke="#b8860b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>'
      + '<div class="ds-card-head-title">Keputusan Kepala Dinas</div></div>'
      + '<div class="ds-card-body"><div class="hasil-box '+(ok?'success':'danger')+'" style="margin-bottom:0">'
      + '<div class="hasil-box-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(ok?'<polyline points="20 6 9 17 4 12"/>':'<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>')+'</svg></div>'
      + '<div><div class="hasil-box-title">'+(ok?'SIUP Diterbitkan':'Ditolak')+'</div>'
      + '<div class="hasil-box-meta">' + formatDateTime(blokKadis.timestamp) + '</div>'
      + (blokKadis.data.catatan&&blokKadis.data.catatan!=='—'?'<div style="font-size:11.5px;color:var(--gray-600);margin-top:6px">'+blokKadis.data.catatan+'</div>':'')
      + (blokKadis.data.suratUrl?'<div style="margin-top:8px"><a href="'+blokKadis.data.suratUrl+'" target="_blank" download class="btn btn-sm btn-outline" style="border-color:#b8860b;color:#b8860b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download Surat</a></div>':'')
      + '</div></div></div></div>';
  }

  // Tombol revisi jika dikembalikan
  if (status === 'DIKEMBALIKAN') {
    html += '<div style="margin-top:8px"><a href="revisi.html?noreg='+noReg+'" class="btn btn-primary" style="background:#dc2626;border-color:#dc2626">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>'
      + ' Perbaiki Berkas</a></div>';
  }

  container.innerHTML = html;
}


// ================================================
//  REVISI BERKAS
// ================================================
async function initRevisi() {
  const session = requireAuth('pemohon');
  if (!session) return;

  initPemohonSidebar('revisi');
  renderTopbarUser(session);
  document.getElementById('topbar-title').textContent = 'Revisi Berkas';
  document.getElementById('breadcrumb').textContent   = 'Pemohon / Revisi Berkas';

  chain = await initChain();

  // Ambil noReg dari URL ?noreg=...
  const params = new URLSearchParams(window.location.search);
  const noReg  = params.get('noreg');

  if (noReg) {
    loadRevisiByNoReg(noReg, session);
  } else {
    // Tampilkan daftar permohonan yang dikembalikan
    tampilDaftarDikembalikan(session);
  }
}

function tampilDaftarDikembalikan(session) {
  const dikembalikan = chain.filter(b =>
    b.data.type === BLOCK_TYPE.PERMIT_APPLICATION &&
    b.data.pemohonId === session.id
  ).map(b => b.data.noReg)
    .filter((nr, i, arr) => arr.indexOf(nr) === i)
    .filter(nr => getStatusTerkini(chain, nr) === 'DIKEMBALIKAN');

  const container = document.getElementById('revisi-container');
  if (dikembalikan.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">✅</div><h4>Tidak ada berkas yang perlu direvisi</h4><p>Semua permohonan Anda sedang berjalan normal.</p></div>`;
    return;
  }
  container.innerHTML = dikembalikan.map(nr => {
    const blok = chain.find(b => b.data.noReg === nr);
    // Cari catatan verifikator
    const catatan = getCatatanVerifikator(chain, nr);
    return `
    <div class="returned-notice">
      <h4>Berkas Dikembalikan</h4>
      <p><strong>No. Reg:</strong> ${nr}</p>
      <p><strong>Catatan Verifikator:</strong><br>${catatan || 'Tidak ada catatan'}</p>
      <div class="rn-meta">Nama Usaha: ${blok?.data?.namaUsaha || '—'}</div>
    </div>
    <div style="margin-bottom:24px">
      <a href="revisi.html?noreg=${nr}" class="btn btn-warning"> Perbaiki Sekarang</a>
    </div>`;
  }).join('');
}

function loadRevisiByNoReg(noReg, session) {
  // Ambil data terbaru: prioritaskan blok revisi terakhir, fallback ke blok awal
  const blokAwal   = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
  const blokRevisi = chain.filter(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_REVISION).pop();
  const d          = blokRevisi?.data || blokAwal?.data;
  if (!d) return;

  const catatan = getCatatanVerifikator(chain, noReg);

  const container = document.getElementById('revisi-container');
  container.innerHTML = `
    <div class="returned-notice">
      <h4>Berkas Dikembalikan Verifikator</h4>
      <p>${catatan || 'Silakan perbaiki dan lengkapi berkas Anda.'}</p>
    </div>

    <div class="card">
      <div class="card-header"><h3> Perbaikan Berkas — ${noReg}</h3></div>
      <div class="card-body">

        <div class="info-box info">
          <span class="ib-icon">ℹ️</span>
          <span>Data yang sudah benar tidak perlu diubah. Perbaiki hanya bagian yang diminta verifikator.</span>
        </div>

        <div class="reg-section" style="margin:18px 0 10px;font-size:12px;font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:.08em">📋 Data Diri Pemohon</div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nama Pemohon <span class="req">*</span></label>
            <input class="form-control" id="rv-nama" type="text" value="${d.namaPemohon || ''}"/>
          </div>
          <div class="form-group">
            <label class="form-label">NIK</label>
            <input class="form-control" type="text" value="${d.nik || ''}" disabled style="background:var(--gray-100);color:var(--gray-500);font-family:'JetBrains Mono',monospace"/>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">No. HP <span class="req">*</span></label>
            <input class="form-control" id="rv-hp" type="tel" value="${d.noHp || ''}"/>
          </div>
          <div class="form-group">
            <label class="form-label">Email <span class="req">*</span></label>
            <input class="form-control" id="rv-email" type="email" value="${d.email || ''}"/>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Kecamatan</label>
            <input class="form-control" id="rv-kecamatan" type="text" value="${d.kecamatan || ''}"/>
          </div>
          <div class="form-group">
            <label class="form-label">Kelurahan</label>
            <input class="form-control" id="rv-kelurahan" type="text" value="${d.kelurahan || ''}"/>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Alamat Lengkap</label>
          <textarea class="form-control" id="rv-alamat" rows="2">${d.alamat || ''}</textarea>
        </div>

        <div class="reg-section" style="margin:18px 0 10px;font-size:12px;font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:.08em">🏢 Data Usaha</div>

        <div class="form-group">
          <label class="form-label">NIB</label>
          <input class="form-control" type="text" value="${d.nib || ''}" disabled style="background:var(--gray-100);color:var(--gray-500);font-family:'JetBrains Mono',monospace;max-width:280px"/>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nama Usaha <span class="req">*</span></label>
            <input class="form-control" id="rv-usaha" type="text" value="${d.namaUsaha || ''}"/>
          </div>
          <div class="form-group">
            <label class="form-label">Jenis Usaha <span class="req">*</span></label>
            <input class="form-control" id="rv-jenis-usaha" type="text" value="${d.jenisUsaha || ''}"/>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Bidang Usaha</label>
            <input class="form-control" id="rv-bidang" type="text" value="${d.bidangUsaha || ''}"/>
          </div>
          <div class="form-group">
            <label class="form-label">Modal Usaha (Rp)</label>
            <input class="form-control" id="rv-modal" type="number" value="${d.modal || ''}"/>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Jumlah Tenaga Kerja</label>
            <input class="form-control" id="rv-tk" type="number" value="${d.jumlahTK || '0'}"/>
          </div>
          <div class="form-group">
            <label class="form-label">Alamat Usaha <span class="req">*</span></label>
            <input class="form-control" id="rv-alamat-usaha" type="text" value="${d.alamatUsaha || ''}"/>
          </div>
        </div>

        <div class="form-group" style="margin-top:8px">
          <label class="form-label">Catatan Perbaikan</label>
          <textarea class="form-control" id="rv-catatan" rows="2" placeholder="Jelaskan apa yang Anda perbaiki..."></textarea>
        </div>

        <p style="font-size:12px;color:var(--gray-400);margin:14px 0">
          Ini adalah kesempatan revisi <strong>terakhir</strong>.
          Jika verifikator masih menolak, permohonan akan diteruskan ke Kepala Dinas.
        </p>

        <div style="display:flex;gap:10px">
          <a href="daftar.html" class="btn btn-outline">← Kembali</a>
          <button class="btn btn-warning" onclick="submitRevisi('${noReg}')">
             Kirim Revisi
          </button>
        </div>
      </div>
    </div>`;
}

async function submitRevisi(noReg) {
  // Cek blockchain valid dulu
  if (!await assertBlockchainValid(noReg)) return;

  const session = getSession();

  // 1. Upload dokumen jika ada
  let dokumenData = [];
  const uploadedFiles = typeof _uploadedFilesRevisi !== 'undefined' ? _uploadedFilesRevisi : {};
  const fileKeys = Object.keys(uploadedFiles);

  if (fileKeys.length > 0) {
    showMiningOverlay('Mengupload Dokumen Revisi...', 'Dokumen sedang dikirim ke server');
    const formData = new FormData();
    formData.append('no_reg', noReg);
    fileKeys.forEach(jenis => {
      formData.append('files[]', uploadedFiles[jenis]);
      formData.append('jenis[]', jenis);
    });
    try {
      const uploadRes = await fetch('http://blockchain.local/api/upload/dokumen', {
        method : 'POST',
        headers: { 'Accept': 'application/json' },
        body   : formData
      });
      const uploadResult = await uploadRes.json();
      if (uploadResult.ok) {
        dokumenData = uploadResult.data.map(d => ({ jenis: d.jenis, filename: d.filename, url: d.url }));
      }
    } catch(e) {
      console.error('Upload revisi error:', e);
    }
  }

  // 2. Ambil dokumen lama dari blok awal jika tidak diupload ulang
  const blokAwal = getBlokPertama(chain, noReg);
  const dokumenLama = blokAwal?.data?.dokumen || [];
  // Merge: dokumen baru override dokumen lama berdasarkan jenis
  const jenisBaru = dokumenData.map(d => d.jenis);
  const dokumenMerge = [
    ...dokumenLama.filter(d => !jenisBaru.includes(typeof d === 'object' ? d.jenis : d)),
    ...dokumenData
  ];

  // 3. Mining blok revisi
  // Data diri diambil dari blok lama (disabled di form, tidak bisa diubah)
  const blokLama = getBlokPertama(chain, noReg);
  const dataLama = blokLama?.data || {};
  const data = {
    type         : BLOCK_TYPE.PERMIT_REVISION,
    noReg,
    status       : 'PROSES_VERIFIKASI',
    pemohonId    : session.id,
    pemohonNama  : session.namaLengkap,
    // Data diri — diambil dari blok lama (tidak bisa diubah via form revisi)
    namaPemohon  : dataLama.namaPemohon || '',
    nik          : dataLama.nik || '',
    noHp         : dataLama.noHp || '',
    email        : dataLama.email || '',
    kecamatan    : dataLama.kecamatan || '',
    kelurahan    : dataLama.kelurahan || '',
    alamat       : dataLama.alamat || '',
    // NIB — identitas usaha tetap, tidak bisa diubah lewat revisi
    nib          : dataLama.nib || '',
    // Data usaha — bisa diedit
    namaUsaha    : val('rv-usaha'),
    jenisUsaha   : val('rv-jenis-usaha'),
    bidangUsaha  : val('rv-bidang'),
    modal        : val('rv-modal'),
    jumlahTK     : val('rv-tk') || '0',
    alamatUsaha  : val('rv-alamat-usaha'),
    catatanRevisi: val('rv-catatan'),
    dokumen      : dokumenMerge,
    isRevisi     : true
  };

  showMiningOverlay('Mining Blok Revisi...', 'Data revisi Anda sedang diproses ke blockchain');
  try {
    await addBlock(chain, data, (nonce, hash) => updateMiningProgress(nonce, hash));
  } catch (err) {
    hideMiningOverlay();
    showToast(err.message || 'Gagal menyimpan ke blockchain. Permohonan ini mungkin tidak dapat diproses.', 'danger');
    return;
  }

  // Update status di database backend via endpoint yang sudah ada
  try {
    await fetch('http://blockchain.local/api/permohonan/' + noReg + '/status', {
      method : 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body   : JSON.stringify({ status: 'PROSES_VERIFIKASI', catatan: data.catatanRevisi })
    });
  } catch(e) {
    console.error('Error update revisi ke backend:', e);
  }

  hideMiningOverlay();

  showToast('Revisi berhasil dikirim! Menunggu verifikasi ulang.', 'success');
  setTimeout(() => window.location.href = 'daftar.html', 1500);
}

// ================================================
//  HELPER FUNCTIONS
// ================================================

// Ambil nilai input
function val(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

// Ambil status terkini dari semua blok dengan noReg ini (skip genesis)
function getStatusTerkini(chain, noReg) {
  // Skip blok yang tidak punya status (misal: BLOCKCHAIN_INVALID tidak punya field status)
  const bloks = chain.filter(b => b.data.noReg === noReg && b.data.type !== BLOCK_TYPE.GENESIS && b.data.status != null);
  if (bloks.length === 0) return null;
  return bloks[bloks.length - 1].data.status;
}

// Ambil catatan dari verifikator
function getCatatanVerifikator(chain, noReg) {
  const bloks = chain.filter(b =>
    b.data.noReg === noReg &&
    b.data.type === BLOCK_TYPE.VERIFICATION_DECISION
  );
  if (bloks.length === 0) return null;
  return bloks[bloks.length - 1].data.catatan;
}

// ================================================
//  PROFIL PEMOHON
// ================================================
async function initProfil() {
  const session = requireAuth('pemohon');
  if (!session) return;
  initPemohonSidebar('profil');
  renderTopbarUser(session);
  chain = await initChain();
  const stats = hitungStats ? hitungStats(chain) : {};
  const initials = session.namaLengkap.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const fotoData = session.avatar || localStorage.getItem('foto_' + session.id) || session.foto || null;
  document.getElementById('profil-container').innerHTML = `
    <div class="profil-layout">
      <div class="profil-left">
        <div class="profil-id-card">
          <div class="profil-avatar-wrap foto-wrap" onclick="document.getElementById('foto-input').click()">
            <div class="profil-avatar-xl ${fotoData?'has-foto':''}" id="avatar-display">
              ${fotoData?`<img src="${fotoData}" alt="foto"/>`  :initials}
            </div>
            <div class="profil-online-dot"></div>
            <div class="foto-overlay">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              <span>Ganti Foto</span>
            </div>
            <input type="file" id="foto-input" accept="image/jpeg,image/png,image/webp" onchange="gantiFoto(this)"/>
          </div>
          <div class="profil-id-name">${session.namaLengkap}</div>
          <div class="profil-id-nip">NIK: ${session.nik || '—'}</div>
          <div class="profil-id-badge">Pemohon</div>
        </div>
        <div class="form-card" style="margin-top:14px">
          <div class="form-card-head">
            <div class="form-card-head-icon" style="background:#fefce8"><svg viewBox="0 0 24 24" fill="none" stroke="#b8860b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>
            <div class="form-card-head-title">Keamanan & Password</div>
          </div>
          <div class="form-card-body">
            <div class="form-group" style="margin-bottom:12px"><label class="form-label">Password Baru</label><input class="form-control" id="pf-pass" type="password" placeholder="Min. 6 karakter"/></div>
            <div class="form-group" style="margin-bottom:0"><label class="form-label">Konfirmasi Password</label><input class="form-control" id="pf-pass2" type="password" placeholder="Ulangi password baru"/></div>
          </div>
        </div>
      </div>
      <div>
        <div class="form-card">
          <div class="form-card-head">
            <div class="form-card-head-icon" style="background:#f0f9ff"><svg viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
            <div class="form-card-head-title">Informasi Akun</div>
          </div>
          <div class="form-card-body">
            <div class="form-row">
              <div class="form-group" style="margin-bottom:0"><label class="form-label">Nama Lengkap <span class="req">*</span></label><input class="form-control" id="pf-nama" type="text" value="${session.namaLengkap}"/></div>
              <div class="form-group" style="margin-bottom:0"><label class="form-label">Username</label><input class="form-control" type="text" value="${session.username}" disabled style="background:var(--gray-100);color:var(--gray-500)"/></div>
            </div>
          </div>
        </div>
        <div class="form-card">
          <div class="form-card-head">
            <div class="form-card-head-icon" style="background:#f0fdf4"><svg viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
            <div class="form-card-head-title">Data Pribadi</div>
          </div>
          <div class="form-card-body">
            <div class="form-row">
              <div class="form-group" style="margin-bottom:0"><label class="form-label">NIK</label><input class="form-control" type="text" value="${session.nik || '—'}" disabled style="background:var(--gray-100);color:var(--gray-500);font-family:'JetBrains Mono',monospace"/></div>
              <div class="form-group" style="margin-bottom:0"><label class="form-label">No. HP</label><input class="form-control" id="pf-nohp" type="tel" value="${session.noHp || ''}"/></div>
            </div>
            <div class="form-row" style="margin-top:12px">
              <div class="form-group" style="margin-bottom:0"><label class="form-label">Kecamatan</label><input class="form-control" id="pf-kecamatan" type="text" value="${session.kecamatan || ''}"/></div>
              <div class="form-group" style="margin-bottom:0"><label class="form-label">Kelurahan</label><input class="form-control" id="pf-kelurahan" type="text" value="${session.kelurahan || ''}"/></div>
            </div>
            <div class="form-group" style="margin-top:12px;margin-bottom:0"><label class="form-label">Alamat Lengkap</label><textarea class="form-control" id="pf-alamat" rows="3">${session.alamat || ''}</textarea></div>
          </div>
        </div>
        <div id="profil-error" class="info-box danger" style="display:none;margin-bottom:14px">
          <span class="ib-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></span>
          <span id="profil-error-msg"></span>
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end">
          <button class="btn btn-primary" onclick="simpanProfil()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            Simpan Perubahan
          </button>
        </div>
      </div>
    </div>
  `;
}

async function simpanProfil() {
  const session  = getSession();
  const nama     = document.getElementById('pf-nama')?.value.trim();
  const pass     = document.getElementById('pf-pass')?.value;
  const pass2    = document.getElementById('pf-pass2')?.value;
  const errEl    = document.getElementById('profil-error');
  const errMsg   = document.getElementById('profil-error-msg');
  errEl.style.display = 'none';
  if (!nama) { errEl.style.display='flex'; errMsg.textContent='Nama tidak boleh kosong.'; return; }
  if (pass && pass.length < 6) { errEl.style.display='flex'; errMsg.textContent='Password minimal 6 karakter.'; return; }
  if (pass && pass !== pass2) { errEl.style.display='flex'; errMsg.textContent='Konfirmasi password tidak cocok.'; return; }
  const payload = { id:session.id, namaLengkap:nama };
  if (pass) payload.password = pass;
  // Field khusus pemohon
  const noHp      = document.getElementById('pf-nohp')?.value.trim();
  const kecamatan = document.getElementById('pf-kecamatan')?.value.trim();
  const kelurahan = document.getElementById('pf-kelurahan')?.value.trim();
  const alamat    = document.getElementById('pf-alamat')?.value.trim();
  if (noHp)      payload.noHp      = noHp;
  if (kecamatan) payload.kecamatan = kecamatan;
  if (kelurahan) payload.kelurahan = kelurahan;
  if (alamat)    payload.alamat    = alamat;
  const result = await updateProfil(payload);
  if (!result.ok) { errEl.style.display='flex'; errMsg.textContent = result.msg||'Gagal menyimpan.'; return; }
  renderTopbarUser(getSession());
  showToast('Profil berhasil disimpan!','success');
  setTimeout(()=>initProfil(),800);
}

function gantiFoto(input) {
  const session = getSession();
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  if (file.size > 2 * 1024 * 1024) { showToast('Ukuran foto maksimal 2MB!', 'danger'); return; }

  const formData = new FormData();
  formData.append('foto', file);
  formData.append('user_id', session.id);

  fetch(BASE_API + '/profil/foto', { method: 'POST', body: formData })
    .then(r => r.json())
    .then(data => {
      if (data.ok) {
        const url = data.url;
        session.avatar = url;
        saveSession(session);
        const avatarEl = document.getElementById('avatar-display');
        if (avatarEl) {
          avatarEl.className = 'profil-avatar-xl has-foto';
          avatarEl.innerHTML = `<img src="${url}" alt="foto"/>`;
        }
        const tbAvatar = document.querySelector('.tb-avatar');
        if (tbAvatar) {
          tbAvatar.style.cssText = 'background:transparent;padding:0;overflow:hidden;';
          tbAvatar.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" alt="foto"/>`;
        }
        showToast('Foto profil berhasil diperbarui!', 'success');
      } else {
        showToast(data.msg || 'Gagal upload foto!', 'danger');
      }
    })
    .catch(() => showToast('Gagal upload foto!', 'danger'));
}
