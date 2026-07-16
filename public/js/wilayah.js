// ================================================================
//  WILAYAH.JS — Data Wilayah Kota Medan (Hardcoded)
//  21 Kecamatan · 151 Kelurahan
//  Simulasi Blockchain Perizinan SIUP — DPMPTSP Kota Medan
// ================================================================

const PROVINSI  = 'Sumatera Utara';
const KAB_KOTA  = 'Kota Medan';

const WILAYAH_MEDAN = {
  'Medan Amplas': [
    'Amplas','Bangun Mulia','Harjosari I','Harjosari II',
    'Sitirejo III','Timbang Deli'
  ],
  'Medan Area': [
    'Kota Matsum I','Kota Matsum II','Kota Matsum III','Kota Matsum IV',
    'Pandau Hilir','Sei Rengas I','Sei Rengas Permata',
    'Sukaramai I','Sukaramai II','Tegalsari'
  ],
  'Medan Barat': [
    'Glugur Kota','Karang Berombak','Kesawan',
    'Pulo Brayan Kota','Sei Agul','Silalas'
  ],
  'Medan Baru': [
    'Babura','Darat','Merdeka',
    'Padang Bulan','Petisah Hulu','Titi Rantai'
  ],
  'Medan Belawan': [
    'Bagan Deli','Belawan Bahagia','Belawan Bahari',
    'Belawan I','Belawan II','Belawan Sicanang'
  ],
  'Medan Deli': [
    'Kota Bangun','Mabar','Mabar Hilir',
    'Tanah Enam Ratus','Titi Papan'
  ],
  'Medan Denai': [
    'Binjai','Denai','Medan Tenggara',
    'Tegal Sari Mandala I','Tegal Sari Mandala II','Tegal Sari Mandala III'
  ],
  'Medan Helvetia': [
    'Cinta Damai','Dwi Kora','Helvetia',
    'Helvetia Tengah','Helvetia Timur',
    'Sei Sikambing C II','Tanjung Gusta'
  ],
  'Medan Johor': [
    'Gedung Johor','Kedai Durian','Kwala Bekala',
    'Pangkalan Mansyur','Suka Maju','Titi Kuning'
  ],
  'Medan Kota': [
    'Aur','Gang Buntu','Hamdan','Jati',
    'Mesjid','Pandau Hulu I','Pandau Hulu II',
    'Pasar Baru','Pusat Pasar','Sei Rengas II'
  ],
  'Medan Labuhan': [
    'Besar','Martubung','Nelayan Indah',
    'Pekan Labuhan','Sei Mati','Tangkahan'
  ],
  'Medan Maimun': [
    'Aur','Hamdan','Jati',
    'Kampung Baru','Sei Mati','Sukadamai'
  ],
  'Medan Marelan': [
    'Labuhan Deli','Paya Pasir','Rengas Pulau',
    'Tanah Enam Ratus','Terjun'
  ],
  'Medan Perjuangan': [
    'Pahlawan','Pandau Hilir','Sei Kera Hilir I',
    'Sei Kera Hilir II','Sei Kera Hulu',
    'Sidorame Barat I','Sidorame Barat II',
    'Sidorame Timur','Tegal Rejo'
  ],
  'Medan Petisah': [
    'Babura','Helvetia','Petisah Tengah','Sekip',
    'Sei Putih Barat','Sei Putih Tengah I',
    'Sei Putih Tengah II','Sei Putih Timur I',
    'Sei Putih Timur II','Sei Sikambing D'
  ],
  'Medan Polonia': [
    'Anggrung','Berngam','Madras Hulu',
    'Polonia','Sari Rejo'
  ],
  'Medan Selayang': [
    'Asam Kumbang','Beringin','Padang Bulan Selayang I',
    'Padang Bulan Selayang II','Sempakata','Tanjung Sari'
  ],
  'Medan Sunggal': [
    'Babura Sunggal','Lalang','Sei Sikambing B',
    'Sunggal','Tanjung Rejo'
  ],
  'Medan Tembung': [
    'Bandar Khalipah','Bandar Selamat','Indra Kasih',
    'Perdamean','Sidorejo','Sidorejo Hilir','Tembung'
  ],
  'Medan Timur': [
    'Durian','Gaharu','Gang Buntu',
    'Glugur Darat I','Glugur Darat II',
    'Perintis','Pulo Brayan Bengkel',
    'Pulo Brayan Bengkel Baru'
  ],
  'Medan Tuntungan': [
    'Kemenangan Tani','Kwala Bekala','Lau Cih',
    'Namo Gajah','Simpang Selayang',
    'Sidomulyo','Tanjung Selamat'
  ]
};

// ── Ambil daftar kecamatan ──
function getKecamatanList() {
  return Object.keys(WILAYAH_MEDAN).sort();
}

// ── Ambil daftar kelurahan berdasarkan kecamatan ──
function getKelurahanList(kecamatan) {
  return WILAYAH_MEDAN[kecamatan] || [];
}

// ── Populate dropdown kecamatan ──
function populateKecamatan(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = '<option value="">-- Pilih Kecamatan --</option>';
  getKecamatanList().forEach(kec => {
    const opt = document.createElement('option');
    opt.value = kec; opt.textContent = kec;
    sel.appendChild(opt);
  });
}

// ── Populate dropdown kelurahan berdasarkan kecamatan terpilih ──
function populateKelurahan(kecamatan, selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = '<option value="">-- Pilih Kelurahan --</option>';
  sel.disabled = !kecamatan;
  if (!kecamatan) return;
  getKelurahanList(kecamatan).forEach(kel => {
    const opt = document.createElement('option');
    opt.value = kel; opt.textContent = kel;
    sel.appendChild(opt);
  });
}

// ── Setup cascading otomatis ──
function setupWilayahCascade(kecId, kelId) {
  populateKecamatan(kecId);
  const kecSel = document.getElementById(kecId);
  const kelSel = document.getElementById(kelId);
  if (kelSel) kelSel.disabled = true;
  if (kecSel) {
    kecSel.addEventListener('change', () => {
      populateKelurahan(kecSel.value, kelId);
    });
  }
}
