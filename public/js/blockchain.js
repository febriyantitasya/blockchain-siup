// ================================================
//  BLOCKCHAIN.JS — Manajemen Blockchain
//  Sistem Perizinan SIUP — DPMPTSP Kota Medan
//  Menggunakan API Laravel Backend
// ================================================

const BASE_API = 'https://blockchain-siup.my.id/api';

const BLOCK_TYPE = {
  GENESIS               : 'GENESIS',
  PERMIT_APPLICATION    : 'PERMIT_APPLICATION',
  PERMIT_REVISION       : 'PERMIT_REVISION',
  VERIFICATION_DECISION : 'VERIFICATION_DECISION',
  FIELD_SURVEY          : 'FIELD_SURVEY',
  COORDINATOR_DECISION  : 'COORDINATOR_DECISION',
  SECRETARY_DECISION    : 'SECRETARY_DECISION',
  HEAD_DECISION         : 'HEAD_DECISION',
  SIUP_ISSUED           : 'SIUP_ISSUED',
  FINAL_REJECTION       : 'FINAL_REJECTION',
  BLOCKCHAIN_INVALID    : 'BLOCKCHAIN_INVALID'
};

// ================================================
//  SHA-256 — Pure JS (kompatibel HTTP & HTTPS)
// ================================================
async function sha256(message) {
  if (window.crypto && window.crypto.subtle) {
    try {
      const buf  = new TextEncoder().encode(message);
      const hash = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, '0')).join('');
    } catch(e) {}
  }
  return sha256PureJS(message);
}

function sha256PureJS(msg) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const isComposite = {};
  for (let candidate = 2; words.length < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      words.push(mathPow(candidate, 0.5) * maxWord | 0);
    }
  }
  const k = words.slice(0, 64);
  let h0=0x6a09e667, h1=0xbb67ae85, h2=0x3c6ef372, h3=0xa54ff53a;
  let h4=0x510e527f, h5=0x9b05688c, h6=0x1f83d9ab, h7=0x5be0cd19;
  const ascii = unescape(encodeURIComponent(msg));
  const length = ascii.length;
  const wordArray = [];
  for (let i = 0; i < length; i++) {
    wordArray[i >> 2] |= ascii.charCodeAt(i) << (24 - (i % 4) * 8);
  }
  wordArray[length >> 2] |= 0x80 << (24 - (length % 4) * 8);
  wordArray[((length + 64 >> 6) << 4) + 15] = length * 8;
  for (let i = 0; i < wordArray.length; i += 16) {
    let a=h0, b=h1, c=h2, d=h3, e=h4, f=h5, g=h6, h=h7;
    const w = [];
    for (let j = 0; j < 64; j++) {
      if (j < 16) {
        w[j] = wordArray[i + j] | 0;
      } else {
        const s0 = rightRotate(w[j-15], 7) ^ rightRotate(w[j-15], 18) ^ (w[j-15] >>> 3);
        const s1 = rightRotate(w[j-2], 17) ^ rightRotate(w[j-2],  19) ^ (w[j-2]  >>> 10);
        w[j] = (w[j-16] + s0 + w[j-7] + s1) | 0;
      }
      const S1    = rightRotate(e,6) ^ rightRotate(e,11) ^ rightRotate(e,25);
      const ch    = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + k[j] + w[j]) | 0;
      const S0    = rightRotate(a,2) ^ rightRotate(a,13) ^ rightRotate(a,22);
      const maj   = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h=g; g=f; f=e; e=(d+temp1)|0;
      d=c; c=b; b=a; a=(temp1+temp2)|0;
    }
    h0=(h0+a)|0; h1=(h1+b)|0; h2=(h2+c)|0; h3=(h3+d)|0;
    h4=(h4+e)|0; h5=(h5+f)|0; h6=(h6+g)|0; h7=(h7+h)|0;
  }
  [h0,h1,h2,h3,h4,h5,h6,h7].forEach(val => {
    for (let j = 3; j >= 0; j--) {
      result += ((val >> (j*8)) & 0xff).toString(16).padStart(2,'0');
    }
  });
  return result;
}

// ================================================
//  PROOF OF WORK
// ================================================
async function mineBlock(data, prevHash, difficulty = '00') {
  let nonce = 0;
  let hash  = '';
  do {
    nonce++;
    hash = await sha256(JSON.stringify({ ...data, prevHash, nonce }));
    if (nonce % 100 === 0 && typeof updateMiningProgress === 'function') {
      updateMiningProgress(nonce, hash);
      await new Promise(r => setTimeout(r, 0));
    }
  } while (!hash.startsWith(difficulty));
  return { hash, nonce };
}

// ================================================
//  INIT CHAIN — Ambil dari API
// ================================================
async function initChain() {
  try {
    const res  = await fetch(BASE_API + '/blockchain', {
      headers: { 'Accept': 'application/json' }
    });
    const data = await res.json();
    if (data.ok && data.data.length > 0) {
      return data.data.map(b => ({
        index    : b.block_index,
        timestamp: b.mined_at || b.created_at,
        data     : typeof b.data === 'string' ? JSON.parse(b.data) : b.data,
        prevHash : b.prev_hash,
        hash     : b.hash,
        nonce    : b.nonce
      }));
    }
    // Chain kosong — kembalikan array kosong
    return [];
  } catch (err) {
    console.error('Error init chain:', err);
    return [];
  }
}

// Genesis dibuat per permohonan baru — dipanggil saat submit permohonan
async function createGenesisForPermohonan(noReg) {
  const genesisData = {
    type     : BLOCK_TYPE.GENESIS,
    noReg,
    message  : `Genesis Block — Permohonan ${noReg}`,
    timestamp: new Date().toISOString()
  };
  const { hash, nonce } = await mineBlock(genesisData, '0000000000000000');
  const genesis = {
    index    : 0,
    timestamp: new Date().toISOString(),
    data     : genesisData,
    prevHash : '0000000000000000',
    hash,
    nonce
  };
  await saveBlockToAPI(genesis, noReg);
  return genesis;
}

// ================================================
//  SIMPAN BLOK KE API
// ================================================
async function saveBlockToAPI(block, noReg) {
  try {
    const res = await fetch(BASE_API + '/blockchain', {
      method  : 'POST',
      headers : { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body    : JSON.stringify({
        noReg   : noReg || block.data.noReg || null,
        data    : block.data,
        prevHash: block.prevHash,
        hash    : block.hash,
        nonce   : block.nonce
      })
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok || result.ok === false) {
      return { ok: false, status: res.status, msg: result.msg || 'Gagal menyimpan blok ke server.' };
    }
    return { ok: true, data: result.data };
  } catch (err) {
    console.error('Error save block:', err);
    return { ok: false, status: 0, msg: 'Tidak dapat terhubung ke server.' };
  }
}

// ================================================
//  ADD BLOCK
// ================================================
async function addBlock(chain, data, onProgress) {
  const noReg = data.noReg || null;

  // Ambil blok terakhir per noReg dari API untuk pastikan prevHash sinkron
  let prevHash  = '0000000000000000';
  let nextIndex = 0;
  try {
    const url    = BASE_API + '/blockchain/last' + (noReg ? `?noReg=${encodeURIComponent(noReg)}` : '');
    const res    = await fetch(url, { headers: { 'Accept': 'application/json' } });
    const result = await res.json();
    if (result.ok && result.data) {
      prevHash  = result.data.hash;
      nextIndex = result.data.block_index + 1;
    }
  } catch(e) {
    // fallback ke chain di memory
    const chainNoReg = noReg ? chain.filter(b => b.data.noReg === noReg) : chain;
    if (chainNoReg.length > 0) {
      prevHash  = chainNoReg[chainNoReg.length - 1].hash;
      nextIndex = chainNoReg.length;
    }
  }

  const { hash, nonce } = await mineBlock(data, prevHash);
  const block = {
    index    : nextIndex,
    timestamp: new Date().toISOString(),
    data,
    prevHash,
    hash,
    nonce
  };

  const saveResult = await saveBlockToAPI(block, noReg);
  if (!saveResult.ok) {
    // Mining ditolak server (mis. blockchain invalid) — JANGAN masukkan ke chain
    const err = new Error(saveResult.msg || 'Gagal menyimpan blok ke server.');
    err.isBlockchainError = true;
    err.status = saveResult.status;
    throw err;
  }

  chain.push(block);
  return block;
}

// ================================================
//  GENERATE NO REG
// ================================================
async function generateNoReg() {
  const yr = new Date().getFullYear();
  try {
    // Ambil nomor urut terakhir dari API
    const res    = await fetch(BASE_API + '/permohonan/last-noreg', {
      headers: { 'Accept': 'application/json' }
    });
    const result = await res.json();
    const lastNo = result.ok ? (result.lastNo || 0) : 0;
    const seq    = String(lastNo + 1).padStart(5, '0');
    return `SIUP/${yr}/${seq}`;
  } catch(e) {
    // Fallback jika API gagal
    const seq = String(Math.floor(Math.random() * 90000) + 10000);
    return `SIUP/${yr}/${seq}`;
  }
}

// ================================================
//  FORMAT HELPERS
// ================================================
function fmtRupiah(val) {
  const n = parseInt(val);
  if (!n || isNaN(n)) return '—';
  return 'Rp ' + n.toLocaleString('id-ID');
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('id-ID', {
    day:'2-digit', month:'long', year:'numeric',
    hour:'2-digit', minute:'2-digit'
  });
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', {
    day:'2-digit', month:'long', year:'numeric'
  });
}

// ================================================
//  MINING OVERLAY
// ================================================
function showMiningOverlay(title, subtitle) {
  const ov = document.getElementById('mining-overlay');
  if (ov) {
    const t = ov.querySelector('.mining-title');
    const s = ov.querySelector('.mining-sub');
    if (t) t.textContent = title || 'Mining Blok Baru...';
    if (s) s.textContent = subtitle || 'Proof-of-Work SHA-256 sedang berjalan';
    const bar = document.getElementById('mining-bar');
    const nn  = document.getElementById('mining-nonce');
    const hh  = document.getElementById('mining-hash');
    if (bar) bar.style.width  = '0%';
    if (nn)  nn.textContent   = 'Nonce: 0';
    if (hh)  hh.textContent   = 'Menghitung...';
    ov.classList.add('show');
  }
}

function updateMiningProgress(nonce, hash) {
  const pct = Math.min(92, (nonce / 800) * 100);
  const bar = document.getElementById('mining-bar');
  const nn  = document.getElementById('mining-nonce');
  const hh  = document.getElementById('mining-hash');
  if (bar) bar.style.width = pct + '%';
  if (nn)  nn.textContent  = 'Nonce: ' + nonce.toLocaleString('id-ID');
  if (hh)  hh.textContent  = (hash || '').slice(0, 52) + '...';
}

function hideMiningOverlay() {
  const ov  = document.getElementById('mining-overlay');
  const bar = document.getElementById('mining-bar');
  if (bar) bar.style.width = '100%';
  setTimeout(() => { if (ov) ov.classList.remove('show'); }, 600);
}
// ================================================
//  CEK VALIDASI BLOCKCHAIN (panggil API backend)
// ================================================
async function cekBlockchainValid(noReg) {
  try {
    const url = BASE_API + '/blockchain/validate?noReg=' + encodeURIComponent(noReg);
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    const result = await res.json();
    return result;
  } catch(e) {
    // Kalau tidak bisa koneksi, anggap valid (jangan blokir karena network error)
    return { ok: true, valid: true, msg: 'Tidak dapat terhubung ke server validasi' };
  }
}

async function assertBlockchainValid(noReg) {
  const result = await cekBlockchainValid(noReg);
  if (!result.valid) {
    hideMiningOverlay();
    showToast('⚠️ Blockchain tidak valid: ' + result.msg + ' — Permohonan ini tidak dapat diproses!', 'danger');
    return false;
  }
  return true;
}

// ================================================
//  NOTIFIKASI — dihitung dari chain + validasi backend
// ================================================
async function getNotifikasi(chain, role, session) {
  const notifs = [];

  // Ambil hasil validasi blockchain (1 call untuk semua noReg)
  let validity = { valid: true, invalid: [] };
  try {
    const res = await fetch(BASE_API + '/blockchain/validate', { headers: { 'Accept': 'application/json' } });
    validity = await res.json();
  } catch (e) {
    // diam — anggap semua valid kalau gagal koneksi
  }
  const invalidMap = {};
  (validity.invalid || []).forEach(item => { invalidMap[item.noReg] = item.reason; });

  // Status yang berarti "butuh tindakan" untuk masing-masing role
  const roleStatusMap = {
    verifikator  : ['PROSES_VERIFIKASI'],
    timteknis    : ['PROSES_SURVEI'],
    koordinator  : ['PROSES_KOORDINASI'],
    sekretaris   : ['PROSES_ADMINISTRASI'],
    kepala_dinas : ['PROSES_KEPUTUSAN', 'PENDING_KEPUTUSAN']
  };

  // Kumpulkan semua noReg unik
  const noRegs = [...new Set(chain.filter(b => b.data && b.data.noReg).map(b => b.data.noReg))];

  noRegs.forEach(noReg => {
    const bloks = chain.filter(b => b.data.noReg === noReg);
    if (!bloks.length) return;
    const first    = bloks[0];
    const last     = bloks[bloks.length - 1];
    const status   = last.data.status;
    const blokApp  = bloks.find(b => b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
    const namaUsaha = (blokApp && blokApp.data.namaUsaha) || first.data.namaUsaha || noReg;
    const isInvalid = !!invalidMap[noReg];
    const link = 'detail.html?noreg=' + encodeURIComponent(noReg);

    if (role === 'pemohon') {
      // Hanya permohonan milik pemohon ini
      const pemohonBlok = blokApp || first;
      if (!session || pemohonBlok.data.pemohonId !== session.id) return;

      if (status === 'DIKEMBALIKAN') {
        notifs.push({
          type: 'action', priority: 1, noReg, link,
          title: 'Perlu Revisi: ' + namaUsaha,
          desc: 'Permohonan Anda dikembalikan dan perlu dilengkapi kembali.'
        });
      }
      if (['APPROVED', 'REJECTED'].includes(status)) {
        // Skip jika pemohon sudah membaca notif ini (tandai via localStorage)
        const readKey = 'notif_surat_read_' + (session?.id || '') + '_' + noReg;
        if (localStorage.getItem(readKey)) return;
        notifs.push({
          type: isInvalid ? 'alert' : 'info', priority: 3, noReg, link,
          title: 'Keputusan Terbit: ' + namaUsaha,
          desc: status === 'APPROVED'
            ? (isInvalid ? 'SIUP diterbitkan namun terdeteksi pelanggaran integritas blockchain.' : 'Permohonan Anda disetujui. Surat dapat diunduh.')
            : (isInvalid ? 'Permohonan ditolak karena pelanggaran integritas blockchain.' : 'Permohonan Anda ditolak. Surat keterangan dapat diunduh.')
        });
      }
    } else {
      // Aktor: permohonan baru yang butuh tindakan
      const targetStatus = roleStatusMap[role] || [];
      if (targetStatus.includes(status) && !isInvalid) {
        notifs.push({
          type: 'action', priority: 1, noReg, link,
          title: 'Permohonan Baru: ' + namaUsaha,
          desc: 'Menunggu tindakan Anda (' + noReg + ').'
        });
      }
    }

    // Alert blockchain invalid — untuk semua role (kadis prioritas tertinggi)
    // Hanya tampil sebagai notifikasi aktif kalau status BELUM final (kadis belum/perlu menindak).
    // Kalau sudah final (APPROVED/REJECTED), insiden ini sudah ditindak — cukup jadi catatan
    // audit di banner halaman detail, tidak perlu terus muncul di notifikasi.
    const isFinalNotif = ['APPROVED', 'REJECTED'].includes(status);
    if (isInvalid && !isFinalNotif) {
      notifs.push({
        type: 'alert',
        priority: role === 'kepala_dinas' ? 0 : 2,
        noReg, link,
        title: (role === 'kepala_dinas' ? '🚨 ' : '⚠️ ') + 'Blockchain Tidak Valid: ' + namaUsaha,
        desc: invalidMap[noReg] || 'Integritas data terdeteksi tidak valid.'
      });
    }
  });

  // Reminder & terlewat jadwal survei — khusus Tim Teknis
  if (role === 'timteknis') {
    try {
      const res = await fetch(BASE_API + '/jadwal-survei');
      const result = await res.json();
      const semuaJadwal = (result.data || []).filter(j => j.status === 'aktif');

      const today = new Date(); today.setHours(0,0,0,0);

      semuaJadwal.forEach(j => {
        const noReg = j.no_reg;
        if (invalidMap[noReg]) return; // sudah ada alert invalid, skip duplikasi

        const blokFirst = chain.find(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
        const namaUsaha = blokFirst ? blokFirst.data.namaUsaha : noReg;
        const sudahSurvei = chain.some(b => b.data.noReg === noReg && b.data.type === BLOCK_TYPE.FIELD_SURVEY);
        if (sudahSurvei) return; // survei sudah selesai, tidak perlu notif lagi

        const tgl = new Date(j.tanggal_survei); tgl.setHours(0,0,0,0);
        const selisihHari = Math.round((tgl - today) / 86400000);
        const link = 'detail.html?noreg=' + encodeURIComponent(noReg);

        if (selisihHari < 0) {
          notifs.push({
            type: 'alert', priority: 1, noReg, link,
            title: '⚠️ Survei Terlewat: ' + namaUsaha,
            desc: 'Dijadwalkan ' + Math.abs(selisihHari) + ' hari lalu, belum diisi. Segera lakukan survei atau ubah jadwal.'
          });
        } else if (j.reminder === 'H-1' && selisihHari === 1) {
          notifs.push({
            type: 'action', priority: 1, noReg, link,
            title: '🗓️ Survei Besok: ' + namaUsaha,
            desc: 'Dijadwalkan besok (' + new Date(j.tanggal_survei).toLocaleDateString('id-ID', {day:'numeric',month:'long'}) + ').'
          });
        } else if (j.reminder === 'H' && selisihHari === 0) {
          notifs.push({
            type: 'action', priority: 1, noReg, link,
            title: '🗓️ Survei Hari Ini: ' + namaUsaha,
            desc: 'Jangan lupa lakukan survei lapangan hari ini.'
          });
        }
      });
    } catch (e) {
      // diam — jangan ganggu notif lain kalau gagal ambil jadwal
    }
  }

  notifs.sort((a, b) => a.priority - b.priority);
  return notifs;
}

// ================================================
//  RIWAYAT AKTIVITAS — blok dimana aktor ini pelakunya
// ================================================
async function getRiwayatAktivitas(chain, role, session) {
  if (!session) return [];

  const typeRoleMap = {
    VERIFICATION_DECISION : 'verifikator',
    FIELD_SURVEY          : 'timteknis',
    COORDINATOR_DECISION  : 'koordinator',
    SECRETARY_DECISION    : 'sekretaris',
    HEAD_DECISION         : 'kepala_dinas',
    PERMIT_APPLICATION    : 'pemohon',
    PERMIT_REVISION       : 'pemohon'
  };

  // Ambil daftar noReg yang invalid (untuk badge "Terkait Insiden Integritas")
  let invalidSet = new Set();
  try {
    const res = await fetch(BASE_API + '/blockchain/validate');
    const validity = await res.json();
    (validity.invalid || []).forEach(item => invalidSet.add(item.noReg));
  } catch (e) { /* diam */ }

  // ── Baca dari blockchain ──
  const result = [];
  // Kumpulkan semua noReg yang ADA di chain (tanpa filter role)
  // agar fallback DB tidak menambahkan duplikat
  const noRegDariChain = new Set(
    chain.filter(b => b.data.noReg).map(b => b.data.noReg)
  );

  chain.forEach(b => {
    const blockRole = typeRoleMap[b.data.type];
    if (blockRole !== role) return;

    if (role === 'pemohon' && b.data.pemohonId !== session.id) return;
    if (role !== 'pemohon') {
      const idMap = {
        verifikator  : b.data.verifikatorId,
        timteknis    : b.data.timTeknisId,
        koordinator  : b.data.koordinatorId,
        sekretaris   : b.data.sekretarisId,
        kepala_dinas : b.data.ketuaId
      };
      const pelakuId = idMap[role];
      if (pelakuId !== undefined && session.id !== undefined && pelakuId !== session.id) return;
    }

    const namaUsaha = b.data.namaUsaha ||
      (chain.find(x => x.data.noReg === b.data.noReg && x.data.type === BLOCK_TYPE.PERMIT_APPLICATION)?.data?.namaUsaha) || '—';

    let aksi = '';
    switch (b.data.type) {
      case 'PERMIT_APPLICATION':    aksi = 'Mengajukan permohonan'; break;
      case 'PERMIT_REVISION':       aksi = 'Mengirim revisi data usaha'; break;
      case 'VERIFICATION_DECISION':
        aksi = b.data.keputusan === 'LOLOS' ? 'Meloloskan verifikasi'
             : b.data.keputusan === 'KEMBALIKAN' ? 'Mengembalikan ke pemohon' : 'Menolak permohonan';
        break;
      case 'FIELD_SURVEY':          aksi = 'Menyelesaikan survei lapangan'; break;
      case 'COORDINATOR_DECISION':  aksi = b.data.keputusan === 'SETUJU' ? 'Menyetujui (koordinasi)' : 'Menolak (koordinasi)'; break;
      case 'SECRETARY_DECISION':    aksi = b.data.keputusan === 'SETUJU' ? 'Menyetujui (administrasi)' : 'Menolak (administrasi)'; break;
      case 'HEAD_DECISION':
        if (b.data.keputusan === 'TERBITKAN_SIUP') aksi = 'Menerbitkan SIUP';
        else if (b.data.keputusan === 'SURAT_INVALID') aksi = 'Menerbitkan surat keterangan blockchain invalid';
        else aksi = 'Menerbitkan surat penolakan';
        break;
      default: aksi = b.data.type;
    }

    result.push({
      noReg: b.data.noReg,
      namaUsaha,
      aksi,
      timestamp: b.timestamp,
      link: 'detail.html?noreg=' + encodeURIComponent(b.data.noReg),
      source: 'blockchain',
      isFraudRelated: invalidSet.has(b.data.noReg)
    });
  });

  // ── Fallback: baca dari DB untuk data yang bloknya sudah dihapus ──
  try {
    const res  = await fetch(BASE_API + '/blockchain/riwayat-aktivitas?userId=' + session.id + '&role=' + role);
    const json = await res.json();
    if (json.ok && json.data) {
      // Buat set untuk deduplikasi berdasarkan noReg + aksi + timestamp (normalize format)
      const normalizeTs = ts => ts ? ts.replace('T', ' ').substring(0, 19) : '';
      const existingKeys = new Set(result.map(r => r.noReg + '_' + r.aksi + '_' + normalizeTs(r.timestamp)));
      json.data.forEach(item => {
        const key = item.noReg + '_' + item.aksi + '_' + normalizeTs(item.timestamp || '');
        // Tambahkan kalau belum ada kombinasi noReg+timestamp yang sama
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          result.push({
            noReg         : item.noReg,
            namaUsaha     : item.namaUsaha || item.noReg,
            aksi          : item.aksi,
            timestamp     : item.timestamp,
            link          : 'detail.html?noreg=' + encodeURIComponent(item.noReg),
            source        : 'db',
            isFraudRelated: invalidSet.has(item.noReg)
          });
        }
      });
    }
  } catch (e) { /* diam — jangan blokir kalau API gagal */ }

  // ── Aktivitas non-blockchain: jadwal survei Tim Teknis ──
  if (role === 'timteknis') {
    try {
      const res = await fetch(BASE_API + '/jadwal-survei');
      const json = await res.json();
      (json.data || []).forEach(j => {
        if (session.id !== undefined && j.timteknis_id !== undefined && j.timteknis_id !== session.id) return;
        const blokFirst = chain.find(b => b.data.noReg === j.no_reg && b.data.type === BLOCK_TYPE.PERMIT_APPLICATION);
        const namaUsaha = blokFirst ? blokFirst.data.namaUsaha : j.no_reg;
        const isBaru = j.created_at === j.updated_at;
        result.push({
          noReg         : j.no_reg,
          namaUsaha,
          aksi          : j.status === 'dibatalkan' ? 'Membatalkan jadwal survei'
                        : isBaru ? 'Menjadwalkan survei lapangan'
                        : 'Mengubah jadwal survei',
          timestamp     : j.updated_at,
          link          : 'detail.html?noreg=' + encodeURIComponent(j.no_reg),
          source        : 'jadwal',
          isFraudRelated: false
        });
      });
    } catch (e) { /* diam */ }
  }

  result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return result;
}
