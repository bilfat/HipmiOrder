# ARTHAKARSA — DESIGN SYSTEM & UI/UX SPECIFICATION

**Project:** ARTHAKARSA Order System  
**Version:** 3.0 — Standalone Website  
**Platform:** Next.js · TypeScript · Tailwind CSS · Framer Motion · Lucide React  
**Style:** Modern Editorial Dashboard · Warm Maroon · Selective Liquid Glass  
**Primary language:** Bahasa Indonesia  
**Companion document:** ARTHAKARSA_Order_System_Spesifikasi_Aplikasi.md

> Dokumen ini adalah acuan desain dan implementasi frontend website ARTHAKARSA. Seluruh halaman, komponen, animasi, spacing, warna, dan perilaku interaksi harus mengikuti spesifikasi ini. Aturan bisnis serta hak akses tetap mengikuti dokumen spesifikasi aplikasi. Ini merupakan rancangan, bukan klaim bahwa UI sudah diimplementasikan.

---

## 1. Design direction

Bangun website operasional yang terasa modern, elegan, clean, ringan, dan profesional. Identitas ARTHAKARSA harus menjadi fokus tanpa mengurangi keterbacaan tabel dan kemudahan mengajukan order.

Arah visual mengikuti desain ARTHAKARSA sebelumnya: inspirasi dari website HIPMI Central (https://hipmicentral.vercel.app/) dan referensi navbar terpisah yang pernah diberikan pengguna. Warna maroon-cream dipertahankan; navbar berbentuk floating glass capsule dan bar navigasi terpisah. Jangan membuat salinan pixel-identik dari situs lain atau mengklaim sudah mengidentifikasi font aslinya. Gunakan desain ARTHAKARSA sebagai identitas mandiri.

### 1.1 Prinsip utama

- **Dashboard first.** Website terbuka langsung ke dashboard Order Mekraf, tanpa landing page, hero besar, ilustrasi dekoratif, maupun tombol yang menghalangi pekerjaan utama.
- **Compact typography.** Font kecil-menengah namun nyaman dibaca. Jangan menggunakan judul 48–72 px untuk halaman operasional.
- **Table-first design.** Dashboard seluruh pengaju menggunakan tabel sungguhan yang responsif, termasuk di HP. Jangan mengganti tabel menjadi kumpulan card per order secara default.
- **Floating two-part navigation.** Header branding dan menu modul adalah dua permukaan terpisah, bukan sidebar admin besar atau satu navbar panjang.
- **Glass with purpose.** Liquid Glass diterapkan selektif pada navbar, menu mengambang, dan detail tertentu. Tabel dan konten penting tetap solid agar terbaca.
- **Meaningful motion.** Framer Motion digunakan untuk pergantian tab, modal, indikator aktif, icon feedback, success checkmark, dan micro-interaction. Tidak ada gerakan terus-menerus yang mengalihkan perhatian.
- **Functional UI.** Hanya tampilkan teks/ikon/tombol yang membantu navigasi atau pekerjaan. Hindari badge filler, label dekoratif, statistik palsu, grafik tanpa tujuan, dan penjelasan yang mengulang judul.
- **Consistent system.** Public, Admin Mekraf, Admin Broadcast, dan Super Admin menggunakan header, warna, tipografi, komponen, dan bahasa interaksi yang sama.

### 1.2 Visual references

- Editorial modern dengan warm paper background, soft border, maroon accents, dan detail gold yang sangat halus.
- Liquid Glass: permukaan semi-transparan, blur latar, hairline highlight, inner sheen dan kedalaman bayangan. Bukan sekadar gradient neon atau glassmorphism biru.
- Icon system: Lucide React (outline, geometris, rounded stroke), tidak menggunakan emoji sebagai ikon operasional.
- Branding: logo ARTHAKARSA milik organisasi sebagai aset visual utama; hindari stock imagery dalam dashboard.

---

## 2. Frontend stack dan struktur implementasi

| Lapisan | Teknologi | Pedoman |
|---|---|---|
| Framework | Next.js App Router | Layout bersama, halaman publik dan admin terpisah, data server yang sesuai. |
| Language | TypeScript | Props, tipe status, row data, dan response API terstruktur. |
| Styling | Tailwind CSS + CSS variables | Gunakan semantic design tokens; hindari hex dan ukuran acak berulang di komponen. |
| Motion | Framer Motion (`framer-motion`) | Komponen animasi client, layout transition, presence, reduced motion. |
| Icons | lucide-react | Satu set ikon konsisten. |
| Fonts | Poppins + Playfair Display melalui next/font | Poppins untuk UI, Playfair Display untuk brand/heading editorial pilihan. |
| Accessible primitives | Radix UI/shadcn-style primitives (opsional) | Dialog, popover, select, tooltip, focus management; restyle sesuai tokens. |
| Table | TanStack Table (opsional) atau native semantic table | Filter/pagination server-side, responsif, tidak menggandakan HTML tabel. |
| Data | API/backend + PostgreSQL/Supabase | Semua aksi nyata, bukan hard-coded dummy data; akses admin diverifikasi server. |
| Images | Next.js Image / asset lokal | Logo lokal dan preview referensi melalui akses terotorisasi. |

Rekomendasi dependensi (sesuaikan versi kompatibel saat instalasi; tidak mengunci versi tertentu):

```bash
npm install framer-motion lucide-react
```

Jika memilih primitive UI atau TanStack Table, tambahkan hanya paket yang benar-benar diperlukan. Jangan menambahkan library animasi kedua untuk fungsi yang sudah ditangani Framer Motion. Hindari seluruh dashboard menjadi Client Component hanya untuk animasi; tempatkan komponen interaktif sebagai client boundary kecil.

### 2.1 Contoh struktur frontend

```text
src/
  app/
    layout.tsx
    globals.css
    (public)/
      page.tsx
      mekraf/page.tsx
      broadcast/page.tsx
      cek-pengajuan/page.tsx
      login/page.tsx
    admin/
      layout.tsx
      mekraf/page.tsx
      broadcast/page.tsx
      super/
        page.tsx
        users/page.tsx
        kompartemen/page.tsx
        activity/page.tsx
  components/
    layout/
      app-shell.tsx
      brand-header.tsx
      module-navigation.tsx
      page-container.tsx
    ui/
      button.tsx
      glass-surface.tsx
      badge.tsx
      stat-card.tsx
      responsive-table.tsx
      pagination.tsx
      search-input.tsx
      filter-select.tsx
      modal.tsx
      confirmation-dialog.tsx
      success-dialog.tsx
      skeleton.tsx
      empty-state.tsx
      error-state.tsx
      toast.tsx
    forms/
      design-order-form.tsx
      broadcast-order-form.tsx
      login-form.tsx
    orders/
      design-table.tsx
      broadcast-table.tsx
      schedule-display.tsx
      design-result-link.tsx
      order-lookup.tsx
    admin/
      design-detail.tsx
      design-status-editor.tsx
      broadcast-detail.tsx
      broadcast-schedule-editor.tsx
      admin-account-form.tsx
      compartment-form.tsx
    motion/
      motion-provider.tsx
      animated-page.tsx
      animated-stat-card.tsx
      active-pill.tsx
      success-checkmark.tsx
  lib/
    design-tokens.ts
    motion.ts
    formatters.ts
    status.ts
public/
  brand/
    arthakarsa-logo.webp
```

Nama file dan route dapat diselaraskan dengan struktur proyek sebenarnya. Login admin menggunakan email/password, bukan form pemilihan role. Menu role disusun dari sesi yang sah; route/API tetap dilindungi di backend.

---

## 3. Design tokens

### 3.1 Brand palette

| Token | Hex | Fungsi |
|---|---|---|
| brand-primary | #461923 | Maroon utama: tombol, tab aktif, highlight branding |
| brand-deep | #321018 | Hover, active, ikon/teks kuat |
| brand-soft | #F0E5E7 | Tint maroon untuk hover/selected |
| brand-gold | #B89A65 | Aksen logo, garis highlight, detail visual terbatas |
| background | #F7F4EF | Background cream website |
| surface | #FFFDF9 | Panel dan card utama |
| surface-raised | #FFFFFF | Modal, dropdown, tabel |
| surface-muted | #F2EDE7 | Header tabel dan hover ringan |
| border | #E6DFD6 | Hairline divider |
| border-strong | #D1C5BD | Border input/focus state |
| text | #292524 | Teks utama |
| text-muted | #746C67 | Teks sekunder |
| focus | #8F4657 | Focus ring yang jelas |

Warna gold tidak digunakan untuk teks kecil pada background terang. Warna status harus memiliki label teks, bukan hanya titik warna. Uji kontras pada layar nyata, terutama di atas glass.

### 3.2 Semantic status palette

| Status | Background | Text / icon | Icon Lucide |
|---|---|---|---|
| Pending | #FFF1CE | #81520D | Clock3 |
| On Progress | #E5EFFC | #234F90 | LoaderCircle / CircleDashed |
| Selesai | #E7F4E9 | #22673B | CircleCheck |
| Review | #FFF1CE | #81520D | ClipboardCheck |
| ACC | #E7F4E9 | #22673B | Check |
| Reschedule | #FBEAD6 | #884914 | CalendarClock |
| Published | #E7F4E9 | #22673B | Send |
| Rejected | #FCE7E7 | #9B292B | CircleX |
| Urgent | #FCE7E7 | #9B292B | TriangleAlert |
| Nonaktif | #EEEAE6 | #625C56 | CircleMinus |

Untuk data internal pertahankan value status sesuai PRD: Pending, On Progress, Selesai, Review, ACC, Reschedule, Published, Rejected. Pada tampilan publik dapat menggunakan label lebih komunikatif (misal Review → “Menunggu Review”; Reschedule → “Jadwal Disesuaikan”; Published → “Sudah Dipublikasikan”). Jangan mengubah arti status atau mencampurkan Reschedule dengan Rejected.

### 3.3 Typography — compact, readable

Poppins untuk antarmuka dengan weight 400, 500, 600, 700. Playfair Display sebagai aksen editorial pada nama brand atau judul halaman; tidak digunakan pada tabel, form, angka statistik, dan label tombol.

| Elemen | Desktop | Mobile | Weight / line-height |
|---|---:|---:|---|
| Brand ARTHAKARSA | 16–18 px | 14–16 px | 600–700 / 1.2 |
| Page title | 27–29 px | 23–25 px | 600 / 1.25 |
| Panel heading | 16–17 px | 15–16 px | 600 / 1.4 |
| Modal heading | 19–21 px | 18–19 px | 600 / 1.35 |
| Stat value | 25–28 px | 22–25 px | 600 / 1.2, tabular |
| Stat label | 12–13 px | 12 px | 500 / 1.4 |
| Body | 14 px | 14 px | 400 / 1.55 |
| Table header | 12 px | 12 px | 600 / 1.4 |
| Table cell | 13 px | 13 px | 400–500 / 1.5 |
| Form label | 13 px | 13 px | 500–600 / 1.4 |
| Form input | 14 px | 16 px | 400 / 1.5 |
| Button | 13 px | 13–14 px | 500–600 / 1.4 |
| Status badge | 11–12 px | 11–12 px | 500 / 1.3 |
| Hint / helper | 12 px | 12 px | 400 / 1.5 |

Ukuran di atas adalah target desain, bukan alasan mengunci zoom atau memotong teks. Gunakan rem di CSS, dukung zoom browser. Input HP 16 px untuk kenyamanan pengisian dan mengurangi zoom otomatis pada sejumlah browser. Jangan menjadikan teks penting kurang dari 12 px selain label badge yang singkat. Format angka statistik dan jam menggunakan tabular numerals bila tersedia.

### 3.4 Spacing dan radius

Grid 4/8 px.

| Token | Nilai |
|---|---|
| space-1 | 4 px |
| space-2 | 8 px |
| space-3 | 12 px |
| space-4 | 16 px |
| space-5 | 20 px |
| space-6 | 24 px |
| space-8 | 32 px |
| radius-pill | 999 px |
| radius-input | 12–14 px |
| radius-button | 13 px |
| radius-stat | 21 px |
| radius-panel | 24 px |
| radius-modal | 26–28 px |
| table row | min. 52–56 px; tinggi fleksibel untuk konten wrap |
| Control regular | min. 40–42 px desktop; target 44 px HP |

### 3.5 Shadow, depth, dan CSS token contoh

```css
:root {
  --brand: #461923;
  --brand-deep: #321018;
  --brand-soft: #F0E5E7;
  --gold: #B89A65;
  --background: #F7F4EF;
  --surface: #FFFDF9;
  --surface-raised: #FFFFFF;
  --surface-muted: #F2EDE7;
  --border: #E6DFD6;
  --border-strong: #D1C5BD;
  --text: #292524;
  --muted: #746C67;
  --focus: #8F4657;
  --radius-control: 13px;
  --radius-stat: 21px;
  --radius-panel: 24px;
  --radius-modal: 28px;
  --radius-pill: 999px;
  --shadow-card: 0 3px 12px rgb(50 16 24 / 0.035);
  --shadow-float: 0 8px 28px rgb(50 16 24 / 0.08);
  --shadow-modal: 0 20px 64px rgb(50 16 24 / 0.16);
}

body {
  background: var(--background);
  color: var(--text);
  font-size: 0.875rem;
  line-height: 1.55;
}
```

Gunakan border dan surface tone sebagai pemisah utama sebelum shadow. Jangan membingkai setiap field dengan shadow tebal.

---

## 4. Overall layout & responsive system

### 4.1 App shell

- Background cream #F7F4EF; area sangat halus di belakang navbar dapat diberi radial glow maroon/gold dengan opacity rendah, hanya jika mendukung efek material. Tidak perlu gambar background.
- Container maksimal 1280 px, centered.
- Desktop gutter 24–32 px; tablet 20–24 px; HP 12–16 px.
- Navbar top floating dengan jarak 12–20 px dari viewport, diikuti modul nav terpisah dengan gap 8–12 px.
- Konten mulai 24 px setelah nav; tidak ada bagian hero tinggi.
- Header sticky menghindari konten tertutup: gunakan sticky wrapper dengan ruang natural, bukan fixed overlay tanpa offset.
- Panel statistik diikuti tabel, dengan gap 20–24 px desktop atau 14–16 px HP.
- Footer minimal hanya bila diperlukan untuk identitas/kontak; bukan area promosi yang memakan ruang.

### 4.2 Breakpoints

| Lebar viewport | Header / navbar | Statistik | Tabel |
|---|---|---|---|
| 1280 px ke atas | Brand, CTA kanan, dua bar lengkap | 4 kolom | Semua kolom jika cukup |
| 1024–1279 px | Sama, spacing sedikit rapat | 4 kolom | Fit atau internal horizontal scroll |
| 768–1023 px | Brand dan CTA, menu geser bila perlu | 2–4 kolom sesuai lebar | Scroll dalam panel |
| 480–767 px | Header kompak, aksi dengan icon+label singkat | 2 × 2 | Tabel semantik scroll horizontal tetap |
| 320–479 px | Brand pendek tetap terlihat, aksi compact | 2 kolom jika muat, 1 jika perlu | Tabel scroll internal, tanpa overflow body |

Mobile tidak berarti menghilangkan informasi. Kolom dan tombol tetap dapat dijangkau melalui scrolling horizontal. Pertahankan navigasi tabel dari keyboard dan screen reader. Teks dapat wrap tanpa clipping.

---

## 5. Navbar — split floating Liquid Glass

Ini salah satu ciri utama desain. Jangan ubah menjadi sidebar atau navbar satu bar.

### 5.1 Bar A: Brand Header

Bentuk capsule terpisah:

```text
╭───────────────────────────────────────────────────────────────────────╮
│ [logo] ARTHAKARSA                               [⌕ Cek Pengajuan] [↪ Masuk] │
│        Order System                                                   │
╰───────────────────────────────────────────────────────────────────────╯
```

- Height natural sekitar 58–64 px desktop, 52–58 px mobile, dapat bertambah jika zoom/teks wrap.
- Radius 999 px dengan material glass.
- Logo asli ukuran 32–38 px desktop, 28–32 px HP. Gunakan object-contain, jangan crop atau distorsi.
- Nama brand di kiri, “Order System” sebagai baris kecil apabila brand tidak cukup menjelaskan aplikasi.
- Di kanan: Cek Pengajuan (ikon Search/ScanSearch) dan Masuk Admin (LogIn). Saat login, tampilkan identitas admin singkat/role bila ruang cukup serta Keluar (LogOut).
- CTA cek berupa secondary/ghost glass yang jelas; Masuk Admin primer maroon solid. Tidak memerlukan tombol akun yang tidak berfungsi.

### 5.2 Bar B: Module Navigation

Bar kedua berada **di bawah** header, dengan jarak visual nyata dan surface tersendiri.

```text
╭────────────────────────────────────────────────────────╮
│ [ Palette  Order Mekraf ]  [ Megaphone Order Broadcast ] │
╰────────────────────────────────────────────────────────╯
```

Setelah login, tambahkan menu sesuai role:

| Role | Menu |
|---|---|
| Publik | Order Mekraf · Order Broadcast |
| ADMIN_MEKRAF | Order Mekraf · Order Broadcast · Admin Mekraf |
| ADMIN_BC | Order Mekraf · Order Broadcast · Admin Broadcast |
| SUPER_ADMIN | Order Mekraf · Order Broadcast · Admin Mekraf · Admin Broadcast · Super Admin |

- Default: menu aktif Order Mekraf.
- Active state: floating maroon capsule dengan label putih, ikon putih, dan bayangan tipis.
- Inactive: teks gelap, ikon muted, hover tint maroon lembut.
- Tinggi item 40–44 px; padding horizontal 14–18 px, gap icon 7–8 px.
- Gunakan shared layout animation Framer Motion `layoutId` untuk pill yang berpindah halus antara item. Jangan animasikan lebar seluruh layout atau scroll page.
- Active state ditentukan route, bukan state lokal yang salah ketika browser back/forward.
- Nav HP scroll horizontal, scrollbar tidak mencolok namun overflow dapat diketahui; item tidak shrink. Otomatis pastikan tab aktif terlihat (tanpa memaksa scroll global).
- Gunakan `nav`, link Next.js, aria-current="page", dan fokus keyboard. Jika menu menyempit, pertahankan label penting atau accessible name yang jelas. Admin tabs tetap berdasarkan hak akses.

### 5.3 Liquid Glass material

Glass tidak berarti semua card transparan. Utamanya:
- Header branding dan module navigation.
- Popover filter / menu account tertentu.
- Badge overlay kecil pada gambar preview atau floating dialog chrome bila keterbacaan terjaga.

Tabel, form input, isi dialog, statistik, dan background text-heavy tetap opaque/near-opaque. Efek blur tidak diaplikasikan berkali-kali pada nested elements.

Contoh CSS material:

```css
.glass-surface {
  position: relative;
  isolation: isolate;
  background: rgba(255, 253, 249, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.78);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.94),
    0 1px 2px rgba(50, 16, 24, 0.04),
    0 8px 24px rgba(50, 16, 24, 0.075);
  border-radius: var(--radius-pill);
}

@supports (backdrop-filter: blur(16px)) {
  .glass-surface {
    background: linear-gradient(
      155deg,
      rgba(255, 255, 255, 0.84),
      rgba(255, 253, 249, 0.62)
    );
    backdrop-filter: blur(18px) saturate(125%);
  }
}

.glass-surface::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(
    140deg, rgba(255,255,255,.55), transparent 45%,
    rgba(184,154,101,.07)
  );
}

@media (prefers-reduced-transparency: reduce) {
  .glass-surface {
    background: var(--surface);
    backdrop-filter: none;
  }
}
```

Fallback solid harus bekerja jika blur tidak tersedia, perangkat melambat, atau mode aksesibilitas menginginkan transparansi rendah. Pertimbangkan pilihan solid manual bila diperlukan. Jangan menggunakan efek distorsi/refraction berat atau blur pada seluruh layar saat scrolling. Tujuan liquid glass adalah highlight, lapisan, dan visual material elegan, bukan simulasi kaca fisik.

---

## 6. Dashboard pengaju — public UI

### 6.1 Common composition

```text
[Brand glass header]
[Module glass navigation]

Order Mekraf
[Total Pengajuan] [Pending] [On Progress] [Selesai]

╭─────────────────────────────────────────────────────────────────────╮
│ Daftar Pengajuan                           [+ Tambah Pengajuan]     │
│ [ Search nama, NIM, atau event... ]    [ Filter status ▾ ] [Refresh] │
│ ─────────────────────────────────────────────────────────────────── │
│ ID       Pengaju       Event         Deadline      Status     Aksi  │
│ DSG-...  Rina A.       Open Rec      24 Des        Pending     ...  │
│ DSG-...  Dedi K.       Seminar       25 Des        Selesai     ...  │
│                                                                     │
│ Menampilkan 1–15 dari 32                 [‹] [1] [2] [3] [›]       │
╰─────────────────────────────────────────────────────────────────────╯
```

Data di wireframe hanya ilustrasi visual, bukan data produksi. Jangan memasukkan contoh nama atau jumlah seolah merupakan record asli.

Judul halaman tidak perlu tagline besar. Statistik adalah empat card compact:
- Label kecil, angka besar secukupnya, ikon 18–20 px dalam tinted square 36–40 px.
- Tidak ada tambahan status “+12%” atau chart mini jika tidak ada data dan kebutuhan nyata.
- Angka berasal dari respons server; skeleton saat loading, bukan angka 0 sementara.
- Jika card dapat mengatur filter, tampilkan interaksi dan focus yang nyata. Jika hanya informasi, jangan membuatnya tampak seperti tombol.

### 6.2 Order Mekraf

Kartu statistik: Total Pengajuan, Pending, On Progress, Selesai.

Kolom tabel publik:
1. ID Pengajuan (ID boleh disingkat visual; nilai penuh dapat disalin).
2. Nama Pengaju (tersamarkan).
3. Nama Event/Proker.
4. Deadline (tanggal Indonesia).
5. Status (badge).
6. Aksi (Cek Hasil dengan ikon ExternalLink/ScanSearch).

Search: nama, event, ID, atau NIM exact. Pencarian NIM ditangani server dan tidak menampilkan NIM lengkap kembali. Klik aksi Cek Hasil membuka flow pencarian NIM, bukan link hasil tanpa verifikasi pencarian yang diminta.

### 6.3 Order Broadcast

Kartu statistik: Total Pengajuan, Review, Antrean, Published.

```text
 Order Broadcast
 [Total Pengajuan] [Review] [Antrean] [Published]

 Daftar Pengajuan                               [+ Tambah Pengajuan]
 [Cari nama pengirim atau event...] [Semua status ▾]
 ┌──────┬────────┬─────────┬───────┬────────────┬────────────┬────────┐
 │ ID   │Pengirim│Event    │Jenis  │Jadwal awal │Jadwal final│ Status │
 │ BC…  │Rina A. │Oprec    │Oprec  │22 Des 09.00│22 Des 12.00│ Jadwal │
 │      │        │         │Urgent │ (dicoret) │     WIB    │Disesu. │
 └──────┴────────┴─────────┴───────┴────────────┴────────────┴────────┘
```

Kolom: ID, pengirim tersamar, event/proker, jenis broadcast, jadwal pengajuan, jadwal final, penanda Urgent, status. Bila lebar terbatas, Urgent dapat berupa badge kecil pada sel jenis tanpa menghilangkan informasi.

- Antrean ACC + Reschedule tampil paling atas berdasarkan tanggal dan jam final terdekat.
- Review tidak memiliki jadwal final: tampilkan “Belum ditetapkan”, bukan jadwal usulan seolah final.
- ACC: highlight jadwal final yang sama dengan jadwal usulan.
- Reschedule: jadwal awal ditampilkan dicoret, label “Jadwal awal”, lalu jadwal baru diberi penekanan maroon/semibold dengan label “Jadwal final”. Badge “Jadwal Disesuaikan”. Jangan meminta pengaju ACC ulang.
- Published: badge hijau, waktu aktual bila tersedia pada detail.
- Rejected: badge merah, jadwal final kosong, jangan tampilkan sebagai antrean.
- Urgent badge hanya indikator; tidak mengubah urutan otomatis.
- WIB eksplisit di jadwal. Gunakan format “22 Des 2026 · 12.00 WIB”.

### 6.4 Responsive table specification (wajib)

Gunakan elemen tabel semantik `table`, `thead`, `tbody`, `tr`, `th scope="col"`, `td`. Tabel berada dalam panel solid radius 24 px. Jangan membuat seluruh halaman melebar.

| Karakteristik | Spesifikasi |
|---|---|
| Wrapper | width: 100%, max-width: 100%, min-width: 0; overflow-x: auto |
| Mekraf publik | min-width sekitar 720–800 px |
| Broadcast publik | min-width sekitar 980–1080 px |
| Admin Mekraf | min-width sekitar 980 px |
| Admin Broadcast | min-width sekitar 1080–1180 px |
| Cell horizontal padding | 14–16 px desktop, 12 px HP |
| Row | 52–56 px min, bisa lebih tinggi untuk event atau jadwal wrap |
| Header | Surface-muted, text 12 px semibold, divider tipis |
| Hover row | Tint maroon sangat lembut; tidak mengubah layout |
| Sorting | Hanya tampilkan icon sort pada kolom yang benar-benar dapat diurutkan |
| Pagination | 15 baris default; hitungan, tombol sebelumnya/berikutnya, current page |
| Cell event | Min-width 160–200 px; wrap hingga 2 baris atau detail tersedia |
| ID | Tabular/monospace opsional, 12 px, salin ID penuh bila diperlukan |
| Jadwal | Satu/kedua baris konsisten, WIB tidak terpotong |
| Status | Badge nowrap atau wrap label yang panjang tanpa clipping |
| Aksi | Tombol bernama atau icon + tooltip dan aria-label |

```css
.table-scroller {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
}

.orders-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}
.orders-table--design { min-width: 760px; }
.orders-table--broadcast { min-width: 1040px; }

.orders-table th,
.orders-table td {
  padding: 12px 14px;
  text-align: left;
  vertical-align: middle;
  border-bottom: 1px solid var(--border);
}
.orders-table th { background: var(--surface-muted); }
.orders-table tbody tr:hover td {
  background: rgba(70, 25, 35, .025);
}
.orders-table .event-cell {
  min-width: 168px;
  max-width: 260px;
  overflow-wrap: anywhere;
}
```

- Optional sticky first identifying column (ID/nama) pada viewport dengan ruang memadai, menggunakan background opaque; jangan memakan sebagian besar layar HP. Sticky header hanya jika tabel memiliki vertical scroll yang disengaja, bukan sticky berganda yang menghalangi row.
- Aksi penting di kolom kanan dapat dicapai dengan scroll; di HP berikan petunjuk “Geser tabel untuk melihat kolom lainnya” hanya jika benar-benar overflow, bukan label permanen untuk semua pengguna.
- Tidak membuat mobile card per record sebagai fallback default: pengguna menginginkan tabel responsif.
- Toolbar desktop dalam satu bar atau dua bar sesuai lebar. HP: tombol Tambah Pengajuan tetap di kanan bagian judul jika muat, jika sempit menjadi full width di bawah judul; search full width; filter di bar berikutnya.
- Dropdown/popover tidak boleh terklip oleh `overflow-x: auto`; letakkan melalui portal jika diperlukan.
- Search debounce 250–350 ms, reset page ke 1. Pertahankan fokus search saat request. Pagination/filter harus menggunakan data server nyata.

---

## 7. Admin dashboard UI

Admin memakai layout yang sama dengan publik; perbedaan ada pada menu role, isi statistik, kolom internal, dan aksi. Hindari sidebar admin besar.

### 7.1 Admin Mekraf

- Heading “Admin Mekraf”. Statistik Total, Pending, On Progress, Selesai.
- Tabel lengkap: ID, nama lengkap, NIM, kompartemen, event, deadline, status, aksi.
- Pekerjaan aktif deadline terdekat; indikator overdue singkat bila belum selesai.
- Aksi **Lihat Detail** dan **Update Status** dapat digabung sebagai satu detail modal/drawer yang jelas.
- Detail menampilkan data pengaju, brief multiline, preview gambar referensi privat, deadline, status, catatan admin.
- Dropdown status mengikuti transisi yang diizinkan server. Saat Selesai dipilih, field Link Hasil Desain muncul dengan animasi expand yang ringan, label wajib, contoh input HTTPS.
- Tombol Simpan Perubahan di footer; toast sukses setelah server konfirmasi, lalu refresh record/statistik.
- Link hasil yang sudah ada dapat ditampilkan sebagai URL dan dibuka di tab baru. Deskripsi panjang dapat wrap, gambar menggunakan object-contain.

### 7.2 Admin Broadcast

- Heading “Admin Broadcast”. Statistik Total, Review, Antrean, Published.
- Gunakan tab section “Perlu Review”, “Antrean”, “Riwayat” di dalam panel dashboard, bukan mengganti navbar global.
- Detail mencakup isi BC utuh, poster link, jenis, urgent, tanggal/jam usulan, jadwal final, alasan, dan catatan.
- Aksi: ACC, Atur Ulang Jadwal, Tolak, Tandai Published; tersedia hanya pada status yang mengizinkan. Tombol Tolak adalah destructive secondary, tidak bersaing secara visual dengan aksi utama.
- ACC memakai jadwal awal dengan dialog konfirmasi singkat.
- Reschedule menampilkan tanggal, dropdown lima slot WIB, alasan wajib, perbandingan jadwal awal vs final. Konflik server menampilkan error inline, form tetap terbuka.
- Salin Isi Broadcast memakai ikon Copy berubah singkat menjadi Check ketika berhasil; tidak mengirim pesan otomatis.
- Tandai Published mengonfirmasi bahwa pesan telah dikirim manual. Jangan menampilkan Published hanya berdasarkan jam berjalan.
- Antrean dengan past due label “Jadwal terlewat” tetapi status tidak berubah otomatis.
- Riwayat dapat difilter Published/Rejected.

### 7.3 Super Admin

- Heading “Super Admin” dengan empat statistik gabungan: Total Mekraf, Total BC, Desain Belum Selesai, BC Menunggu Review.
- Konten: akses Kelola Akun, Kelola Kompartemen, Log Aktivitas melalui internal tabs atau route links yang konsisten.
- Akun admin: tabel dengan nama, email, role, aktif/nonaktif, aksi Edit/Reset Password/Aktifkan atau Nonaktifkan. Jangan menampilkan password, token, atau credentials.
- Kompartemen: tabel nama, status, aksi tambah/edit/aktivasi.
- Activity log: waktu WIB, admin, modul, aksi, ID target; filter/pagination. Detail log disaring dari data sensitif.
- Tampilkan konfirmasi pada deaktivasi dan perubahan role. Akun sendiri/Super Admin terakhir tidak bisa dinonaktifkan atau diturunkan role (server sebagai sumber aturan).

---

## 8. Forms, dialogs, and lookup

### 8.1 Shared modal

| Elemen | Pedoman |
|---|---|
| Width | 620–700 px untuk form; 440–480 px untuk login/success; 720–820 px detail panjang |
| Radius | 26–28 px |
| Header | Judul 19–21 px, tombol X di kanan; tidak ada subjudul berulang |
| Body | Padding 20–24 px, gap 16 px; scroll jika panjang |
| Footer | Cancel + primary action, sticky di dalam dialog jika konten scroll |
| Overlay | Maroon/deep neutral transparan (sekitar 22–30%), blur 2–4 px opsional |
| Mobile | Bottom/full-height dialog dengan margin 8–12 px atau fullscreen; safe area dan keyboard diperhitungkan |
| Accessibility | Focus trap, ESC jika aman, close label, focus restoration, aria-modal, dialog title |

Saat form belum disimpan dan sudah diubah, konfirmasi sebelum menutup bila berpotensi kehilangan data. Jangan menutup dialog ketika request masih berjalan kecuali alur pembatalan tersedia. Error server tetap mempertahankan isi form.

### 8.2 Form order Mekraf

- Judul “Tambah Pengajuan Desain”.
- Nama pengaju + NIM (2 kolom desktop, 1 kolom HP).
- Kompartemen + Deadline.
- Nama event/proker.
- Foto referensi (opsional; JPG/PNG/WEBP maksimal 5 MB).
- Brief/deskripsi (textarea, min tinggi 112 px).
- Tombol Batal + Kirim Pengajuan.
- Field label selalu terlihat, placeholder contoh bukan pengganti label.
- Upload box border dashed ringan, ikon ImagePlus/UploadCloud, teks format/ukuran, preview thumbnail dan hapus/ganti. Referensi privat, jangan menampilkan storage key.
- Deadline date picker mengikuti WIB. Validasi NIM digit tanpa menghilangkan nol di depan.

### 8.3 Form order Broadcast

- Nama pengirim.
- Nama proker/event.
- Jenis BC dropdown.
- Tanggal publish + jam publish (09.00, 12.00, 15.00, 18.00, 20.30 WIB).
- Apakah mendesak? segmented radio Ya/Tidak.
- Link poster event (opsional).
- Isi broadcast textarea.
- Tombol Batal + Kirim Pengajuan.
- Date/time yang sudah lewat tidak boleh dipilih; server juga memvalidasi.
- Jangan menambah NIM pada form BC tanpa keputusan perubahan PRD.

### 8.4 Cek Pengajuan / hasil desain (NIM)

Lookup dialog dengan tab Mekraf dan Broadcast:
- Mekraf: satu input NIM, tombol Cari Pengajuan, daftar beberapa order yang cocok, event, deadline, status dan URL hasil jika Selesai.
- BC: input ID pengajuan dan kode tracking sesuai spesifikasi BC, hasil status serta jadwal awal/final.
- Untuk desain Selesai, tampilkan URL aktual yang diberikan admin sebagai teks link clickable, wrap dengan `overflow-wrap:anywhere`, ikon ExternalLink, opsi Salin Link. Membuka tab baru dengan rel="noopener noreferrer". Jangan menyembunyikan URL di balik tombol saja.
- Pending/On Progress: tampilkan label proses dan informasi bahwa link belum tersedia.
- NIM hanya untuk pencarian dan bukan autentikasi; jangan tampilkan foto/brief atau NIM lengkap di hasil publik.
- Empty state: “Tidak ada pengajuan dengan NIM tersebut.” Gunakan ikon SearchX sederhana.
- Loading skeleton menjaga tinggi area hasil.

### 8.5 Login

Modal/halaman compact tanpa hero besar, dengan logo/heading “Masuk Admin”, field Email, Password, show/hide icon Eye/EyeOff, tombol Masuk, error umum, dan Lupa Password hanya jika flow tersedia. Setelah login, route sesuai role. Pengaju tidak pernah dipaksa login.

---

## 9. Component system

| Component | Visual dan behavior |
|---|---|
| PrimaryButton | Background brand maroon, teks putih, radius 13 px, icon + label, hover deep maroon, press scale 0.98 |
| SecondaryButton | Surface paper, border tipis, text brand/text, hover tint |
| GhostButton | Transparent, hanya surface hover, focus ring tetap jelas |
| DangerButton | Merah muted/outline untuk menolak/nonaktif; gunakan solid hanya konfirmasi destructive |
| IconButton | 40–44 px target, icon 18 px, tooltip/aria-label, tidak hanya emoji |
| Input/Select | Solid surface, border, min height 42 px, focus ring brand; error border dan pesan |
| Textarea | Padding 12–14 px, resize vertical, 112–160 px min-height sesuai kebutuhan |
| SearchInput | Search icon kiri, clear icon kanan jika ada isi, request debounce |
| Badge | Pill semantic background+text, icon 12–14 px, padding 4–8 px vertikal/horizontal proporsional |
| StatCard | Solid paper, border tipis, radius 21 px, shadow ringan, icon tinted |
| GlassSurface | Hanya navbar/menu/overlay yang sesuai; tidak nested blur |
| DataTable | Solid, semantik, overflow internal, pagination server-side |
| Dialog | Rounded modal, focus trap, motion sederhana, overlay |
| SuccessDialog | Ceklis stroke animation, pesan, ID order, tombol Selesai |
| Toast | Informasi sukses/error nonblocking, short copy, tidak menghilangkan error form penting |
| Skeleton | Neutral cream shimmer pendek atau static pada reduced motion |
| EmptyState | Ikon 26–32 px, judul 14–16 px, CTA yang relevan |
| ErrorState | Pesan jelas dan tombol Coba Lagi |
| ScheduleDisplay | Label jadwal awal/final, WIB, wrap, status decision |
| LinkResult | URL clickable/wrap, copy action, ExternalLink icon |

Komponen jangan menggunakan ukuran dan warna inline acak. Variants dan states menggunakan props yang bertipe (size, variant, disabled, loading, error, status).

---

## 10. Modern icon system — Lucide React

Gunakan satu set ikon kontemporer dengan stroke rounded yang konsisten. Tidak menggunakan emoji, ikon 3D acak, atau campuran banyak pack.

| Context | Icon |
|---|---|
| Menu Order Mekraf | Palette |
| Menu Order Broadcast | Megaphone |
| Admin Mekraf | PencilRuler |
| Admin Broadcast | CalendarClock |
| Super Admin | ShieldCheck |
| Cek Pengajuan | ScanSearch / Search |
| Masuk/Keluar | LogIn / LogOut |
| Tambah Pengajuan | Plus |
| Total pengajuan | Layers / ClipboardList |
| Pending | Clock3 |
| On Progress | CircleDashed |
| Selesai | CircleCheck |
| Review | ClipboardCheck |
| Antrean | CalendarClock |
| Published | Send |
| Urgent | TriangleAlert |
| Filter | SlidersHorizontal |
| Date picker | CalendarDays |
| Search kosong | SearchX |
| Detail | Eye / FileText |
| Update | Pencil |
| Salin | Copy → Check |
| Buka URL | ExternalLink |
| Upload | ImagePlus / UploadCloud |
| Refresh | RefreshCw |
| Previous/next | ChevronLeft / ChevronRight |
| User management | Users |
| Kompartemen | Building2 |
| Activity log | History |
| Modal close | X |
| Error | AlertCircle |

Ukuran umum 16–18 px pada button/nav; 18–20 px pada icon button/stat; 12–14 px badge; 24–32 px empty state. Stroke sekitar 1.75–2.0 sesuai ketebalan font. Pada icon-only action, tooltip dan aria-label wajib. Ikon dekoratif diberi aria-hidden.

Motion ikon hanya ketika relevan:
- Plus: geser/rotasi kecil maksimal sekitar 12° selama hover tombol (bukan rotasi tanpa henti).
- Arrow external: translate 2 px diagonal saat hover/focus.
- Copy: swap icon Check dengan fade/scale singkat jika copy sungguh berhasil.
- Refresh: spin saat menunggu request, berhenti setelah selesai.
- Chevron: rotate 180° pada dropdown terbuka.
- Status On Progress: statis; bukan spinner terus-menerus pada semua data.

---

## 11. Framer Motion — motion design specification

### 11.1 Motion goals

Animasi harus terasa halus, ringan, dan memiliki tujuan: menunjukkan pergantian konteks, memberi feedback, membantu orientasi, dan membuat aksi berhasil terasa memuaskan. Jangan membuat loading artifisial atau menunda akses data hanya untuk animasi. Hindari animasi setiap cell tabel/row besar, parallax berat, cursor trail, dan loop dekoratif.

### 11.2 Timing dan easing

| Motion token | Durasi | Penggunaan |
|---|---:|---|
| instant | 80–100 ms | Press / small feedback |
| fast | 140–160 ms | Hover, icon swap, badge |
| normal | 180–220 ms | Dropdown/modal exit, fade |
| medium | 240–300 ms | Page enter, modal entry, schedule reveal |
| success | 500–700 ms total | Stroke centang + scale/pulse halus |

- Ease out untuk elemen masuk: [0.22, 1, 0.36, 1].
- Ease in/standard untuk elemen keluar: [0.4, 0, 1, 1] / [0.2, 0, 0, 1].
- Spring untuk active pill: stiffness sekitar 420, damping sekitar 34, mass 0.75; tuning sesuai visual aktual.
- Hover lift max 2 px; scale press 0.98–0.99. Jangan memperbesar card sampai menyentuh elemen lain.
- Entrance stagger hanya untuk 4 stat cards dan area konten awal; gap 30–45 ms. Tidak untuk ratusan row.
- `prefers-reduced-motion`: hilangkan transform, stagger/loop, dan gunakan fade sangat singkat atau instant. Fungsi tetap sama.

### 11.3 Motion choreography

| Interaction | Animation |
|---|---|
| Initial load | Navbar dan content appear dengan fade; statistik masuk ringan (y 5–8 px). |
| Switching module | Active pill meluncur mengikuti menu baru; konten fade/y 4 px; header tetap mounted. |
| Hover card actionable | Lift 1–2 px + shadow halus. Non-interactive card tidak berpura-pura clickable. |
| Hover/press button | Tint/scale; icon micro-movement sesuai aksi. |
| Dropdown | Opacity 0→1, y −4→0, scale .98→1. |
| Add request modal | Overlay fade, panel opacity 0→1, scale .97→1, y 10→0. |
| Modal close | Reverse fade/scale pendek, focus kembali ke trigger atau dialog sukses. |
| Conditional field | Link hasil atau field reschedule reveal via opacity dan layout ringan. |
| Table updates | Fade ringan area yang berubah; anchor/scroll tidak berpindah tanpa alasan. |
| Copy link/content | Swap Copy→Check dengan AnimatePresence, label feedback, reset setelah 1–2 detik. |
| Status update | Badge crossfade dan statistik update setelah server success. |
| Success submission | Form close → success dialog pop → ring + stroke checkmark → text/ID fade. |

Jangan memakai entrance animation penuh saat user sedang mengetik search. Header tidak remount pada setiap navigasi. Animasi tidak boleh menghalangi keyboard interaction, atau menyisakan invisible focusable elements.

### 11.4 Shared motion utilities (contoh)

```tsx
// src/lib/motion.ts
import type { Variants } from "framer-motion";

export const easeOut = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1, y: 0,
    transition: { duration: 0.24, ease: easeOut },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.14 },
  },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97, y: 10 },
  show: {
    opacity: 1, scale: 1, y: 0,
    transition: { duration: 0.25, ease: easeOut },
  },
  exit: {
    opacity: 0, scale: 0.985, y: 4,
    transition: { duration: 0.16 },
  },
};

export const statGroup: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};
```

Contoh provider di client boundary:

```tsx
"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

export function AppMotion({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
    </MotionConfig>
  );
}
```

MotionConfig saja bukan alasan mengabaikan reduced motion. Gunakan `useReducedMotion()` pada animasi custom stroke, loop, shimmer, dan timing yang memerlukan alternatif nonanimasi.

### 11.5 Active pill animation

Gunakan shared layout ID pada satu set navigasi yang tetap mounted. Jangan membuat ID yang sama antara navbar modul dan tab di dashboard admin (namespace berbeda).

```tsx
"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon };
type ModuleNavProps = { items: Item[]; activeHref: string };

export function ModuleNavigation({ items, activeHref }: ModuleNavProps) {
  const reduce = useReducedMotion();

  return (
    <nav aria-label="Navigasi modul" className="glass-surface p-1.5">
      <div className="flex min-w-0 gap-1 overflow-x-auto">
        {items.map(({ href, label, icon: Icon }) => {
          const active = activeHref === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                "relative isolate flex min-h-11 shrink-0 items-center " +
                "gap-2 rounded-full px-4 text-[13px] font-medium " +
                "focus-visible:outline focus-visible:outline-2 " +
                (active ? "text-white" : "text-stone-700")
              }
            >
              {active && (
                <motion.span
                  aria-hidden
                  layoutId="arthakarsa-module-pill"
                  transition={reduce ? { duration: 0 } : {
                    type: "spring",
                    stiffness: 420,
                    damping: 34,
                    mass: 0.75,
                  }}
                  className="absolute inset-0 -z-10 rounded-full bg-[#461923]"
                />
              )}
              <Icon size={17} aria-hidden />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
```

Contoh ini hanya pola visual Framer Motion; proyek sebenarnya memakai semantic token untuk background/fokus dan menyusun items berdasarkan sesi sah. Terus lindungi halaman dan API admin di server.

### 11.6 Signature animation — success checkmark

Ini interaksi yang paling penting sesuai kebutuhan sebelumnya.

Setelah submit:
1. Button menunjukkan loading dan tidak dapat diklik berulang.
2. Ketika server sukses, refresh/invalidate data daftar dan simpan informasi receipt ID.
3. Keluar dari modal form dengan animasi 160 ms.
4. Setelah modal form selesai exit, buka success modal. Jangan menumpuk dua focus trap.
5. Lingkaran sukses muncul dengan scale lembut, kemudian stroke checkmark digambar dari kiri ke kanan.
6. Ring/pulse sekali dengan opacity rendah, tidak berulang.
7. Tampilkan “Pengajuan berhasil dikirim”, ID pengajuan, dan informasi cek melalui NIM (Mekraf) atau status Review/ID+tracking (BC).
8. Tombol Selesai menutup dialog dan fokus kembali ke dashboard. Jangan auto-dismiss sebelum pengaju BC sempat menyalin kode tracking.
9. Jika request gagal, jangan pernah memainkan success animation; modal form tetap terbuka dengan error.

Contoh komponen checkmark menggunakan Framer Motion pada SVG ikon fungsional:

```tsx
"use client";

import { motion, useReducedMotion } from "framer-motion";

export function SuccessCheckmark() {
  const reduce = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      initial={reduce ? false : { scale: 0.84, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: reduce ? 0 : 0.25 }}
      className="relative grid size-20 place-items-center rounded-full bg-[#E7F4E9]"
    >
      <motion.svg
        viewBox="0 0 48 48"
        className="h-12 w-12"
        fill="none"
        stroke="#22673B"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.circle
          cx="24" cy="24" r="19"
          initial={reduce ? false : { pathLength: 0, opacity: 0.5 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: reduce ? 0 : 0.32 }}
        />
        <motion.path
          d="M15.5 24.5l5.5 5.5 11.5-12"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: reduce ? 0 : 0.32,
            delay: reduce ? 0 : 0.22,
          }}
        />
      </motion.svg>
    </motion.div>
  );
}
```

Success icon bersifat dekoratif karena pesan sukses berupa teks juga tersedia. Contoh SVG adalah ikon fungsional, bukan ilustrasi atau brand logo pengganti. Jangan menganggap snippet ini aplikasi utuh; integrasikan dengan accessible dialog dan response nyata.

---

## 12. UI states and feedback

| State | Visual | Behavior |
|---|---|---|
| Initial loading | Skeleton card 4 dan 5–7 row tabel | Tidak memalsukan statistik 0. |
| Refetch filter | Loading kecil di area tabel | Pertahankan input, layout dan focus. |
| Empty database | Icon ClipboardList, “Belum ada pengajuan” | CTA Tambah Pengajuan. |
| Empty search | Icon SearchX, “Pengajuan tidak ditemukan” | Reset filter / cek kata kunci. |
| Error fetch | Icon AlertCircle, pesan singkat | Tombol Coba Lagi. |
| Validation error | Field border merah + pesan yang jelas | Fokus field invalid pertama. |
| Submit pending | Button loading/disabled | Cegah double submit. |
| Submit success | Modal ceklis animasi | Refresh data dan receipt ID. |
| Admin success | Toast singkat, status berubah | Sesuai hasil backend. |
| Slot conflict | Inline error pada schedule modal | Pilih tanggal/jam lain tanpa kehilangan input. |
| Stale update | Alert “Data telah berubah. Muat ulang.” | Minta ambil ulang record. |
| Session expired | Notice dan login | Jangan lanjut tindakan internal. |
| Access denied | Pesan akses tidak diizinkan | Route aman/dashboard publik. |
| No image/link | Keterangan “Referensi belum tersedia” / “Desain sedang dikerjakan” | Jangan membuat URL/foto placeholder palsu. |

Toast muncul di area tidak menutup navbar atau tombol form; pesan error penting menetap sampai diperbaiki. Gunakan aria-live untuk perubahan ringkas, hindari mengumumkan seluruh tabel setiap refresh. Jika clipboard gagal, tampilkan pesan dan opsi salin manual.

---

## 13. Accessibility, performance & technical polish

### 13.1 Accessibility

- Uji kontras teks normal terhadap background, target WCAG AA sebagai desain.
- Gunakan heading hierarchy, semantic nav, buttons/links sesuai fungsi, label input dan description/error association.
- Semua interaksi dapat diakses dengan keyboard. Focus ring tidak dihapus; gunakan outline sekitar 2 px dengan offset jika diperlukan.
- Dialog menggunakan accessible primitive, focus trap, initial focus, scroll lock yang aman, restore focus. Pada animasi form→success jangan biarkan dua dialog aktif sekaligus.
- Target tap mobile 44 px bila memungkinkan; teks tidak terlalu kecil.
- Badge dan status mengandung kata, bukan hanya warna.
- Current navigation/selected filters memakai semantic state yang sesuai.
- Tabel tetap dapat dibaca oleh screen reader, dengan header dan scope. Area scroll diberi accessible name dan focus saat dibutuhkan.
- Reduced motion dan solid fallback tidak menghapus fungsi. Tidak mengunci user zoom.
- Error selalu tersedia sebagai teks; tooltip tidak menjadi satu-satunya penyampai informasi.

### 13.2 Performance

- Jangan mengimpor seluruh paket ikon; import ikon yang digunakan.
- Batasi komponen motion pada elemen yang perlu; prioritaskan transform dan opacity.
- Gunakan server rendering untuk data/markup yang sesuai, client boundary untuk form, dropdown, filter dan motion.
- Logo dikompresi, memiliki ukuran width/height stabil. Jangan memuat foto referensi pada list publik/admin sekaligus; ambil hanya saat detail dibuka oleh role berizin.
- Tidak memuat foto besar, video, illustration atau texture berat hanya untuk background dashboard.
- Liquid Glass dibatasi pada dua navbar utama dan permukaan kecil. Hindari filter blur animasi, nested blur, dan blur di banyak row.
- Skeleton berukuran mendekati konten nyata agar layout tidak meloncat.
- Pagination/filter di server, default 15 row, bukan memuat seluruh database ke browser.
- Cegah layout shift ketika submit dan perubahan status; gunakan column sizing sesuai data nyata.
- Test viewport 320/375/390/768/1024/1440 px, koneksi lambat, zoom 200%, dan perangkat dengan reduced motion.

### 13.3 Data display & privacy

UI mengikuti batas informasi dari PRD:
- Dashboard publik tidak menampilkan NIM lengkap, foto referensi, catatan admin privat, password, token atau kode tracking.
- Hasil desain lewat lookup NIM hanya menampilkan informasi yang diizinkan termasuk link setelah Selesai.
- Dashboard admin yang berbeda role tidak saling menerima payload privat yang bukan kewenangannya.
- Nama event, tanggal dan jam diformat Indonesia/WIB. Jangan menampilkan UTC langsung jika membingungkan.
- URL panjang wrap dan dapat disalin; link eksternal tidak membuat izin file otomatis terbuka.
- Gunakan skeleton dan empty state, bukan fake production data.

---

## 14. Visual acceptance checklist

Website baru dianggap memenuhi rancangan ini jika:

### Global
- [ ] Website menggunakan Next.js dan TypeScript; komponen desain konsisten.
- [ ] Header brand dan navbar modul berupa dua bar floating horizontal terpisah.
- [ ] Navbar memakai selective Liquid Glass yang terbaca, dengan solid fallback.
- [ ] Logo ARTHAKARSA asli/aset yang diberikan terpasang sesuai ukuran.
- [ ] Warna maroon, cream, paper, gold, border sesuai tokens.
- [ ] Poppins untuk UI, Playfair Display secara terbatas; page title compact, tabel tidak terlalu besar.
- [ ] Lucide React sebagai satu icon set konsisten.
- [ ] Tidak ada hero besar/sidebar permanen, filler badges, atau teks dekoratif tak perlu.
- [ ] Route aktif terlihat dengan maroon pill dan transisi lembut.
- [ ] Public dan admin terlihat satu keluarga visual.

### Public dashboard
- [ ] Dashboard Mekraf tampil langsung tanpa login.
- [ ] Dashboard Broadcast memiliki struktur visual sejalan.
- [ ] Keduanya memiliki empat stat cards, toolbar, search, filter, dan pagination.
- [ ] Tombol Tambah Pengajuan di kanan atas tabel desktop, tetap mudah dijangkau mobile.
- [ ] Dashboard pengaju tetap tabel responsive di HP, bukan daftar card pengganti tabel.
- [ ] Tidak ada horizontal overflow pada body di viewport 320 px; hanya scroll di tabel/nav yang ditujukan.
- [ ] Status dan tanggal/jam final terbaca; jadwal awal vs final BC Reschedule berbeda jelas.
- [ ] Cek hasil desain dengan NIM, URL hasil aktual clickable, status lain tidak menampilkan link.
- [ ] Data publik memperhatikan masking/akses sesuai PRD.

### Form dan admin
- [ ] Form memiliki label, validasi inline, loading, dan error feedback.
- [ ] Modal berhasil submit otomatis tertutup, dilanjutkan success dialog dengan animated checkmark.
- [ ] Kegagalan submit tidak menutup modal atau memainkan success animation.
- [ ] Admin status editor Mekraf menampilkan input link ketika Selesai.
- [ ] Admin BC bisa melihat review, antrean, riwayat, jadwal ulang dan konflik slot.
- [ ] Super Admin memiliki halaman akun/kompartemen/activity.
- [ ] Role menentukan menu, API dan akses internal tetap dilindungi.
- [ ] Login memakai email dan password; pengaju tanpa login.

### Motion dan kualitas
- [ ] Framer Motion digunakan untuk active pill, dialog, success checkmark dan micro-interaction nyata.
- [ ] Animasi tidak mengulang row tabel besar atau membuat UI lambat/tidak stabil.
- [ ] Reduced motion dihormati.
- [ ] Keyboard focus, dialog, accessible icon labels, contrast, wrapping URL, dan empty/error state diuji.
- [ ] Tampilan diuji di HP, tablet, desktop dan zoom; tidak ada clipping yang tidak diinginkan.
- [ ] Tidak ada tombol palsu, fake stats, atau placeholder yang disajikan sebagai hasil server.

---

## 15. Implementation notes & non-goals

### Wajib dipertahankan

1. Next.js + Framer Motion dan modern Lucide icons.
2. UI public dashboard memakai tabel responsif.
3. Navbar split/dua bagian dengan floating Liquid Glass.
4. Brand warna versi lama, tipografi compact.
5. Tombol Tambah Pengajuan, modal, success checkmark, cek NIM/URL hasil.
6. Shared design system untuk public, admin Mekraf, admin BC dan Super Admin.
7. Semua fitur nyata mengikuti PRD, bukan frontend mockup semata.

### Keputusan desain dalam dokumen ini

- Poppins/Playfair Display dipertahankan sebagai pilihan modern editorial dari design lama; font persis situs referensi belum diverifikasi.
- Liquid Glass dibatasi pada area yang tidak merusak keterbacaan; tabel/form tetap solid.
- Ukuran komponen, ruang antar elemen, dan breakpoint adalah target implementasi yang perlu diuji dengan data asli.
- TanStack Table, Radix/shadcn-style primitives, serta rincian efek spring adalah rekomendasi opsional. Jangan menambahkan dependensi jika native component memenuhi kebutuhan.
- Dark mode tidak diminta; default light cream. Dark mode dapat dirancang sebagai fitur terpisah dengan token lengkap.
- Dokumen tidak menyertakan logo asli atau aset referensi produksi. Gunakan file logo yang benar saat diberikan.
- Contoh kode merupakan acuan styling/motion, belum diuji sebagai proyek Next.js lengkap; versi dependency dan perilaku aktual perlu diverifikasi ketika implementasi.

**Design intent:** compact, clean, editorial, warm maroon, accessible, responsive, data-first, with distinctive but restrained motion and glass navigation.

