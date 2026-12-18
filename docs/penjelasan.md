# ARTHAKARSA ORDER SYSTEM
## Spesifikasi Produk, Fitur, Alur Sistem, Desain UI/UX, dan Arsitektur Website

**Versi dokumen:** 3.0 — Rancangan website mandiri  
**Tanggal:** 18 Desember 2026  
**Jenis aplikasi:** Website responsif untuk layanan internal organisasi  
**Identitas:** ARTHAKARSA / HIPMI PT Telkom University  
**Status:** Dokumen acuan pengembangan, belum merupakan website yang sudah diimplementasikan.

---

## 1. Gambaran umum aplikasi

ARTHAKARSA Order System adalah website terpusat untuk mengelola permintaan layanan desain dari tim Mekraf dan permintaan publikasi broadcast ke grup organisasi. Pengaju dapat mengirim permintaan serta memantau perkembangannya melalui dashboard tanpa membuat akun atau melakukan login. Admin menggunakan akun dengan email dan password serta hak akses sesuai tanggung jawabnya.

Website ini menggantikan alur pengajuan yang tersebar melalui chat dengan satu sistem pencatatan, pemantauan, pengaturan prioritas dan jadwal, serta riwayat aktivitas yang terstruktur. Pengaju tidak perlu berulang kali menghubungi admin hanya untuk menanyakan apakah permintaannya sudah diproses atau kapan broadcast akan dipublikasikan.

Sistem memiliki dua modul utama:
1. **Order Mekraf** — layanan pengajuan desain, pemantauan pengerjaan, dan penerimaan link hasil desain.
2. **Order Broadcast** — layanan pengajuan broadcast, pemeriksaan oleh admin, penetapan jadwal final, pengelolaan antrean publikasi, dan konfirmasi bahwa pesan telah dipublikasikan.

Kedua modul menggunakan satu website, satu database pusat, satu sistem autentikasi admin, dan identitas visual yang konsisten. Namun, masing-masing modul memiliki formulir, aturan bisnis, status, tabel, dan admin yang berbeda. Super Admin dapat mengelola kedua modul.

### 1.1 Latar belakang dan permasalahan

- Informasi pengajuan mudah tercecer jika hanya disampaikan melalui chat pribadi atau grup.
- Tim Mekraf memerlukan daftar pekerjaan yang tertata, termasuk referensi, deskripsi acara, batas waktu, dan status pengerjaan.
- Pengaju membutuhkan cara untuk melihat apakah desain masih menunggu, sedang dikerjakan, atau sudah selesai.
- Permintaan broadcast dapat bertabrakan pada tanggal dan jam yang sama.
- Admin BC membutuhkan mekanisme untuk memeriksa permintaan dan menyesuaikan jadwal secara langsung.
- Pengaju perlu mengetahui jadwal publikasi final tanpa harus meminta konfirmasi tambahan lewat chat.
- Akses admin perlu dipisahkan agar masing-masing menangani modul sesuai kewenangannya.
- Pengurus memerlukan riwayat aktivitas dan pengelolaan akun serta kompartemen secara terpusat.

### 1.2 Tujuan

- Menyediakan pengajuan layanan yang praktis, dapat diakses melalui HP maupun laptop, tanpa login untuk pengaju.
- Menjamin setiap permintaan tercatat dengan identitas pengajuan yang unik dan status yang jelas.
- Membantu admin mengelola pekerjaan desain berdasarkan deadline serta publikasi berdasarkan jadwal terdekat.
- Menampilkan keputusan admin dan perubahan status kepada pengaju dengan jelas.
- Mencegah bentrok slot broadcast melalui validasi pada server dan database.
- Mendistribusikan hasil desain dalam bentuk link yang bisa langsung dibuka.
- Memusatkan pengelolaan akun admin, kompartemen, pengaturan, dan pencatatan aktivitas.
- Menyediakan fondasi website yang bisa dikembangkan lebih lanjut tanpa ketergantungan pada Google Apps Script atau Google Sheets sebagai mesin utama aplikasi.

### 1.3 Sasaran pengguna

| Pengguna | Kebutuhan utama |
|---|---|
| Anggota/pengurus organisasi | Mengajukan desain atau broadcast dan memonitor perkembangan tanpa login. |
| Tim Mekraf | Melihat brief, foto referensi, deadline, mengubah status, dan menyerahkan link desain. |
| Tim Broadcast | Review isi pesan/poster, menetapkan jadwal, menyusun antrean, dan menandai publikasi. |
| Super Admin | Memantau seluruh layanan serta mengelola admin, kompartemen dan audit aktivitas. |

### 1.4 Prinsip dan ruang lingkup

**Ketentuan yang dipertahankan dari kebutuhan pengguna:** dashboard pengajuan langsung tampil; dua jenis order; pengaju tanpa login; admin berbeda role; desain selesai menyertakan link; hasil desain bisa dicari dengan NIM; BC harus direview, disetujui pada jadwal awal atau dijadwalkan ulang tanpa persetujuan ulang pengaju; lima pilihan jam tetap; login admin memakai password; satu database; navigasi horizontal terpisah dengan gaya ARTHAKARSA.

**Default dari versi prototipe sebelumnya yang dipertahankan:** deadline desain, isi teks broadcast, referensi satu gambar opsional, satu BC per slot, status Published, opsi penolakan total (Rejected), master kompartemen, activity log, penyamaran nama pada dashboard publik, dan pagination 15 baris. Default ini dapat diubah jika pemilik sistem menginginkannya.

**Rekomendasi khusus versi website mandiri:** database relasional, penyimpanan referensi privat, validasi dan otorisasi server, autentikasi yang dikelola dengan aman, transaksi database, backup, serta mitigasi spam. Teknologi dan penyedia hosting belum dipilih secara final.

**Di luar ruang lingkup versi awal:** pembayaran, editor desain di dalam website, pengiriman broadcast otomatis melalui WhatsApp API, chatbot, login wajib bagi pengaju, chat internal, notifikasi email/WhatsApp otomatis, unggahan file hasil desain, aplikasi native Android/iOS, dan sistem persetujuan berlapis. Publikasi tetap dilakukan manual oleh Admin Broadcast; aplikasi mengelola permintaan dan jadwalnya.

---

## 2. Arsitektur pengguna dan hak akses

Website menggunakan Role-Based Access Control (RBAC). Pengguna publik tidak mempunyai akun; admin memiliki akun individual, bukan satu password bersama. Menyembunyikan menu saja tidak cukup: setiap tindakan yang dilindungi harus diverifikasi di server.

### 2.1 Role

| Role | Keterangan |
|---|---|
| Public / Pengaju | Pengunjung tanpa autentikasi yang boleh membuat dan memantau pengajuan. |
| ADMIN_MEKRAF | Mengelola semua pengajuan desain dan menyerahkan hasil desain. Tidak mengelola BC. |
| ADMIN_BC | Mengelola semua pengajuan broadcast serta jadwal publikasi. Tidak mengelola desain. |
| SUPER_ADMIN | Mengelola kedua modul, akun admin, master kompartemen, dan riwayat aktivitas. |

### 2.2 Matriks hak akses

| Fitur | Publik | Admin Mekraf | Admin BC | Super Admin |
|---|:---:|:---:|:---:|:---:|
| Dashboard publik Mekraf dan BC | Ya | Ya | Ya | Ya |
| Membuat pengajuan Mekraf/BC | Ya | Ya | Ya | Ya |
| Cek status/hasil desain melalui NIM | Ya | Ya | Ya | Ya |
| Cek detail BC dengan ID + kode tracking | Ya | Ya | Ya | Ya |
| Dashboard internal Mekraf | — | Ya | — | Ya |
| Melihat brief, NIM lengkap, dan referensi privat desain | — | Ya | — | Ya |
| Mengubah status desain dan memasukkan link hasil | — | Ya | — | Ya |
| Dashboard internal BC | — | — | Ya | Ya |
| Melihat isi pesan dan poster order BC (internal) | — | — | Ya | Ya |
| ACC/reschedule/reject/mark published BC | — | — | Ya | Ya |
| Kelola user/role/aktivasi | — | — | — | Ya |
| Kelola kompartemen | — | — | — | Ya |
| Lihat activity log admin keseluruhan | — | — | — | Ya |

Catatan: pengaju BC yang memiliki ID dan kode tracking miliknya dapat melihat detail yang memang diizinkan bagi pengaju. Ini bukan akses ke seluruh database BC. Admin tetap dapat menggunakan fasilitas publik sebagaimana pengunjung lain.

---

## 3. Struktur halaman dan navigasi

### 3.1 Sitemap

| Halaman / rute rekomendasi | Akses | Isi |
|---|---|---|
| / | Publik | Redirect/menampilkan dashboard Order Mekraf sebagai halaman awal. |
| /mekraf | Publik | Statistik, pencarian, filter, tabel pengajuan, dan tombol Tambah Pengajuan. |
| /broadcast | Publik | Statistik, tabel antrean dan status pengajuan, pencarian, filter, Tambah Pengajuan. |
| /cek-pengajuan | Publik | Pilihan cek Order Mekraf dengan NIM atau cek BC dengan ID + kode tracking. Dapat ditampilkan sebagai modal. |
| /login | Publik | Form login email dan password admin. Dapat ditampilkan sebagai modal. |
| /admin/mekraf | Admin Mekraf / Super Admin | Daftar, detail, pembaruan status dan link desain. |
| /admin/broadcast | Admin BC / Super Admin | Review, antrean, jadwal final, publikasi dan riwayat. |
| /admin/super | Super Admin | Ringkasan seluruh layanan dan navigasi pengelolaan. |
| /admin/super/users | Super Admin | Manajemen akun, role, aktivasi dan reset kredensial. |
| /admin/super/kompartemen | Super Admin | Master kompartemen. |
| /admin/super/activity | Super Admin | Audit aktivitas admin. |

Form pengajuan, detail, perubahan status, manajemen akun, dan konfirmasi dapat berbentuk modal di halaman terkait. Rute di atas adalah saran struktur, bukan URL yang sudah tersedia. Jika modal memerlukan URL tersendiri untuk aksesibilitas atau deep linking, developer boleh menyesuaikan.

### 3.2 Header dan navbar

Header dibagi menjadi **dua bagian horizontal yang terpisah**, mengikuti arahan dari referensi visual sebelumnya:

- Bar branding berbentuk pill/floating bar di bagian atas: logo asli ARTHAKARSA, teks branding, tindakan Cek Pengajuan dan Masuk Admin/Keluar di kanan.
- Bar navigasi horizontal terpisah di bawah: Order Mekraf, Order Broadcast, serta menu admin sesuai role setelah login. Menu aktif menggunakan pill berwarna maroon.
- Header konsisten di seluruh halaman. Di HP navigasi bisa digeser horizontal, tanpa membuat seluruh halaman ikut melebar. Tombol tidak boleh tertutup atau menjadi terlalu kecil.
- Admin Mekraf mendapat menu Admin Mekraf; Admin BC mendapat menu Admin Broadcast; Super Admin mendapat kedua menu serta Super Admin.
- Ketika belum login, tidak ada menu internal admin. Akses URL internal secara langsung tetap dibatasi oleh server.

Tidak diperlukan halaman landing dengan hero besar, sidebar lebar, atau halaman sambutan sebelum dashboard. Tujuan website adalah fungsi operasional yang langsung bisa digunakan.

---

## 4. Modul Order Mekraf — sisi pengaju

### 4.1 Tujuan modul

Menerima brief dan kebutuhan desain event/proker dari anggota organisasi, mendistribusikan pekerjaan kepada tim Mekraf untuk diproses, serta memberikan akses hasil desain melalui link yang dimasukkan admin setelah pekerjaan selesai.

### 4.2 Dashboard publik Mekraf

Tampilkan judul **Order Mekraf**, ringkasan singkat bila diperlukan, empat kartu statistik, dan tabel.

| Kartu statistik | Definisi |
|---|---|
| Total Pengajuan | Jumlah seluruh pengajuan Mekraf. |
| Pending | Pengajuan belum dikerjakan. |
| On Progress | Pengajuan sedang dikerjakan. |
| Selesai | Pengajuan sudah diselesaikan. |

Toolbar tabel:
- Kolom pencarian nama pengaju, NIM, nama event/proker, atau ID pengajuan.
- Filter status: Semua, Pending, On Progress, Selesai.
- Tombol **+ Tambah Pengajuan** berada di sebelah kanan atas tabel (di HP boleh berpindah ke baris berikutnya).
- Tombol/aksi refresh jika dibutuhkan; pagination di bawah tabel (default 15 data per halaman).
- Pengajuan terbaru ditampilkan terlebih dahulu.

Kolom tabel yang disarankan:

| Kolom | Isi |
|---|---|
| ID Pengajuan | Nomor unik order, dapat disingkat pada tampilan dan disalin penuh. |
| Nama Pengaju | Nama tersamarkan, misalnya Dewi A. |
| Nama Event | Nama event/proker. |
| Deadline | Tanggal batas waktu desain. |
| Status | Badge Pending, On Progress, Selesai. |
| Aksi | Cek hasil/detail yang diizinkan melalui NIM. |

Nama lengkap, NIM lengkap, brief/deskripsi, foto referensi privat, catatan internal, dan password tidak boleh dikirim dalam payload daftar publik. Nama pengguna dapat dicari di server; NIM harus cocok secara tepat (exact match), termasuk angka nol di awal. Nama event memang terlihat pada dashboard, sehingga pengaju perlu diberi pemberitahuan tentang informasi yang tampak publik.

### 4.3 Form Tambah Pengajuan Mekraf

Form berbentuk modal dengan judul **Tambah Pengajuan Desain** dan tombol Kirim Pengajuan.

| Field | Jenis input | Wajib | Aturan |
|---|---|:---:|---|
| Nama lengkap pengaju | Text | Ya | Trim spasi; maks. 150 karakter. |
| NIM | Text dengan numeric keyboard | Ya | Digit 5–25; simpan sebagai string agar nol di depan tidak hilang. |
| Kompartemen | Dropdown | Ya | Ambil dari master kompartemen aktif. |
| Nama event/proker | Text | Ya | Maks. 200 karakter. |
| Deadline desain | Date picker | Ya | Hari ini atau setelahnya, zona waktu WIB. |
| Referensi desain | Upload gambar | Tidak | Satu JPG, PNG, atau WEBP; maksimal 5 MB. |
| Deskripsi/brief desain | Textarea | Ya | Maks. 5.000 karakter; mencakup kebutuhan desain dan informasi acara. |

Deskripsi/brief dapat berisi:
- Nama dan tema event.
- Hari, tanggal, waktu dan tempat acara.
- Tujuan atau konsep desain.
- Jenis desain yang dibutuhkan (poster, feed, story, banner, dll.).
- Ukuran/format jika diketahui.
- Teks yang wajib dicantumkan, warna, logo/identitas organisasi, referensi, dan instruksi khusus.

Data di atas merupakan petunjuk isi deskripsi, bukan seluruhnya kolom terpisah yang wajib. Deadline adalah batas desain selesai, sedangkan tanggal event ditulis di brief. Keduanya tidak boleh tertukar.

File referensi: tampilkan nama file/get preview setelah dipilih, opsi mengganti/menghapus sebelum submit, dan keterangan format/ukuran. Pengajuan tetap boleh dikirim tanpa referensi. Upload referensi bukan upload hasil akhir desain.

### 4.4 Alur pengajuan

1. Pengaju membuka website dan memilih Order Mekraf.
2. Dashboard menampilkan semua pengajuan yang dapat dipantau publik.
3. Pengaju klik Tambah Pengajuan dan melengkapi form.
4. Frontend memeriksa kelengkapan; server memvalidasi kembali data, kompartemen, tanggal, dan file.
5. Jika valid, file referensi (jika ada) disimpan pada storage privat dan order dibuat di database dengan ID unik awalan DSG- serta status **Pending**.
6. Server mengembalikan hasil sukses setelah data benar-benar tersimpan.
7. Modal form otomatis tertutup. Popup sukses muncul dengan animasi centang.
8. Pengaju memperoleh ID pengajuan dan informasi bahwa status/hasil dapat dicari menggunakan NIM. Jika sistem mempertahankan kode tracking untuk detail privat lama, kode tersebut bukan syarat untuk melihat hasil desain.
9. Dashboard dimuat ulang; pengajuan baru tampil dan statistik bertambah.
10. Admin Mekraf memproses pengajuan dan status terbaru dapat dipantau pengaju kapan pun.

Jika gagal, modal tidak ditutup, input tidak dihapus, pesan validasi muncul pada field yang relevan, dan pengguna dapat mencoba lagi. Jika upload sukses tetapi transaksi order gagal, file sementara dibersihkan; retry tidak boleh menciptakan order ganda.

### 4.5 Cek pengajuan dan hasil desain dengan NIM (perubahan terakhir)

Mekanisme monitoring hasil desain **tidak menggunakan kode tracking sebagai syarat**. Pengaju tinggal memasukkan NIM yang pernah dipakai saat membuat pengajuan.

Alur:
1. Klik Cek Pengajuan atau Cek Hasil Desain.
2. Pilih kategori Order Mekraf.
3. Masukkan NIM, kemudian klik Cari Pengajuan.
4. Server mencari semua pengajuan yang NIM-nya sama persis.
5. Tampilkan daftar order yang cocok: ID, nama event, tanggal pengajuan, deadline, status, dan hasil desain jika tersedia.
6. Bila satu NIM memiliki beberapa order, tampilkan semuanya, bukan hanya satu.
7. Jika status Pending/On Progress, tampilkan informasi proses dan keterangan bahwa link belum tersedia.
8. Jika Selesai, tampilkan **teks link URL yang benar-benar diinput admin** sebagai tautan clickable yang membuka tab baru. Boleh ada ikon eksternal dan tombol Salin Link sebagai tambahan, bukan pengganti teks URL.
9. Bila tidak ada hasil, tampilkan pesan “Tidak ada pengajuan dengan NIM tersebut. Periksa kembali NIM yang kamu masukkan.”

Contoh hasil (data ilustrasi):

| Event | Status | Hasil desain |
|---|---|---|
| Open Recruitment | Selesai | Link Canva/Google Drive yang diinput oleh Admin Mekraf. |
| Seminar Kewirausahaan | On Progress | Desain sedang dikerjakan. |
| Internal Gathering | Pending | Pengajuan menunggu diproses. |

**Ketentuan akses:** pencarian NIM bukan autentikasi identitas. Orang yang mengetahui NIM dapat mencari hasilnya. Batasi respons pada informasi monitoring dan link hasil yang memang dimaksudkan untuk dibagikan. Jangan kembalikan brief internal, foto referensi, catatan internal maupun NIM lengkap. Jangan tampilkan link hasil di seluruh tabel publik tanpa proses pencarian NIM. Link hasil memakai izin berbagi file yang telah ditetapkan pemilik desain: website tidak otomatis membuat file privat menjadi publik. Untuk desain yang bersifat rahasia, admin wajib mengatur akses file khusus penerimanya; apabila organisasi mengharuskan identitas pengaju benar-benar diverifikasi, diperlukan mekanisme tambahan yang belum diminta pengguna. 

---

## 5. Modul Order Mekraf — sisi admin

### 5.1 Dashboard Admin Mekraf

Admin melihat jumlah pengajuan, pekerjaan Pending, On Progress, Selesai, serta indikasi pekerjaan yang deadline-nya dekat atau sudah lewat. Tabel internal dapat memuat nama lengkap, NIM, kompartemen, event, deadline, status, dan aksi.

Urutan default: pekerjaan aktif dengan deadline terdekat; pekerjaan yang lewat deadline diberi penanda tersendiri. Pekerjaan selesai dapat ditampilkan di riwayat atau filter Selesai. Fitur pencarian mempertimbangkan nama, NIM, event, kompartemen, dan ID. Filter berdasarkan status dan jika diperlukan kompartemen/deadline.

Detail pengajuan internal menampilkan semua field form, timestamp pengajuan, preview referensi, catatan admin, status, link hasil, serta info pembaruan terakhir. Foto referensi hanya diambil melalui endpoint berizin, bukan URL storage publik.

### 5.2 Status dan aturan transisi

| Status | Makna | Warna badge | Tindakan berikutnya |
|---|---|---|---|
| Pending | Baru diajukan dan belum dikerjakan. | Amber/kuning lembut | On Progress |
| On Progress | Tim Mekraf sedang mengerjakan desain. | Biru lembut | Selesai |
| Selesai | Desain selesai dan link hasil tersedia. | Hijau lembut | Perbarui link/catatan tanpa mengubah status |

Alur utama: **Pending → On Progress → Selesai**.

Aturan:
- Status awal hanya ditetapkan server: Pending.
- Role Admin Mekraf dan Super Admin boleh mengubah status.
- Transisi mengikuti urutan di atas; tidak boleh lompat dari Pending ke Selesai atau mundur tanpa prosedur koreksi. Ini mengikuti default prototipe lama.
- Admin boleh memperbarui catatan pada status yang sama.
- Saat memilih Selesai, tampilkan field **Link Hasil Desain** dan wajibkan URL HTTPS yang valid. Catatan admin opsional.
- Hasil akhir berupa URL (misalnya Canva atau Drive), bukan upload foto hasil ke sistem.
- Setelah disimpan, link muncul di hasil cek NIM pengaju, status berganti Selesai, dan statistik berubah.
- Jika link diganti karena salah, simpan perubahan dan audit; pengaju melihat URL terbaru.
- Simpan waktu pembaruan, identitas admin yang melakukan perubahan, status sebelum/sesudah, serta riwayat update. Catatan internal tidak ditampilkan pada pencarian NIM.

### 5.3 Flow pengerjaan

```mermaid
flowchart TD
 A[Pengaju mengisi form Mekraf] --> B{Data valid?}
 B -- Tidak --> C[Tampilkan error dan perbaiki form]
 C --> A
 B -- Ya --> D[Simpan order dan referensi privat]
 D --> E[Pending]
 E --> F[Admin Mekraf membuka brief]
 F --> G[On Progress]
 G --> H[Admin menyelesaikan desain]
 H --> I[Masukkan link hasil desain]
 I --> J{URL valid?}
 J -- Tidak --> I
 J -- Ya --> K[Selesai]
 K --> L[Pengaju mencari dengan NIM]
 L --> M[Link desain tampil dan dapat diakses]
```

### 5.4 Contoh skenario

Seorang pengurus mengajukan poster seminar dengan deadline 24 Desember. Pada awalnya status Pending. Admin Mekraf membuka referensi dan mengubah status ke On Progress. Setelah poster selesai dibuat, admin memilih Selesai, memasukkan URL hasil yang dapat diakses penerima, lalu menyimpan. Pengaju memasukkan NIM di Cek Pengajuan dan membuka URL tersebut. Tidak ada kewajiban pengaju untuk login atau menyimpan kode tracking guna melihat link desain.

---

## 6. Modul Order Broadcast — sisi pengaju

### 6.1 Tujuan modul

Mengatur permintaan penyebaran pesan organisasi ke grup secara terpusat, memastikan isi pesan ditinjau terlebih dahulu, mengurangi bentrok jadwal, serta memberi kepastian tanggal dan waktu kepada pengaju. Website berfungsi sebagai penjadwal dan monitor, bukan mesin pengirim pesan otomatis.

### 6.2 Dashboard publik BC

Empat statistik utama:

| Statistik | Definisi |
|---|---|
| Total Pengajuan | Semua order broadcast. |
| Review | Pengajuan belum ditetapkan jadwalnya oleh admin. |
| Antrean | Jumlah ACC + Reschedule yang belum Published/Rejected. |
| Published | Broadcast yang sudah dikonfirmasi dikirim. |

Tabel memiliki pencarian berdasarkan nama pengirim, nama event/proker, dan ID; filter status (Semua, Review, ACC, Reschedule, Published, Rejected); tombol **+ Tambah Pengajuan** di kanan atas; pagination. Filter Antrean dapat disediakan sebagai pintasan untuk ACC dan Reschedule.

| Kolom | Isi |
|---|---|
| ID Pengajuan | ID unik BC-. |
| Pengirim | Nama tersamarkan. |
| Event/Proker | Nama kegiatan. |
| Jenis BC | Kategori broadcast. |
| Jadwal Pengajuan | Tanggal dan jam yang diminta. |
| Jadwal Final | Tanggal dan waktu yang telah ditetapkan admin, atau tanda belum ditetapkan. |
| Urgent | Penanda jika mendesak. |
| Status | Badge dengan keterangan review/ACC/penyesuaian/published/rejected. |

Antrean yang sudah disetujui berada paling atas, diurutkan berdasarkan gabungan tanggal **dan jam final** dari yang paling awal. Review dapat ditampilkan dalam kelompok berikutnya; Published/Rejected menjadi riwayat. Jangan menyamakan jadwal yang diminta dengan jadwal final sebelum admin menyelesaikan review.

### 6.3 Form Tambah Pengajuan Broadcast

| Field | Jenis input | Wajib | Aturan |
|---|---|:---:|---|
| Nama pengirim | Text | Ya | Maks. 150 karakter. |
| Nama proker/event | Text | Ya | Maks. 200 karakter. |
| Jenis broadcast | Dropdown | Ya | Pilih salah satu dari kategori yang tersedia. |
| Tanggal publish | Date picker | Ya | Kombinasi tanggal dan jam harus di masa depan (WIB). |
| Waktu publish | Dropdown/radio | Ya | Pilih satu dari lima slot tetap. |
| Apakah mendesak? | Radio Ya/Tidak | Ya | Urgent hanya sebagai informasi bagi admin. |
| Link poster event | URL | Tidak | URL HTTPS valid; bukan unggahan file poster. |
| Isi broadcast | Textarea | Ya | Maks. 5.000 karakter, termasuk pesan yang akan dikirim. |

Kategori broadcast (nilai yang dipakai di database):
1. Oprec (Open Recruitment).
2. Publikasi Event.
3. Reminder Event.
4. Internal Information.
5. Urgent Information.
6. Lainnya.

**Pilihan jam publish (Asia/Jakarta, WIB):**

| Waktu | Tampilan |
|---|---|
| 09:00 | 09.00 WIB — pagi |
| 12:00 | 12.00 WIB — siang |
| 15:00 | 15.00 WIB — sore |
| 18:00 | 18.00 WIB — malam |
| 20:30 | 20.30 WIB — malam |

Tidak menerima jam bebas. Jika tanggal hari ini dipilih, sembunyikan/nonaktifkan slot yang sudah terlewat; server tetap harus menolak kombinasi tanggal dan jam lampau. Slot terisi dapat ditandai sebagai informasi bagi pengaju; permintaan tersebut boleh masuk Review jika masih di masa depan, karena admin dapat menjadwalkan ulang. Slot belum menjadi milik pengaju sampai disetujui admin.

Form BC awal tidak memuat NIM, sehingga jangan mencampur NIM sebagai kunci pencarian BC. Jika suatu saat ingin BC juga dilacak dengan NIM, perubahan field dan migrasi data harus diputuskan terlebih dahulu.

### 6.4 Alur pengajuan dan pemantauan

1. Pengaju membuka Order Broadcast dan klik Tambah Pengajuan.
2. Masukkan semua data, tanggal, slot jam, urgent, link poster (jika ada), serta isi broadcast.
3. Setelah valid dan tersimpan, sistem membuat ID order BC- dan status awal **Review**. Jika menggunakan mekanisme detail BC lama, kode tracking acak diberikan hanya kepada pengaju.
4. Modal langsung tertutup dan popup sukses beranimasi ceklis menampilkan informasi bahwa pengajuan menunggu review.
5. Setelah admin melakukan review, dashboard menampilkan keputusan:
   - **ACC:** tanggal dan jam final sama dengan yang diminta.
   - **Reschedule:** tanggal dan/atau jam tidak disetujui sesuai usulan awal, namun admin langsung menetapkan jadwal pengganti dan pengajuan sudah masuk antrean.
   - **Rejected:** pengajuan ditolak secara keseluruhan, tidak masuk antrean (opsi khusus, berbeda dari reschedule).
6. Pengaju tidak melakukan ACC kedua. Jadwal final adalah keputusan admin.
7. Setelah BC benar-benar disebar ke grup, admin menandainya Published; dashboard berubah menjadi Published.

### 6.5 Visual perbedaan keputusan

| Jadwal awal | Keputusan admin | Jadwal final | Keterangan publik |
|---|---|---|---|
| 21 Des 2026, 09.00 | Review | Belum ditetapkan | Menunggu review admin. |
| 21 Des 2026, 12.00 | ACC | 21 Des 2026, 12.00 | Disetujui sesuai jadwal. |
| 21 Des 2026, 15.00 | Reschedule | 22 Des 2026, 18.00 | Disetujui dengan penyesuaian jadwal. |
| 21 Des 2026, 20.30 | Rejected | — | Pengajuan ditolak. |

Data ilustrasi, bukan real order. Untuk Reschedule, tampilkan badge oranye/ungu dengan jadwal awal dicoret (dengan label aksesibel) dan jadwal final lebih menonjol. Gunakan teks yang jelas, misalnya **“Disetujui dengan penyesuaian jadwal: 22 Desember 2026, 18.00 WIB.”** Hindari hanya menampilkan “Ditolak” karena pengguna akan bingung apakah pengajuan dibatalkan atau dijadwalkan ulang.

Cek detail BC menggunakan ID + kode tracking dari pengajuan (mekanisme lama yang berbeda dari cek NIM Mekraf). Detail diizinkan berupa status, event, jenis, jadwal awal/final, informasi keputusan yang memang boleh dibagikan, isi yang diajukan, poster link, dan timestamp Published. Catatan internal tidak dibuka; bila admin perlu menyampaikan alasan perubahan kepada pengaju, gunakan field publik khusus. Jangan tampilkan tracking code pada dashboard atau catatan aktivitas.

---

## 7. Modul Order Broadcast — sisi admin

### 7.1 Dashboard Admin Broadcast

Sediakan ringkasan Total, Review, Antrean, Published; filter berdasarkan status/jadwal/urgent/jenis; pencarian; detail order; dan kelompok:
- **Perlu Review:** daftar permintaan yang masih menunggu keputusan.
- **Antrean Publikasi:** daftar ACC atau Reschedule yang telah memiliki waktu final, urutan terdekat paling atas.
- **Riwayat:** order Published dan Rejected.

Detail internal memuat nama pengirim, event, jenis, isi broadcast lengkap, link poster, urgent, jadwal usulan, jadwal final jika ada, catatan, status, dan informasi admin terakhir. Tombol **Salin Isi Broadcast** membantu admin menyalin teks apa adanya untuk dikirim ke grup. Bila link poster tersedia, admin dapat membukanya di tab baru sesuai izin pemilik file.

### 7.2 Status dan aturan transisi

| Status database | Label UI | Makna | Tindakan berikutnya |
|---|---|---|---|
| Review | Menunggu Review | Baru diajukan; belum mendapatkan jadwal final. | ACC, Reschedule, Rejected |
| ACC | Disetujui | Jadwal awal disetujui. | Reschedule, Published, Rejected |
| Reschedule | Disetujui — Jadwal Disesuaikan | Admin menetapkan jadwal alternatif tanpa persetujuan pengaju. | Reschedule, Published, Rejected |
| Published | Sudah Dipublikasikan | Admin mengonfirmasi pesan sudah dikirim ke grup. | Terminal |
| Rejected | Ditolak | Pengajuan tidak akan dipublikasikan. | Terminal |

**ACC:**
- Admin membaca detail pengajuan dan memastikan isi layak.
- Klik ACC setelah konfirmasi.
- Server menyalin tanggal/jam request ke tanggal/jam final.
- Server memeriksa slot masih di masa depan dan tidak dipakai BC lain.
- Jika berhasil, status ACC dan masuk antrean.

**Reschedule:**
- Jika waktu usulan tidak dapat disetujui, admin memilih tanggal baru, jam baru (tetap dalam lima slot), dan memasukkan alasan/catatan.
- Jadwal final harus berbeda dari jadwal awal dan valid; server menolak slot bentrok atau lampau.
- Pengajuan langsung menjadi Reschedule dan masuk antrean.
- Jadwal awal disimpan utuh; pengaju dapat melihat perbedaannya.
- Jika admin perlu mengubah kembali jadwal final, simpan riwayat perubahan dan bebaskan slot lama dalam transaksi yang sama.
- Tidak ada tombol ACC dari pengaju, tidak ada status menunggu persetujuan pengaju.

**Rejected (opsional, penolakan total):**
- Digunakan jika permintaan tidak dapat dipublikasikan sama sekali.
- Alasan wajib, jadwal final dikosongkan, tidak masuk antrean, slot sebelumnya dibebaskan.
- Jangan gunakan status ini sekadar karena jam awal bentrok; gunakan Reschedule.

**Published:**
- Admin membuka isi BC, salin pesan, buka poster bila ada, dan mengirim broadcast secara manual ke grup tujuan di luar website.
- Setelah benar-benar terkirim, klik “Tandai Published”, konfirmasi, dan simpan waktu aktual publikasi.
- Hanya ACC/Reschedule yang dapat ditandai Published.
- Sistem tidak mengubah menjadi Published hanya karena jam jadwal telah lewat. Jika terlambat, tetap berada di antrean dengan label terlambat hingga admin melakukan tindakan.
- Slot yang sudah Published tetap tercatat sebagai terpakai; tidak bisa di-ACC untuk order lain dengan tanggal dan jam yang sama.

### 7.3 Aturan antrean dan bentrok

1. Satu slot tanggal + jam final hanya boleh memiliki satu order berstatus ACC, Reschedule, atau Published.
2. Review tidak menempati slot sehingga beberapa request dapat meminta jadwal yang sama.
3. Server memeriksa dan database menjamin keunikan slot pada saat ACC atau Reschedule, termasuk ketika dua admin melakukan persetujuan bersamaan.
4. Urutan antrean menggunakan tanggal final + jam final secara ascending. Jika diperlukan tie-breaker untuk data lama sebelum diperbaiki, gunakan ID atau created_at.
5. Urgent = Ya memberi badge khusus kepada admin; tidak otomatis menerobos jadwal, mengambil slot milik order lain, atau mengubah prioritas kronologis. Admin boleh menyesuaikan order melalui proses resmi reschedule.
6. Reschedule mengganti slot lama; Rejected melepaskan slot. Published mempertahankan slot untuk riwayat.
7. Admin dapat memproses review dengan urutan sesuai kebutuhan, tetapi antrean yang tampil harus tetap berurutan berdasarkan jadwal final.
8. Pengaturan tanggal, waktu, dan label keterlambatan menggunakan WIB secara konsisten.

### 7.4 Flow broadcast

```mermaid
flowchart TD
 A[Pengaju mengisi form BC] --> B{Data valid?}
 B -- Tidak --> A
 B -- Ya --> C[Simpan pengajuan: Review]
 C --> D[Admin BC membaca detail]
 D --> E{Keputusan admin}
 E -- Setujui waktu awal --> F[ACC pada jadwal usulan]
 E -- Perlu penyesuaian --> G[Admin pilih jadwal baru dan alasan]
 E -- Tolak total --> H[Rejected dengan alasan]
 F --> I{Slot masih valid dan tersedia?}
 G --> I
 I -- Tidak --> G
 I -- Ya --> J[Simpan jadwal final: ACC atau Reschedule]
 J --> K[Masuk antrean terurut waktu final]
 K --> L[Pengaju melihat jadwal fix]
 K --> M[Admin mengirim pesan manual ke grup]
 M --> N[Admin menandai Published]
 N --> O[Dashboard menampilkan Published]
```

### 7.5 Contoh kasus

Order A meminta 22 Desember 2026 pukul 09.00 dan sudah ACC. Order B meminta slot yang sama. Order B masuk Review, tetapi admin tidak dapat ACC pada slot 09.00 karena digunakan Order A. Admin menetapkan 22 Desember pukul 12.00, memasukkan alasan, dan menyimpan sebagai Reschedule. Antrean menampilkan Order A dahulu, kemudian Order B. Pengaju B melihat jadwal awal dan jadwal baru yang sudah final tanpa harus menyetujui lagi. Saat admin mengirim pesan di masing-masing jam, admin mengubah status menjadi Published.

---

## 8. Autentikasi admin — email dan password

### 8.1 Prinsip login

Pengaju tetap tidak perlu login. Login hanya untuk ADMIN_MEKRAF, ADMIN_BC, SUPER_ADMIN. Sesuai perubahan terakhir, gunakan **email dan password**, bukan OTP saat setiap login. Role ditentukan oleh akun di database, bukan pilihan pengguna pada form login. Tidak ada registrasi admin publik.

Form login:
- Email.
- Password dengan tombol tampilkan/sembunyikan.
- Tombol Masuk.
- Pesan error umum “Email atau password tidak sesuai, atau akun tidak aktif.”
- Opsional: Lupa password (mekanisme reset yang direkomendasikan di bawah).

### 8.2 Alur login

1. Pengunjung klik Masuk Admin.
2. Masukkan email dan password.
3. Backend memvalidasi format, memeriksa batas percobaan, dan melakukan autentikasi menggunakan layanan autentikasi yang aman.
4. Periksa akun aktif dan role yang sah.
5. Jika valid, buat sesi admin dan arahkan ke dashboard sesuai role:
   - ADMIN_MEKRAF → /admin/mekraf
   - ADMIN_BC → /admin/broadcast
   - SUPER_ADMIN → /admin/super
6. Navbar menampilkan menu admin sesuai role dan tombol Keluar. Akses publik tetap tersedia.
7. Setiap request internal memverifikasi sesi, role terkini, serta status akun.
8. Saat logout, sesi dibatalkan pada server dan menu admin hilang. Arahkan kembali ke dashboard publik.
9. Jika sesi habis, tampilkan pemberitahuan lalu arahkan ke login; draft yang tidak sensitif dapat dipertahankan sementara dalam memori form.

### 8.3 Pengelolaan kredensial dan sesi

- Super Admin membuat akun admin dengan email, nama, role, status aktif. Akun memperoleh password awal melalui mekanisme penetapan password/invite yang aman atau admin menetapkan password sendiri melalui tautan reset sekali pakai.
- Password tidak boleh disimpan sebagai teks biasa, dibagikan melalui file kode, dicantumkan di spreadsheet, dikirim ulang sebagai respons API, atau dipasang di frontend. Gunakan auth provider yang memiliki penyimpanan hash password yang sesuai atau implementasi melalui library autentikasi terpelihara.
- Jika menggunakan auth terkelola, kolom user internal menyimpan ID akun auth dan profil role, bukan password.
- Rekomendasi: minimal 12 karakter untuk password, izinkan password manager/paste, password unik per admin, dan penetapan ulang bila kompromi.
- Atasi percobaan login berulang dengan rate limiting/penundaan; titik awal konfigurasi yang bisa disesuaikan: 5 percobaan gagal per 15 menit dengan batas per identitas dan sumber request.
- Untuk autentikasi berbasis cookie, gunakan sesi aman dengan HttpOnly, Secure, SameSite, dan mitigasi CSRF sesuai arsitektur. Jangan menyimpan password atau token sesi jangka panjang di localStorage.
- Batas sesi default yang dapat dipertahankan dari prototipe ialah 2 jam; tentukan kebijakan idle/absolute timeout saat implementasi.
- Reset password melalui tautan berumur pendek atau prosedur administrasi yang tervalidasi. Jangan mengirim password lama. Password reset bukan berarti kembali ke metode login OTP harian.
- Akun yang dinonaktifkan atau diubah role-nya harus kehilangan akses yang tidak lagi sah pada request berikutnya. Batalkan sesi lama ketika diperlukan, termasuk reset password/deaktivasi.
- Bootstrap minimal satu Super Admin melalui konfigurasi deploy atau proses setup satu kali yang aman; tidak ada route publik “buat super admin pertama” tanpa proteksi.

---

## 9. Modul Super Admin

Super Admin memiliki akses ke seluruh dashboard dan menjadi pengelola operasional sistem.

### 9.1 Dashboard Super Admin

Empat kartu ringkasan:
- Total Order Mekraf.
- Total Order Broadcast.
- Desain Belum Selesai (Pending + On Progress).
- BC Menunggu Review.

Menu/akses cepat yang benar-benar fungsional: Admin Mekraf, Admin Broadcast, Kelola Akun Admin, Kelola Kompartemen, Log Aktivitas. Tidak perlu menambah grafik yang tidak membantu operasi; grafik tren dapat dibuat pada pengembangan lanjutan.

### 9.2 Manajemen akun admin

Tabel: Nama, Email, Role, Status Aktif/Nonaktif, tanggal dibuat/diperbarui, Aksi.

Fungsi:
- Tambah akun.
- Edit nama/role.
- Aktifkan/nonaktifkan akun.
- Kirim reset password atau tautan setel ulang password (disarankan).
- Cari berdasarkan nama/email, filter role dan status.
- Jika penggantian email diizinkan, lakukan prosedur verifikasi/rekonsiliasi dengan auth provider; jangan membuat akun ganda.
- Validasi email unik tanpa membedakan kapitalisasi, hanya tiga role yang tersedia.
- Super Admin tidak boleh menonaktifkan atau menurunkan role akun sendiri melalui form.
- Sistem wajib selalu mempunyai setidaknya satu Super Admin aktif, termasuk pada operasi bersamaan.
- Nonaktif lebih diprioritaskan daripada hapus permanen agar histori aktor tetap tersedia.
- Setiap perubahan privilege dicatat dalam activity log.

Akun admin lama yang berasal dari sistem Apps Script boleh dimigrasikan profilnya, tetapi semua password harus diprovisikan melalui mekanisme autentikasi versi baru.

### 9.3 Master kompartemen

Tujuan: admin tidak harus mengedit kode setiap terjadi perubahan daftar kompartemen.

Data: ID kompartemen, nama kompartemen, status aktif, timestamp.

Fungsi:
- Tambah atau edit nama kompartemen.
- Aktifkan/nonaktifkan.
- Nama harus unik (case-insensitive), dan tidak kosong.
- Dropdown order Mekraf hanya menampilkan kompartemen aktif.
- Kompartemen nonaktif tetap terlihat pada histori order yang sebelumnya menggunakan kompartemen tersebut.
- Jangan hapus data kompartemen yang sudah terhubung dengan pengajuan; pertahankan ID dan snapshot nama untuk konsistensi histori.
- Jika tidak ada kompartemen aktif, tampilkan pesan form tidak tersedia sementara dan arahkan admin memperbaiki master.
- Daftar kompartemen awal mengikuti data organisasi sebenarnya; jangan mengarang daftar produksi.

### 9.4 Activity log

Tabel aktivitas: Waktu (WIB), aktor/email admin, modul, ID target, tindakan. Detail sebelum/sesudah hanya diberikan ke Super Admin bila diperlukan dan disaring dari data sensitif.

Peristiwa minimum:
- Perubahan status serta link Mekraf.
- ACC, reschedule (termasuk slot lama dan baru), reject, published BC.
- Penambahan, perubahan role dan aktivasi akun.
- Reset atau pembatalan sesi (catat peristiwa, bukan token/password).
- Perubahan master kompartemen.
- Perubahan pengaturan apabila pengaturan dapat diedit melalui aplikasi.

Tampilkan 150 aktivitas terbaru sebagai default awal; sediakan pagination/filter jika volume bertambah. Log bersifat append-only dan tidak dapat diedit/hapus dari UI operasional biasa. Riwayat perubahan bisnis harus tersimpan bersama transaksi pembaruan, bukan dianggap sukses jika perubahan gagal. Log tidak boleh mengandung password, secret kode tracking, token sesi, raw file, atau NIM lengkap yang tidak diperlukan.

---

## 10. Desain UI/UX dan design system

### 10.1 Arah visual

Pertahankan identitas visual yang telah dipilih pengguna: gaya dashboard editorial minimalis, elegan, rapi, hangat, dan profesional. Referensi arah desain: https://hipmicentral.vercel.app/ dan screenshot navbar yang diberikan pada pembahasan prototipe ARTHAKARSA. Dokumen DESIGN.md sebelumnya menjadi dasar warna, tipografi, dan radius. Rancangan ini mempertahankan arah visual tersebut, bukan mengasumsikan verifikasi ulang font/screenshot secara persis.

Gunakan background cream, permukaan paper/white, teks kontras, tombol primer maroon, serta gold sebagai aksen ringan. Hindari tampilan admin template yang terlalu ramai, gradient berlebihan, ikon dekoratif tanpa fungsi, dan hero visual besar.

### 10.2 Warna

| Token | Hex | Penggunaan |
|---|---|---|
| Primary / Maroon | #461923 | Tombol utama, menu aktif, fokus branding. |
| Primary dark | #321018 | Hover/pressed maroon, judul tertentu. |
| Gold accent | #B89A65 | Aksen garis, elemen branding, detail kecil. |
| Background cream | #F7F4EF | Background halaman. |
| Surface paper | #FFFDF9 | Card dan modal utama. |
| White | #FFFFFF | Permukaan alternatif dan kontras. |
| Border | #E6DFD6 | Batas card, tabel, input. |
| Text primary (usulan) | #292524 | Isi teks utama. |
| Text muted (usulan) | #746C67 | Teks sekunder dengan kontras yang tetap terbaca. |

Status: Pending/Review amber, On Progress biru, ACC/Selesai/Published hijau, Reschedule oranye/ungu, Rejected merah lembut. Warna tidak menjadi satu-satunya pembeda: badge memuat teks dan bila perlu ikon. Gold bukan warna teks kecil utama di atas cream bila kontras kurang.

### 10.3 Tipografi dan ukuran

- Poppins untuk UI, label, tombol, tabel, input. Fallback Arial/sans-serif.
- Playfair Display untuk heading utama dan branding. Fallback Georgia/serif.
- Heading besar 28–36 px desktop, 24–30 px HP (rekomendasi).
- Isi 14–16 px, label/tabel 13–14 px dengan line height nyaman; angka statistik mudah dibaca.
- Judul, subjudul, label, dan tombol memiliki hierarki konsisten. Tidak mengulang judul yang sama pada beberapa card.
- Font merupakan pilihan berdasarkan DESIGN.md sebelumnya, bukan hasil identifikasi pasti dari website referensi.

### 10.4 Component tokens

| Komponen | Radius / gaya |
|---|---|
| Header, menu aktif, badge/pill | 999 px |
| Card statistik | 21 px |
| Container dashboard/tabel | Sekitar 24 px, border tipis |
| Modal form/detail | 24–28 px |
| Input, dropdown, tombol standar | 12–15 px |
| Shadow | Ringan, lembut, terutama modal/floating header |
| Spacing | Kelipatan 4/8 px; gap konsisten 12–24 px |

Logo menggunakan file gambar ARTHAKARSA yang tepat (PNG/WebP/SVG aman yang disediakan pemilik). Logo adalah aset publik tersendiri. Jangan memakai ID folder referensi sebagai ID logo, atau membuka seluruh folder privat hanya untuk mendapatkan logo. Jika logo tidak tersedia, gunakan placeholder berupa initial A/teks ARTHAKARSA sementara, bukan logo palsu.

### 10.5 Tata letak dashboard

Skema wireframe tekstual:

```text
 ┌─────────────────────────────────────────────────────────┐
 │ [Logo] ARTHAKARSA    Order System   Cek Pengajuan  Masuk │
 └─────────────────────────────────────────────────────────┘
 ┌─────────────────────────────────────────────────────────┐
 │ [ Order Mekraf ]  Order Broadcast  (menu admin jika ada) │
 └─────────────────────────────────────────────────────────┘

 Order Mekraf
 [Total Pengajuan] [Pending] [On Progress] [Selesai]

 ┌─────────────────────────────────────────────────────────┐
 │ Daftar Pengajuan                [+ Tambah Pengajuan]    │
 │ [Cari nama/NIM/event...]         [Filter status]         │
 │ ID | Nama | Event | Deadline | Status | Aksi             │
 │ ...                                                     │
 │ Menampilkan 1–15 ...                     [< 1 2 3 >]    │
 └─────────────────────────────────────────────────────────┘
```

- Menu publik BC menggunakan struktur identik, tetapi kartu statistik/kolom berbeda sesuai modul.
- Di desktop, statistik dalam empat kolom; tablet bisa 2 × 2; HP dua kolom atau satu kolom jika layar terlalu sempit.
- Tabel boleh scroll horizontal dalam container tersendiri, atau berubah menjadi card list di HP dengan label tiap field. Status, jadwal final, dan tombol aksi harus tetap terlihat/terjangkau.
- Toolbar pencarian/filter menyesuaikan lebar, tanpa memotong tombol Tambah Pengajuan.
- Gunakan lebar konten maksimal yang nyaman (contoh 1.280 px) dan margin responsif.
- Modal form memiliki judul, tombol tutup, label field, error inline, body dengan scroll internal dan footer aksi yang dapat dijangkau. Modal HP bisa full-height dengan safe-area padding.
- Kalender menggunakan format tanggal yang mudah dipahami pengguna Indonesia. Tampilkan WIB pada jadwal. URL panjang dibungkus, dapat disalin, tidak merusak lebar tabel/modal.

### 10.6 Komponen bersama

BrandHeader, ModuleNavigation, StatCard, SearchInput, StatusFilter, DataTable, Pagination, StatusBadge, Modal, FormField, FileUpload, DatePicker, TimeSlotSelect, ConfirmationDialog, SuccessDialog, EmptyState, ErrorState, Skeleton, Toast/Alert, LinkResult, AdminGuard.

Seluruh elemen dipakai ulang lintas halaman agar konsisten. Label tombol harus konkret: Tambah Pengajuan, Kirim Pengajuan, Simpan Perubahan, ACC, Atur Ulang Jadwal, Tandai Published, Salin Link, Salin Isi Broadcast. Jangan buat tombol yang sekadar dekorasi.

### 10.7 Animasi dan feedback

- Fade-in ringan untuk konten/card; hover lift halus untuk elemen interaktif.
- Modal masuk dengan kombinasi fade dan scale kecil; keluar tanpa animasi berlebihan.
- Skeleton saat memuat statistik/tabel, bukan angka 0 palsu.
- Tombol submit disabled dengan indikator loading selama request berjalan.
- Setelah submit sukses, **tutup modal form**, kemudian tampilkan popup sukses dengan animasi garis centang (stroke checkmark) dan teks “Pengajuan berhasil dikirim”, ID dan informasi cek pengajuan. Dashboard refresh dan popup dapat ditutup dengan tombol Selesai.
- Untuk aksi admin, gunakan toast/confirmation sukses yang sesuai; perubahan status berbahaya/irreversibel perlu dialog konfirmasi sebelum disimpan.
- Animasi 150–250 ms untuk transisi umum dan sekitar 500–700 ms untuk ceklis sukses sebagai rekomendasi; hormati prefers-reduced-motion agar tetap nyaman.
- Jangan menampilkan sukses sebelum server mengonfirmasi perubahan. Error tidak menutup form, dan data valid yang sudah diketik tetap ada.

### 10.8 Aksesibilitas dan keadaan UI

Label terhubung dengan field, modal dapat digunakan dengan keyboard, fokus masuk ke modal dan kembali ke tombol pemicu setelah ditutup, fokus terlihat, ESC menutup dialog bila aman, tooltip tidak menjadi satu-satunya informasi, dan ukuran target sentuh memadai. Kontras teks/status perlu diuji.

Keadaan yang harus tersedia:
- Loading awal dan loading setelah filter.
- Data tersedia.
- Belum ada pengajuan: ajakan membuat pengajuan pertama.
- Hasil pencarian kosong: sarankan periksa kata kunci/reset filter.
- Gagal memuat: tombol Coba Lagi.
- Validasi gagal: pesan spesifik pada field.
- Sesi habis, akses ditolak, konflik jadwal, update stale.
- Berhasil submit, berhasil update, file referensi tidak tersedia, link belum tersedia.

---

## 11. Arsitektur teknis website mandiri

### 11.1 Prinsip

Aplikasi dipindahkan dari model Google Apps Script + spreadsheet menuju website full-stack. Tampilan harus dapat diakses lewat browser, data konsisten dan tersimpan permanen, dan aturan bisnis tidak hanya berada di sisi frontend.

```mermaid
flowchart LR
 A[Pengaju tanpa login] --> B[Website Frontend]
 C[Admin login password] --> B
 B --> D[Backend API / Server]
 D --> E[Auth & RBAC]
 D --> F[(Satu database relasional)]
 D --> G[Storage referensi privat]
 D --> H[Audit log / monitoring]
 B --> I[Link hasil desain eksternal]
```

### 11.2 Rekomendasi stack (bukan keputusan final)

| Lapisan | Pilihan yang disarankan |
|---|---|
| Frontend | Next.js + TypeScript + React; styling Tailwind CSS atau CSS modular. |
| Backend | Server/API Next.js atau backend web setara, dengan service layer dan validasi schema. |
| Database | PostgreSQL dalam satu database. Supabase dapat menjadi opsi pengelolaan database/auth/storage. |
| Auth | Auth provider terkelola atau framework/library autentikasi terpelihara yang mendukung email/password. |
| Penyimpanan referensi | Private object storage, misalnya bucket Supabase Storage; kontrol akses di server. |
| Hosting | Vercel atau hosting full-stack lain yang cocok dengan stack final. |
| Link hasil | URL eksternal Canva, Google Drive, atau lokasi hasil yang dipilih admin. |
| Pengembangan | Git, migration database, environment variables, pengujian, staging, dan produksi. |

Stack tersebut rekomendasi untuk kemudahan implementasi, bukan kewajiban menggunakan merek tertentu. Pendekatan Laravel/MySQL atau stack lain dapat memenuhi spesifikasi selama fitur, RBAC, transaksi slot, dan keamanan dipenuhi. Website tidak membutuhkan Google Apps Script untuk berfungsi; Google Drive tetap boleh menjadi tujuan link desain, bukan dependensi database aplikasi.

### 11.3 Pemisahan tanggung jawab

- Frontend: UI, navigasi, state, tampilan role, validasi awal, preview file, komunikasi ke API.
- Backend: autentikasi, otorisasi, validasi final, aturan transisi, cek jadwal, pembatasan akses, sanitasi respons, transaksi.
- Database: menyimpan order, profil admin, kompartemen, pengaturan, audit, serta menjamin integritas data dan slot.
- Storage: file gambar referensi; database menyimpan metadata/object key, bukan isi base64 besar.
- Auth: kredensial, sesi, reset password, validasi identitas admin.
- External URL: link hasil desain dan poster; akses sebenarnya mengikuti izin file eksternal.

Contoh struktur source (fleksibel):

```text
src/
  app/
    (public)/mekraf/
    (public)/broadcast/
    (public)/cek-pengajuan/
    login/
    admin/mekraf/
    admin/broadcast/
    admin/super/
    api/
  components/
    layout/
    ui/
    design-orders/
    broadcast-orders/
    admin/
  server/
    auth/
    services/
    repositories/
    validation/
    storage/
  lib/
    time/
    constants/
database/
  migrations/
  seeds/
tests/
public/
  brand/
.env.example
README.md
```

Simpan branding di aset publik yang memang dimaksudkan untuk dipublikasikan; jangan memasukkan credential, backup database, file referensi privat atau environment production ke repository.

---

## 12. Rancangan database terpusat

Satu database logis untuk seluruh aplikasi. Modul Mekraf dan Broadcast menggunakan tabel berbeda, bukan dua database terpisah. Nama tabel/kolom berikut mempertahankan arti dari spreadsheet lama dan dapat diselaraskan dengan konvensi ORM. Tipe berikut menggunakan terminologi PostgreSQL; implementasi fisik dapat berbeda sepanjang semantiknya sama.

### 12.1 Tabel design_orders (asal: DESIGN_ORDERS)

| Kolom | Tipe | Keterangan |
|---|---|---|
| id_design | text / PK | ID unik DSG-; pertahankan ID data lama saat migrasi. |
| created_at | timestamptz | Waktu pengajuan dibuat. |
| nama | varchar(150) | Nama lengkap pengaju, privat. |
| nim | varchar(25) | NIM string; tidak unique karena satu NIM boleh banyak order. |
| kompartemen_id | FK master_kompartemen.id | Kompartemen yang dipilih. |
| kompartemen | varchar(150) | Snapshot nama kompartemen saat pengajuan. |
| nama_event | varchar(200) | Event/proker. |
| referensi_object_key | text nullable | Lokasi file privat di storage versi baru. |
| referensi_url | text nullable | Referensi legacy saat migrasi; jangan dikirim pada daftar publik. |
| deskripsi | text | Brief desain. |
| deadline | date | Batas pengerjaan, tanggal WIB. |
| status | enum/check | Pending / On Progress / Selesai. |
| hasil_design_url | text nullable | Wajib ada dan valid saat Selesai. |
| catatan_admin | text nullable | Catatan internal. |
| updated_by | FK users.id nullable | Admin terakhir yang melakukan update. |
| updated_at | timestamptz | Waktu pembaruan terakhir. |
| version | integer | Versi record untuk optimistic concurrency. |
| tracking_code_hash | text nullable | Opsional untuk kompatibilitas akses detail privat lama; tidak diperlukan bagi cek hasil via NIM. |

Constraint: status default Pending; NIM digit dan panjang valid; hasil URL wajib saat Selesai; FK dan aturan input diperiksa; index pada nim, status, deadline, created_at, serta pencarian event/nama sesuai kebutuhan.

### 12.2 Tabel bc_orders (asal: BC_ORDERS)

| Kolom | Tipe | Keterangan |
|---|---|---|
| id_bc | text / PK | ID unik BC-. |
| created_at | timestamptz | Waktu pengajuan. |
| nama_pengirim | varchar(150) | Nama lengkap pengirim, privat. |
| nama_event | varchar(200) | Nama event/proker. |
| jenis_bc | enum/check | Enam pilihan kategori. |
| tanggal_request | date | Tanggal yang diminta. |
| jam_request | time | Salah satu dari lima slot. |
| urgent | boolean | Ya = true, Tidak = false. |
| poster_url | text nullable | URL HTTPS poster. |
| isi_bc | text | Isi broadcast. |
| status | enum/check | Review / ACC / Reschedule / Published / Rejected. |
| tanggal_final | date nullable | Tanggal yang ditetapkan admin. |
| jam_final | time nullable | Jam final. |
| catatan_admin | text nullable | Alasan/update internal. |
| pesan_ke_pengaju | text nullable | Rekomendasi kolom tambahan jika alasan keputusan perlu ditampilkan ke pengaju. |
| published_at | timestamptz nullable | Timestamp ketika admin menandai sudah terkirim. |
| updated_by | FK users.id nullable | Admin terakhir. |
| updated_at | timestamptz | Waktu pembaruan. |
| version | integer | Versi pembaruan. |
| tracking_code_hash | text | Hash kode detail BC, bukan secret plaintext. |

Constraint:
- Default Review. Tanggal/jam request selalu terisi; jam harus termasuk 09:00, 12:00, 15:00, 18:00, 20:30.
- Tanggal/jam final wajib untuk ACC, Reschedule, Published; kosong saat Review atau Rejected.
- ACC memiliki jadwal final sama dengan request; Reschedule berbeda dari request.
- Published memiliki published_at; tidak otomatis diset dari jam jadwal.
- Rejected dan Reschedule memerlukan alasan.
- Unik bersyarat (tanggal_final, jam_final) untuk status ACC/Reschedule/Published; gunakan partial unique index di PostgreSQL atau mekanisme transaksi yang setara.
- Index status, kombinasi jadwal final, created_at, dan pencarian nama/event.
- Aturan “masa depan” diperiksa saat pengajuan/keputusan, bukan constraint yang membuat data historis mendadak tidak valid saat waktu berlalu.

### 12.3 Tabel users (asal: USERS)

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid / PK | Identitas internal admin. |
| auth_user_id | uuid/text unique | Relasi identitas ke provider auth jika digunakan. |
| email | text unique (case-insensitive) | Email login admin. |
| nama | varchar(150) | Nama admin. |
| role | enum/check | ADMIN_MEKRAF / ADMIN_BC / SUPER_ADMIN. |
| active | boolean | Hak login aktif/nonaktif. |
| created_at | timestamptz | Dibuat. |
| updated_at | timestamptz | Diperbarui. |

Password dikelola oleh provider auth atau hash aman pada penyimpanan autentikasi terpisah; tidak disediakan kolom plaintext. Jangan expose tabel users ke role publik.

### 12.4 Tabel master_kompartemen

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | uuid/text PK | ID stabil. |
| nama_kompartemen | varchar(150) unique (case-insensitive) | Nama. |
| active | boolean | Hanya aktif ditampilkan di form baru. |
| created_at | timestamptz | Dibuat. |
| updated_at | timestamptz | Diperbarui. |

### 12.5 Tabel settings

| Kolom | Tipe | Keterangan |
|---|---|---|
| key | text PK | Nama pengaturan. |
| value | jsonb/text | Nilai konfigurasi. |
| updated_at | timestamptz | Waktu update. |
| updated_by | FK users.id nullable | Aktor update, jika ada. |

Contoh pengaturan awal: app_name, timezone=Asia/Jakarta, bc_time_slots (lima slot di atas), max_upload_mb=5, page_size=15. Pengaturan jam merupakan aturan inti; jangan buat perubahan bebas melalui UI yang dapat merusak histori. Untuk versi awal, slot dapat dipertahankan sebagai konfigurasi server tervalidasi. Jika ke depan editor pengaturan disediakan, wajib Super Admin dan audit. Header/branding bukan tempat menyimpan credential. Environment variables/secret manager digunakan untuk rahasia.

### 12.6 Tabel activity_log

| Kolom | Tipe | Keterangan |
|---|---|---|
| id_log | uuid/text PK | ID log unik. |
| timestamp | timestamptz | Waktu kejadian. |
| actor_user_id | FK users.id nullable | Admin pelaku, null jika kejadian sistem. |
| email_admin | text nullable | Snapshot email aktor untuk histori. |
| module | text | DESIGN/BROADCAST/USERS/MASTER/SETTINGS/AUTH. |
| order_id | text nullable | ID order/target dari sistem lama jika ada. |
| action | text | Jenis tindakan. |
| old_value | jsonb nullable | Nilai sebelum perubahan yang aman untuk dicatat. |
| new_value | jsonb nullable | Nilai sesudah perubahan yang aman untuk dicatat. |

Index timestamp dan kombinasi module/target. Tidak perlu menyimpan ulang seluruh isi data pribadi. Kebutuhan audit privasi, ekspor dan masa retensi ditentukan organisasi.

### 12.7 Relasi data

```mermaid
erDiagram
 MASTER_KOMPARTEMEN ||--o{ DESIGN_ORDERS : digunakan
 USERS o|--o{ DESIGN_ORDERS : memperbarui
 USERS o|--o{ BC_ORDERS : memperbarui
 USERS o|--o{ ACTIVITY_LOG : melakukan
 USERS o|--o{ SETTINGS : mengubah
 MASTER_KOMPARTEMEN {
   string id PK
   string nama_kompartemen
   boolean active
 }
 DESIGN_ORDERS {
   string id_design PK
   string kompartemen_id FK
   string nim
   string nama_event
   date deadline
   string status
   string hasil_design_url
 }
 BC_ORDERS {
   string id_bc PK
   string nama_event
   date tanggal_request
   string jam_request
   date tanggal_final
   string jam_final
   string status
 }
 USERS {
   string id PK
   string email
   string role
   boolean active
 }
 ACTIVITY_LOG {
   string id_log PK
   string actor_user_id FK
   string module
   string action
 }
 SETTINGS {
   string key PK
   string value
 }
```

Catatan: pengaju tidak memiliki tabel akun wajib. Nama/NIM tercatat per pengajuan sesuai kebutuhan. Bila satu NIM mengajukan berkali-kali, record tetap terpisah. Asset referensi tersimpan pada storage privat. Jika kelak perlu beberapa file per order, tambahkan tabel order_attachments, bukan menggabungkan banyak file dalam satu string; versi ini satu referensi gambar opsional.

---

## 13. Kontrak backend / API (rancangan)

API berikut bersifat referensi implementasi, nama route boleh disesuaikan. Endpoint publik mengembalikan hanya proyeksi data yang telah difilter. Endpoint admin memerlukan autentikasi dan izin role pada server.

| Method dan endpoint | Akses | Fungsi |
|---|---|---|
| GET /api/public/meta | Publik | Kompartemen aktif, jenis BC, slot, tanggal WIB, batas upload. |
| GET /api/public/mekraf | Publik | Statistik dan daftar publik; query, status, page. |
| POST /api/public/mekraf | Publik | Buat pengajuan Mekraf, multipart upload referensi opsional. |
| POST /api/public/mekraf/lookup | Publik | Cari order dengan NIM exact dan tampilkan status/link hasil yang boleh dibagikan. |
| GET /api/public/broadcast | Publik | Statistik, daftar/antrean, filter, pagination. |
| POST /api/public/broadcast | Publik | Buat pengajuan BC; server set Review. |
| POST /api/public/broadcast/track | Publik | Detail terbatas berdasarkan ID + kode tracking. |
| POST /api/auth/login | Publik | Login email/password; rate limit. |
| POST /api/auth/logout | Admin | Akhiri sesi. |
| GET /api/auth/session | Sesuai sesi | Info nama, role, status sesi tanpa informasi credential. |
| POST /api/auth/reset/request | Terbatas | Permintaan/proses reset password (opsional sesuai provider). |
| GET /api/admin/mekraf | Mekraf/Super | Daftar internal. |
| GET /api/admin/mekraf/:id | Mekraf/Super | Detail internal design. |
| GET /api/admin/mekraf/:id/reference | Mekraf/Super | Preview/unduh referensi dengan izin. |
| PATCH /api/admin/mekraf/:id | Mekraf/Super | Transisi status, link, catatan, version. |
| GET /api/admin/broadcast | BC/Super | Review, queue, history. |
| GET /api/admin/broadcast/:id | BC/Super | Detail BC internal. |
| PATCH /api/admin/broadcast/:id | BC/Super | ACC/reschedule/reject/published, jadwal, catatan, version. |
| GET /api/admin/super/overview | Super | Ringkasan gabungan. |
| GET/POST /api/admin/super/users | Super | Daftar/buat akun. |
| PATCH /api/admin/super/users/:id | Super | Update role/profil/aktif. |
| POST /api/admin/super/users/:id/reset | Super | Jalankan prosedur reset/set password. |
| GET/POST /api/admin/super/kompartemen | Super | Daftar/tambah master. |
| PATCH /api/admin/super/kompartemen/:id | Super | Edit/aktivasi master. |
| GET /api/admin/super/activity | Super | Riwayat aktivitas paginated. |

Saran: pencarian NIM pada daftar umum menggunakan request body/prosedur yang tidak memasukkan NIM ke URL atau access log jika memungkinkan; bila menggunakan GET karena kebutuhan filter, pastikan log/referrer disanitasi. Endpoint lookup/track dibatasi rate dan tidak di-cache secara publik.

### 13.1 Contoh format respons

Respons pengajuan Mekraf sukses (ilustrasi):
```json
{
  "success": true,
  "data": {
    "id": "DSG-contoh-id",
    "status": "Pending"
  },
  "message": "Pengajuan berhasil dikirim."
}
```

Respons lookup design selesai (ilustrasi):
```json
{
  "success": true,
  "data": [
    {
      "id": "DSG-contoh-id",
      "event": "Seminar Kewirausahaan",
      "deadline": "2026-12-24",
      "status": "Selesai",
      "hasil_design_url": "https://example.com/hasil-desain"
    }
  ]
}
```

Contoh error slot:
```json
{
  "success": false,
  "code": "SLOT_CONFLICT",
  "message": "Slot sudah terisi. Silakan pilih tanggal atau jam lain."
}
```

Contoh status HTTP: 200 sukses baca/update, 201 dibuat, 400 input tidak valid, 401 tidak login, 403 role tidak diizinkan, 404 target tidak ditemukan, 409 konflik jadwal atau record berubah, 413 upload terlalu besar, 429 rate limit, 500 error server dengan pesan umum. Jangan mengirim stack trace atau credential ke client.

---

## 14. Aturan bisnis lintas sistem, keamanan dan privasi

### 14.1 Integritas dan validasi

- Server menghasilkan ID dan status awal; tolak upaya pengaju mengatur role, status Selesai, jadwal final, published_at atau updated_by.
- Validasi panjang string dan karakter sesuai field, trim whitespace, cek kompartemen masih aktif, kategori/status sesuai enum.
- Link HTTPS harus diparse dan divalidasi; tolak javascript:, data:, atau struktur URL yang mencurigakan. Simpan URL sebagai data; jangan menjalankan markup atau mengambil URL arbitrary dari server untuk preview.
- Simpan teks pengguna sebagai teks, render aman untuk mencegah injeksi HTML/skrip.
- Validasi file dari ukuran aktual, MIME serta signature format; idealnya proses decode/re-encode gambar dengan batas dimensi, tanpa metadata yang tidak diperlukan. Jangan menerima arsip, executable, HTML, atau SVG sebagai referensi order.
- Gunakan ID file buatan server, private bucket dan akses objek per order. Signed URL jika dipakai harus berumur pendek dan hanya diminta oleh admin berizin.
- Gunakan parameterized queries/ORM, validasi di backend, dan kebijakan akses database/storage yang sesuai. Jangan expose secret/service key ke frontend.
- Transaksi untuk update order, pemeriksaan slot, log; partial unique index atau constraint setara menangani konflik paralel. Update error tidak boleh membuat audit palsu.
- Gunakan version/updated_at untuk mencegah dua admin menimpa data stale. Jika berbeda, server memberikan konflik dan UI meminta muat ulang.
- Idempotency key untuk pengajuan dapat mencegah duplikasi dari double click, timeout, dan retry.
- Tanggal/jam aktivitas disimpan sebagai timestamp berzona waktu (UTC untuk penyimpanan); tanggal event/deadline dan slot sebagai date/time yang dimaknai WIB. Server menetapkan waktu saat ini, bukan mengandalkan jam perangkat pengguna.

### 14.2 Privasi pengaju dan file

- Data nama, NIM, brief, isi BC, file referensi, dan catatan adalah data internal sesuai kewenangan.
- Dashboard publik hanya mengeluarkan nama tersamar, event, ID, status, deadline/jadwal yang relevan, jenis BC/urgent. Masking adalah pengurangan informasi, bukan jaminan anonimitas.
- Form memuat informasi bahwa nama event, status, dan jadwal tertentu dapat terlihat oleh pengunjung website, serta hasil desain ditemukan berdasarkan NIM.
- Cek NIM mengembalikan daftar event/status/link yang sesuai, bukan seluruh profil atau NIM lengkap. Batasi pencarian exact, rate limit, hasil paginated bila banyak.
- ID + kode tracking BC merupakan rahasia pengaju; buat kode acak kuat, simpan hash/validasi aman, bandingkan tanpa kebocoran informasi, dan jangan mencatatnya di log atau URL.
- Pisahkan catatan internal dan pesan keputusan yang memang ditujukan kepada pengaju.
- File hasil desain/poster adalah link eksternal. Admin/pemilik file harus mengatur izin penerima secara tepat agar bisa dibuka. Aplikasi tidak mempublikasikan sumber file secara otomatis.
- Tetapkan kebijakan retensi untuk order, file, audit, proses penghapusan sesuai kebutuhan organisasi, serta bagaimana permintaan koreksi data ditangani. Jangan menghapus materi historis sebelum memperoleh persetujuan pemilik.
- Gunakan HTTPS dan konfigurasi keamanan browser yang sesuai; pemantauan log tidak boleh merekam raw NIM, password, kode tracking, atau secret.

### 14.3 Anti-spam dan ketahanan

Pengajuan publik terbuka tanpa autentikasi sehingga perlu mitigasi abuse: rate limit per sumber request/identitas yang relevan, batas bersama jika diperlukan, honeypot, dan CAPTCHA jika penggunaan menunjukkan spam. Angka prototipe lama: batas submit bersama 100/hari dan 12/menit; lookup 60/menit dan 1.000/hari. Jadikan angka itu titik awal konfigurasi, bukan angka produksi wajib; batas bersama dapat berdampak pada pengaju sah dan perlu diuji.

Gunakan pagination pada server; validasi page/limit, batasi panjang query, tetapkan timeout, tangani network error. Simpan backup berkala database dan storage; uji restore. Catat error teknis terpisah dari log operasional dengan detail yang tidak sensitif.

---

## 15. Migrasi dari Google Apps Script dan Spreadsheet

### 15.1 Sumber lama

Database sebelumnya terdapat dalam satu spreadsheet dengan sheet DESIGN_ORDERS, BC_ORDERS, USERS, MASTER_KOMPARTEMEN, SETTINGS, ACTIVITY_LOG, serta PANDUAN sebagai dokumentasi. File referensi desain tersimpan di Google Drive. Website lama menggunakan Apps Script/HTML.

Tujuan migrasi bukan sekadar membuat dashboard baru kosong, tetapi memindahkan data bisnis yang masih dibutuhkan serta menjaga ID order, status, histori, dan ketepatan jadwal.

### 15.2 Mapping

| Data lama | Target website |
|---|---|
| DESIGN_ORDERS | design_orders |
| BC_ORDERS | bc_orders |
| USERS | users + akun pada auth provider |
| MASTER_KOMPARTEMEN | master_kompartemen |
| SETTINGS | settings / konfigurasi server yang tervalidasi |
| ACTIVITY_LOG | activity_log |
| PANDUAN | Dokumentasi, bukan tabel operasional. |
| Google Drive file referensi | Private object storage atau akses legacy terbatas saat transisi. |
| Logo ARTHAKARSA | Aset publik branding khusus. |
| Link hasil desain/poster | Pertahankan URL yang ada dan periksa izin akses. |

Spreadsheet/database dan folder foto lama tidak perlu dibagikan kepada semua pengaju. ID dan kredensial sumber lama hanya ada di konfigurasi migrasi terbatas, tidak dimasukkan ke dokumen publik/repository.

### 15.3 Langkah migrasi

1. Backup spreadsheet, kode Apps Script, file referensi, serta daftar admin.
2. Siapkan staging website, database kosong dengan skema/migration, auth, dan private storage.
3. Ekspor sheet sebagai CSV UTF-8 per tabel atau baca melalui proses ekspor yang diotorisasi. Spreadsheet lama tetap utuh.
4. Normalisasi data: ID, header, email unik, NIM sebagai string dengan nol di depan, tanggal/jam WIB, active true/false, urgent Ya/Tidak, status/kategori.
5. Impor master kompartemen; cocokkan pengajuan lama ke ID kompartemen serta snapshot nama. Flag data tanpa pasangan untuk review.
6. Impor akun admin dan role; buat auth user serta tautan penetapan password. Jangan pindahkan password/OTP plaintext atau sesi lama.
7. Impor design orders dengan ID dan timestamp lama. Pindahkan gambar secara privat, catat object key dan verifikasi bahwa gambar yang diambil benar-benar terkait order. Jika file hilang/tidak dapat diakses, tandai referensi belum tersedia untuk pemeriksaan, jangan mengarang link.
8. Impor BC orders, pisahkan request/final, cek status dan duplikasi slot sebelum mengaktifkan constraint. Koreksi konflik bersama pengelola, jangan mengubah waktu secara diam-diam.
9. Jika kode tracking BC lama harus tetap berlaku, transformasikan secara aman menjadi hash pada migrasi tanpa menampilkan kode. Apabila tidak bisa dipindahkan dengan aman, rancang proses reissue yang terotorisasi. Cek hasil NIM Mekraf tidak bergantung pada kode tracking lama.
10. Impor pengaturan dan audit yang relevan dengan penyaringan data sensitif. Jika aktor admin lama tidak aktif, pertahankan snapshot tanpa menghidupkan kembali akun.
11. Cocokkan total data per kategori/status, sample record, NIM berawalan nol, deadline, slot final, gambar referensi, dan link hasil.
12. Uji workflow dan role pada staging memakai akun uji.
13. Jadwalkan cutover: hentikan penulisan pada sistem lama sementara, sinkronkan data terakhir, verifikasi, arahkan pengguna ke website baru, dan simpan sistem lama sebagai arsip privat.
14. Siapkan rollback jika ditemukan masalah pascadeploy. Jangan hapus data asli hanya karena migrasi awal terlihat berhasil.

Apabila organisasi ingin mulai dari database kosong, keputusan ini harus dinyatakan secara eksplisit; jangan membuang pengajuan lama tanpa persetujuan.

---

## 16. Kriteria penerimaan dan checklist pengujian

Dokumen ini merupakan target implementasi. Checklist berikut bukan klaim bahwa website baru telah dibuat atau diuji. Setiap skenario harus benar-benar dijalankan developer sebelum penggunaan publik.

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| P-01 | Buka root website tanpa login | Dashboard Mekraf tampil langsung; kedua menu publik bisa digunakan. |
| P-02 | Cari nama/event/NIM yang sesuai | Data yang cocok tampil; NIM dicari exact, tidak dikirim balik. |
| P-03 | Cari data yang tidak ada / filter status | Empty state jelas, filter dapat direset. |
| P-04 | Data melebihi 15 baris | Pagination dan statistik konsisten; pencarian memuat ulang halaman pertama. |
| D-01 | Submit desain lengkap tanpa referensi | Order tercatat Pending, modal tutup, centang sukses, dashboard refresh. |
| D-02 | Submit desain dengan gambar valid ≤ 5 MB | Order dan referensi tersimpan; admin berizin dapat melihat foto. |
| D-03 | NIM salah, deadline lewat, kompartemen nonaktif, gambar salah/terlalu besar | Ditolak dengan error yang spesifik, tidak ada order/file yatim. |
| D-04 | Admin ubah Pending → On Progress | Status dashboard berubah konsisten, log tercatat. |
| D-05 | Admin memilih Selesai tanpa link/tidak valid | Server menolak. |
| D-06 | Admin menyimpan Selesai dengan URL valid | Cek NIM menampilkan URL aktual yang bisa diklik, bukan kode tracking. |
| D-07 | Satu NIM mempunyai tiga order, termasuk dua sedang diproses | Ketiga order tampil; URL hanya pada yang Selesai. |
| D-08 | Pengunjung atau Admin BC mencoba endpoint foto/detail internal | Ditolak tanpa membocorkan data. |
| D-09 | Admin mengubah link desain pada status Selesai | Link terkini tampil dan riwayat perubahan tercatat. |
| B-01 | Submit BC valid | Status Review; belum ada jadwal final; modal tutup dan sukses. |
| B-02 | Pilih jam selain lima slot atau jadwal lampau | Server menolak. |
| B-03 | ACC slot kosong dan masa depan | Jadwal final identik dengan request, masuk antrean. |
| B-04 | Dua admin bersamaan ACC slot yang sama | Maksimal satu sukses; lainnya menerima konflik slot. |
| B-05 | Reschedule BC | Alasan wajib; jadwal baru muncul, jadwal lama tetap tersimpan, tidak perlu ACC pengaju. |
| B-06 | Antrean berisi jadwal dari beberapa hari dan jam | Diurutkan berdasarkan tanggal + jam final, urgent tidak otomatis menyela. |
| B-07 | Reschedule ulang order | Slot lama bebas, slot baru terkunci, log tersimpan. |
| B-08 | Reject total dengan alasan | Status Rejected dan tidak ada slot antrean. |
| B-09 | Waktu publish terlewat tanpa dikirim | Tetap dalam antrean dengan indikator terlambat, tidak otomatis Published. |
| B-10 | Admin sudah mengirim BC, menandai Published | Status Published, timestamp aktual, slot tidak bisa digunakan ulang. |
| B-11 | Pengaju memasukkan ID + kode tracking yang salah | Detail privat tidak bocor. |
| A-01 | Login menggunakan email/password sah bagi masing-masing role | Menu/redirect sesuai role. |
| A-02 | Login akun nonaktif atau password salah | Akses ditolak dengan pesan umum. |
| A-03 | Admin Mekraf mencoba API BC; Admin BC mencoba API Mekraf | Server menolak, bukan hanya menyembunyikan menu. |
| A-04 | Pengunjung akses URL Super Admin | Akses tidak diberikan. |
| A-05 | Role diubah/deaktivasi akun saat sesi berjalan | Hak lama tidak berlaku pada request berikutnya. |
| A-06 | Logout / sesi habis | Route admin terkunci kembali. |
| S-01 | Super Admin tambah/edit admin | Email unik; role/aktif sesuai data; audit tercatat. |
| S-02 | Super Admin menurunkan role/nonaktif sendiri atau Super Admin aktif terakhir | Ditolak. |
| S-03 | Kompartemen dinonaktifkan | Hilang dari dropdown pengajuan baru; histori tetap utuh. |
| S-04 | Audit aktivitas | Aktor, modul, waktu, tindakan tersedia; tidak mengandung credential/secret. |
| U-01 | Tampilan desktop, tablet, HP | Header dua bagian, tabel responsif, tidak overflow halaman, tombol terjangkau. |
| U-02 | Submit pada jaringan lambat / timeout / klik ganda | Loading jelas, tidak sukses palsu atau order ganda, input dipertahankan ketika gagal. |
| U-03 | Modal keyboard/reduced motion | Fokus dan penutupan bekerja; animasi disesuaikan. |
| U-04 | Dua admin mengedit record yang sudah berubah | Konflik version, pengguna diminta reload. |
| U-05 | Input HTML/script pada nama/brief, URL berbahaya | Ditolak/diperlakukan sebagai teks; tidak dieksekusi. |
| M-01 | Migrasi data dengan NIM nol di depan, status, jadwal, link | Data target sama secara semantik dengan sumber. |
| M-02 | Restore backup database dan storage staging | Record dan referensi yang dibutuhkan dapat dipulihkan. |

Checklist deploy:
- [ ] DB migrations dan seed master selesai; minimal satu Super Admin aktif.
- [ ] Auth provider dan session security dikonfigurasi; tidak ada akun demo/default di produksi.
- [ ] Database dan storage private; akses publik hanya melalui endpoint yang telah difilter.
- [ ] URL hasil desain dan poster uji bisa diakses oleh target pengguna yang dimaksud.
- [ ] Semua validasi, transisi, role, konflik slot dan pencarian NIM diuji.
- [ ] Rate limit, anti-abuse dan logging aman tersedia.
- [ ] Website responsif dan popup animasi ceklis bekerja.
- [ ] Backup, rencana migrasi/rollback, favicon/logo, dan domain/HTTPS siap.
- [ ] Pemilik organisasi menyetujui aturan visibilitas publik dan kebijakan penyimpanan data.

---

## 17. Tahapan pengembangan yang disarankan

| Tahap | Hasil kerja |
|---|---|
| 1. Fondasi | Tentukan stack/hosting, struktur proyek, skema DB, auth, master kompartemen, konfigurasi logo. |
| 2. UI publik | Header/navbar, dashboard kedua modul, komponen tabel/filter/modal, design tokens, responsive states. |
| 3. Order Mekraf | API submit, private upload, dashboard, cek NIM, admin status + link. |
| 4. Order Broadcast | API submit, review, ACC, reschedule, rejection, constraint slot, antrean, published. |
| 5. Login & role | Email/password, RBAC server, sesi/logout, admin dashboard berbeda, reset kredensial. Fondasi auth dilakukan sejak tahap 1 sebelum endpoint admin dibuka. |
| 6. Super Admin | Overview, akun, master kompartemen, activity log, perlindungan akses terakhir. |
| 7. Hardening | Validasi, rate limit, anti-spam, idempotency, keamanan file, tes integrasi/role/transaksi. |
| 8. Migrasi & rilis | Backup, impor data uji, rekonsiliasi, UAT, deploy, cutover, pemantauan. |

Urutan ini fleksibel, tetapi backend dan keamanan tidak boleh ditunda hingga aplikasi publik tanpa pembatasan. Gunakan data dummy pada staging, bukan data pengaju asli dalam demo publik.

---

## 18. Keputusan yang masih perlu dikonfirmasi sebelum website produksi

Hal-hal berikut belum menghalangi perancangan dan prototyping; developer dapat menggunakan default yang telah dijelaskan tanpa mengarang data organisasi nyata.

| Topik | Default/rencana |
|---|---|
| Stack dan biaya hosting | Next.js + PostgreSQL + private storage + auth terkelola sebagai rekomendasi, final menyesuaikan kebutuhan. |
| Logo file asli dan aset branding | Gunakan logo ARTHAKARSA yang akurat; file gambar publik tersendiri. Desain font/radius mengikuti design system sebelumnya. |
| Nama kompartemen | Ambil daftar aktual dari master lama. |
| Daftar akun admin | Tentukan email masing-masing role dan Super Admin pertama. Password disetel secara aman. |
| Kebutuhan NIM untuk BC | BC tidak memakai NIM sesuai form awal. Detail BC memakai ID + tracking; ubah hanya jika diminta kemudian. |
| Visibilitas publik | Nama tersamar + event/status/jadwal; cek hasil Mekraf dengan NIM; organisasi perlu menyetujui batas privasinya. |
| Hasil desain sensitif | Tetapkan izin akses file eksternal, serta apakah sebagian order perlu verifikasi identitas tambahan. |
| Prosedur koreksi status final | V3 default menjaga status terminal dan tidak mundur, selain revisi link/catatan desain. Koreksi luar biasa memerlukan prosedur khusus yang diaudit. |
| Slot dan urgensi | Lima jam tetap, 1 BC per slot, urgent hanya badge; dapat ditinjau organisasi di masa depan. |
| Retensi dan migrasi | Tentukan periode simpan order, referensi dan log, kebijakan file hilang, serta apakah seluruh histori dipindahkan. |
| Reset password | Usulan alur reset/invite aman; tentukan penyedia dan proses admin yang bertanggung jawab. |
| Domain dan akses | Domain website final serta kebijakan apakah dashboard bisa diakses siapa saja atau dibatasi jaringan/komunitas tanpa mewajibkan login pengaju. |

---

## 19. Ringkasan requirement inti untuk developer

Saat website selesai, alur inti yang wajib dapat dijalankan adalah:

**Pengaju Mekraf:** buka website → lihat dashboard → Tambah Pengajuan → isi identitas, NIM, kompartemen, event, referensi opsional dan brief → kirim → modal tertutup dan popup centang sukses → muncul Pending → monitor dashboard → setelah Selesai masukkan NIM → lihat link asli hasil desain dan buka.

**Admin Mekraf:** masuk email/password → dashboard internal Mekraf → buka detail/preview referensi → ubah Pending ke On Progress → masukkan link hasil saat memilih Selesai → simpan → link tersedia bagi pengaju lewat cek NIM.

**Pengaju BC:** buka dashboard Broadcast → Tambah Pengajuan → nama, event, jenis, tanggal, slot, urgent, link poster bila ada, isi BC → kirim → Review → monitor jadwal final. Jika admin menyesuaikan jadwal, pengaju melihat jadwal baru sebagai jadwal final tanpa ACC ulang.

**Admin BC:** login → review pesan → ACC jadwal awal bila kosong atau tetapkan jadwal pengganti → order masuk antrean kronologis → kirim secara manual ke grup → Tandai Published. Jangan membolehkan dua order menggunakan satu slot final.

**Super Admin:** login → akses kedua modul → kelola akun aktif/role, kompartemen, dan lihat audit aktivitas. Seluruh aksi dilindungi server.

**Standar umum:** satu website responsif, satu database pusat, dua modul, tiga role admin, pengaju tanpa login, UI maroon-cream dengan navbar horizontal terpisah, pencarian/filter, tombol Tambah Pengajuan di kanan atas tabel, popup ceklis setelah submit, validasi backend, penyimpanan file privat, dan perubahan status yang konsisten.

---

## 20. Dasar penyusunan dokumen

Dokumen disusun berdasarkan kebutuhan yang disampaikan sepanjang pembahasan ARTHAKARSA Order System serta pemeriksaan README.md versi 2.0, DESIGN.md, dan ARTHAKARSA_BACKEND_V2.txt. Beberapa perubahan terakhir dari pengguna mengesampingkan mekanisme lama, khususnya:
- Website mandiri menggantikan Google Apps Script sebagai perangkat utama.
- Cek hasil desain menggunakan NIM, bukan kode tracking.
- Link hasil desain ditampilkan sebagai URL asli yang dapat diklik.
- Login admin menggunakan email dan password, bukan OTP.
- Arahan visual mempertahankan navbar terpisah, dashboard langsung, dan animasi centang sukses.

Skema database baru, pemilihan stack, API, beberapa mekanisme keamanan, dan tahapan implementasi dituliskan sebagai rancangan teknis yang dapat digunakan pengembang. Tidak ada akses ke instalasi aktif, folder produksi, atau perubahan data produksi yang dilakukan dalam penyusunan dokumen ini.

**Akhir dokumen.**
