# Blockchain SIUP

Simulasi sistem perizinan berusaha (SIUP) yang mencatat setiap tahap proses ke dalam blockchain privat, supaya perubahan data di tengah jalan bisa ketahuan.

Proyek ini berasal dari skripsiku di Program Studi Sistem Informasi, Universitas Harapan Medan:
*"Penerapan Blockchain untuk Pencegahan Fraud pada Alur Sistem Informasi Perizinan Berusaha (Studi Kasus: Simulasi SIUP DPMPTSP)"*.

Ini sistem simulasi dengan data dummy. Bukan sistem resmi milik instansi mana pun.

![Halaman utama](docs/screenshots/01-home.png)

## Masalah yang ingin dijawab

Di alur perizinan, satu berkas dipegang banyak orang secara berurutan: verifikator, tim teknis, koordinator, sekretaris, sampai kepala dinas. Kalau ada yang mengubah data, menghapus catatan, atau membalik keputusan sebelumnya, sulit dibuktikan karena semua catatan tersimpan di satu database yang bisa diedit siapa saja yang punya akses.

Di proyek ini, tiap keputusan dibungkus jadi sebuah blok. Setiap blok memuat hash blok sebelumnya, jadi mengubah satu catatan lama akan merusak rantai setelahnya.

## Alur perizinan

Satu permohonan melewati tujuh peran, dan hampir setiap langkahnya menghasilkan blok baru:

1. **Pemohon** mengisi formulir dan mengunggah berkas. Sistem membuat blok `GENESIS`, lalu blok `PERMIT_APPLICATION`.
2. **Verifikator** memeriksa berkas. Hasilnya bisa lolos, dikembalikan untuk revisi (`PERMIT_REVISION`), atau diajukan untuk ditolak (`VERIFICATION_DECISION`).
3. **Tim Teknis** melakukan survei lapangan dan mengisi berita acara beserta foto (`FIELD_SURVEY`).
4. **Koordinator** menilai hasil survei (`COORDINATOR_DECISION`).
5. **Sekretaris** menelaah data permohonan (`SECRETARY_DECISION`).
6. **Kepala Dinas** memberi keputusan akhir dan menerbitkan surat SIUP atau surat penolakan (`HEAD_DECISION`).
7. **Admin** tidak ikut memutuskan. Perannya memantau permohonan, mengelola staf, pemohon, jenis usaha, dan membaca log aktivitas.

Diagram alur lengkapnya ada di [docs/alur-cross-function.jpg](docs/alur-cross-function.jpg).

## Cara blockchain bekerja di sini

- Hash memakai **SHA-256**. Isi hash adalah data blok, hash blok sebelumnya, dan nonce.
- Sebelum tersimpan, blok harus melewati **Proof of Work**: nonce dicari sampai hash diawali `00`. Proses ini jalan di browser (`public/js/blockchain.js`), dan progresnya terlihat saat penambangan.
- Blok disimpan di tabel `blockchain_blocks`. Server juga menulis satu baris ke file log per permohonan (`storage/app/private/blockchain/bc_*.log`) setiap kali ada blok baru. File ini hanya ditambah, tidak pernah ditimpa.
- Validasi rantai punya tiga lapis:
  1. Jumlah blok di database harus sama dengan jumlah baris di file log. Ini menangkap blok yang dihapus atau disisipkan langsung lewat database.
  2. `prev_hash` tiap blok harus sama dengan hash blok sebelumnya.
  3. Hash tiap blok di database harus sama dengan hash yang tercatat di file log. Ini menangkap isi blok yang diubah.
- Kalau rantai sebuah permohonan terdeteksi tidak valid, semua peran dikunci dari permohonan itu. Hanya Kepala Dinas yang masih bisa memberi keputusan resmi, yaitu menerbitkan surat keterangan bahwa blockchain tidak valid.

Dengan begitu, fraud yang dideteksi sistem ini adalah ketidakcocokan antara database dan catatan log di server. Rinciannya ada di bagian batasan di bawah.

## Fitur lain

- Pengecekan **NIB** supaya satu NIB tidak bisa dipakai untuk dua permohonan yang masih berjalan.
- Halaman **verifikasi publik** (`verifikasi.html`) untuk mengecek keaslian surat lewat nomor registrasi. Surat SIUP memuat QR code yang mengarah ke halaman ini.
- **Blockchain Explorer** untuk Kepala Dinas, berisi status validitas rantai tiap permohonan.
- Penjadwalan survei lapangan dengan tampilan kalender.
- Laporan rekap permohonan yang bisa diekspor ke Excel dan PDF.
- Notifikasi dan riwayat aktivitas untuk tiap peran.
- Master jenis usaha yang bisa diatur admin, dan log aktivitas pengguna.

## Tampilan

| | |
|---|---|
| ![Login](docs/screenshots/02-login.png) | ![Dashboard pemohon](docs/screenshots/03-dashboard-pemohon.png) |
| Login | Dashboard pemohon |
| ![Daftar permohonan verifikator](docs/screenshots/04-daftar-verifikator.png) | ![Jadwal survei](docs/screenshots/05-jadwal-survei.png) |
| Daftar permohonan di sisi verifikator | Jadwal survei tim teknis |
| ![Rekap Kepala Dinas](docs/screenshots/06-rekap-kepala-dinas.png) | ![Blockchain Explorer](docs/screenshots/07-blockchain-explorer.png) |
| Laporan rekap Kepala Dinas | Blockchain Explorer |
| ![Monitoring admin](docs/screenshots/08-admin-monitoring.png) | ![Riwayat aktivitas](docs/screenshots/09-riwayat-aktivitas.png) |
| Monitoring permohonan (admin) | Riwayat aktivitas tim teknis |

## Teknologi

- **Backend:** Laravel 13, PHP 8.3 ke atas, REST API
- **Database:** MySQL
- **Frontend:** HTML, CSS, dan JavaScript biasa tanpa framework dan tanpa proses build
- **Library di browser:** jsPDF dan html2canvas (surat PDF), QRCode.js, SheetJS (ekspor Excel), Chart.js
- **Lingkungan pengembangan:** Laragon di Windows

Struktur folder:

```
app/Http/Controllers/   logika API (auth, permohonan, blockchain, admin, jadwal survei)
app/Models/             model Eloquent
database/migrations/    skema tabel
database/seeders/       akun demo
public/                 seluruh antarmuka, satu folder per peran
public/js/blockchain.js SHA-256 dan Proof of Work di sisi browser
routes/api.php          daftar endpoint
blockchain.sql          dump database berisi data uji
docs/                   screenshot dan diagram alur
```

## Menjalankan di lokal

Yang dibutuhkan: PHP 8.3+, Composer, MySQL, dan Laragon (atau XAMPP).

1. Clone repo ke folder web server. Dengan Laragon, beri nama folder `blockchain` supaya virtual host `http://blockchain.local` terbentuk otomatis. Alamat ini penting karena frontend memanggil API ke `http://blockchain.local/api`.
2. Pasang dependensi dan siapkan konfigurasi:
   ```
   composer install
   cp .env.example .env
   php artisan key:generate
   ```
3. Buat database kosong di MySQL, lalu ubah bagian `DB_` di `.env` menjadi `DB_CONNECTION=mysql` beserta nama database, user, dan password-nya.
4. Buat tabel dan akun demo:
   ```
   php artisan migrate
   php artisan db:seed --class=AdminSeeder
   php artisan db:seed --class=UserSeeder
   php artisan storage:link
   ```
5. Buka `http://blockchain.local/home.html`.

Kalau ingin langsung memakai contoh data permohonan, impor `blockchain.sql` sebagai ganti langkah `migrate` dan `db:seed`. Kata sandi akun di dump itu berbeda dari akun seeder, jadi untuk mencoba sebagai pengguna baru lebih mudah lewat langkah seeder.

### Akun demo

Login memakai username. Semua akun ini hanya untuk demo di komputer lokal.

| Peran | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Verifikator | `verifikator` | `password123` |
| Tim Teknis | `timteknis` | `password123` |
| Koordinator | `koordinator` | `password123` |
| Sekretaris | `sekretaris` | `password123` |
| Kepala Dinas | `kepaladinas` | `password123` |

Pemohon mendaftar sendiri lewat halaman registrasi.

## Batasan

Aku menulis ini apa adanya karena proyeknya memang berhenti di tahap prototipe skripsi.

- Endpoint API belum dilindungi autentikasi. Login saat ini hanya menyimpan sesi di sisi klien, jadi sistem ini belum layak dipakai di luar simulasi.
- Hash dan Proof of Work dihitung di browser. Server menyimpan hasilnya dan membandingkannya dengan file log, tetapi belum menghitung ulang hash saat validasi. Karena itu, penyerang yang bisa mengubah database sekaligus file log di server masih bisa lolos.
- Ini blockchain privat yang berjalan di satu server, bukan jaringan terdistribusi dengan banyak node.
- Alamat API masih tertulis langsung di beberapa file JavaScript (`http://blockchain.local/api`), belum dipindahkan ke satu konfigurasi.
- Tampilan responsif baru dikerjakan untuk peran pemohon. Peran lainnya masih untuk layar desktop.
- Integrasi dengan OSS dan data NIB resmi belum ada, karena aksesnya belum dibuka untuk DPMPTSP daerah. Validasi NIB di sini hanya mencegah duplikasi di dalam sistem sendiri.

## Rencana lanjutan

- Memasang middleware autentikasi (Laravel Sanctum sudah ada di dependensi) dan membatasi endpoint berdasarkan peran.
- Memverifikasi hash dan Proof of Work di server saat blok diterima dan saat validasi.
- Memindahkan alamat API ke satu berkas konfigurasi.
- Melengkapi tampilan responsif untuk semua peran.

## Penulis

Tasya Febriyanti, mahasiswa Sistem Informasi, Universitas Harapan Medan.
GitHub: [@febriyantitasya](https://github.com/febriyantitasya)
