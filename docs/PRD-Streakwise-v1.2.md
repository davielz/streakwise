# PRD Streakwise (v1.2.0)

Dokumen ini adalah pembaruan dari v1.1.0, yang **sudah selesai dibangun dan dirilis**. Jangan membangun ulang aplikasi: baca kode yang ada lebih dulu, lalu kerjakan hanya perubahan v1.2.0.

| Tanda | Arti |
|---|---|
| **[Baru]** | Belum ada di v1.1.0 |
| **[Diubah]** | Sudah ada, perilaku atau tampilannya berubah |
| **[Usulan]** | Rincian yang belum diputuskan secara eksplisit. Ubah atau hapus bila tidak cocok |

Bagian tanpa tanda menjelaskan perilaku v1.1.0 yang harus tetap berjalan. Item **[Usulan]** dari PRD lama yang ternyata belum ada di aplikasi tidak perlu ditambahkan, kecuali diminta di dokumen ini.

---

## 1. Ringkasan

Streakwise adalah aplikasi habit tracker Android yang terinspirasi dari Atoms (Atomic Habits). Filosofinya: sedikit demi sedikit, lama-lama menjadi bukit.

### 1.1 Tujuan v1.2.0

- Mendukung habit yang diukur dengan angka dan satuan, bukan hanya Ya/Tidak.
- Habit Form lebih lengkap: waktu kebiasaan, pengingat, warna, dan ikon.
- Heatmap dan tombol check lebih proporsional dan informatif.
- Cadangan data dalam satu file arsip khusus Streakwise.

### 1.2 Daftar perubahan

| Kode | Jenis | Perubahan | Bagian |
|---|---|---|---|
| B1 | Diubah | Cadangan berupa file arsip `.streakwise` | 11 |
| H1 | Baru | Tipe habit hitungan | 6.2, 6.3 |
| H2 | Diubah | Waktu kebiasaan terpisah dari pengingat | 6.6 |
| H3 | Diubah | 18 warna habit | 6.4 |
| H4 | Diubah | 100 ikon dengan layar pemilih | 6.5 |
| O1 | Diubah | Heatmap Overview 6 bulan, sel lebih kecil | 5.2 |
| C1 | Baru | Heatmap bertingkat untuk habit hitungan | 4.7 |
| C2 | Diubah | Tombol check selalu berikon, plus/minus untuk hitungan | 4.5, 4.6 |

### 1.3 Di luar cakupan v1.2.0

- **App block (direncanakan V2).** Format cadangan disiapkan agar bisa menampungnya, tetapi tidak ada tabel, layar, atau logika app block yang dibuat sekarang.
- Check terpisah untuk tiap waktu kebiasaan.
- Fitur psikologi/Atomic Habits lain (belum diputuskan).
- Widget, timer fokus/Pomodoro, share habit.
- **[Usulan]** Kata sandi/enkripsi cadangan, cadangan otomatis, dan membuka file `.streakwise` langsung dari pengelola file.
- **[Usulan]** Akun, sinkronisasi cloud, dan iOS.

---

## 2. Tech Stack

| Kebutuhan | Teknologi |
|---|---|
| Bahasa | TypeScript (5.4 atau lebih baru) |
| Framework UI | React |
| Build tool | Vite |
| Komponen UI | Ionic React 9 (9.1 atau lebih baru), mode `md` |
| Navigasi | `@ionic/react-router` dengan React Router 6 |
| Bungkus Android | Capacitor 9 |
| Database | `@capacitor-community/sqlite` 9 (`jeep-sqlite` untuk browser) |
| State | Zustand |
| Tanggal | date-fns |
| Grafik | Recharts |
| Heatmap | SVG buatan sendiri |
| Ikon | Ionicons |
| Tombol back | `@capacitor/app` + event back milik Ionic |
| Pengingat | `@capacitor/local-notifications` |
| Splash / status bar | `@capacitor/splash-screen`, `SystemBars` |
| Ikon aplikasi | `@capacitor/assets` |
| Cadangan data | `@capacitor/filesystem`, `@capacitor/share` |
| Arsip ZIP **[Baru]** | `fflate` |
| Getar | `@capacitor/haptics` |
| Animasi | CSS, SVG, `createAnimation` Ionic |
| Testing | Vitest |

- Semua paket `@capacitor/*` harus satu versi mayor (9).
- Styling memakai CSS dan variabel tema Ionic. Tidak memakai Tailwind.
- Satu-satunya dependensi baru adalah `fflate` (JavaScript murni, tanpa kode native). Pastikan juga `@capacitor/filesystem` dan `@capacitor/share` sudah terpasang.

### 2.1 Lingkungan build

| Komponen | Ketentuan |
|---|---|
| Sistem | Ubuntu, laptop spesifikasi rendah |
| Node | 24 atau lebih baru (terpasang: 26) |
| JDK | 21 |
| Android SDK | `platforms;android-37.0`, build-tools 36.0.0, platform-tools |
| compileSdk / targetSdk | 37 |
| minSdk | 26 (Android 8.0) |
| Gradle | Wrapper proyek (`./gradlew`) |
| Uji perangkat | HP asli lewat USB, tanpa emulator |

- **Dilarang memasang NDK atau CMake.** Jika ada yang memintanya, berhenti dan tanyakan.
- Tanpa Android Studio.
- Hemat memori: `org.gradle.jvmargs=-Xmx2048m`, `org.gradle.workers.max=2`, `org.gradle.parallel=false`.

### 2.2 Bahasa antarmuka

- Seluruh antarmuka berbahasa Indonesia. Nama milestone tetap bahasa Inggris.
- Label baru: **Tipe**, **Ya/Tidak**, **Hitungan**, **Target harian**, **Satuan**, **Cara check**, **Tambah 1**, **Input total**, **Waktu kebiasaan**, **Pengingat**, **Ingatkan**, **Ekspor cadangan**, **Impor cadangan**.

---

## 3. Navigasi

### 3.1 Top bar dan bottom bar

- Top bar: logo dan nama di kiri; tambah habit, arsip, pengaturan di kanan.
- Bottom bar: Kebiasaan (awal), Progres, Blokir (Segera Hadir), Fokus (Segera Hadir).

### 3.2 Logo

- File resmi: `assets/logo/streakwise.svg`, `streakwise-1024.png`, `streakwise-foreground.png` (latar `#17100E`).
- **Jangan menggambar ulang atau membuat logo pengganti.** Jika file tidak ada, berhenti dan minta.

### 3.3 Tombol back Android **[Diubah]**

Back tidak boleh menutup aplikasi selama masih ada tempat untuk kembali:

1. Tutup lapisan teratas, satu per tekan: menu, dialog, sheet, modal. Termasuk **sheet Input total**, **pemilih ikon**, **pemilih waktu**, perayaan badge, dan "Semua milestone".
2. Jika Habit Form sudah diubah, minta konfirmasi sebelum menutup.
3. Di halaman turunan (Arsip, Pengaturan, Semua milestone), kembali ke halaman sebelumnya.
4. Di halaman utama tab, kembali ke tab yang dikunjungi sebelumnya.
5. Jika riwayat habis, keluar.

Gunakan `ionBackButton` / `useBackButton`. Jangan menambah listener `App.addListener('backButton')`. Uji di HP asli dengan tombol maupun gestur.

---

## 4. Halaman Kebiasaan

### 4.1 Kalender mingguan

- 7 hari, berakhir pada hari ini. Hari ini diberi highlight, tanggal terpilih diberi penanda.
- Mengetuk tanggal menampilkan kondisi habit pada hari itu, dan user bisa mengisi atau membatalkannya.

### 4.2 Toggle heatmap

Di bawah kalender sebelah kanan. Menampilkan atau menyembunyikan heatmap di semua card; pilihan disimpan.

### 4.3 Ringkasan gunung harian

- Judul "X dari Y selesai" untuk tanggal terpilih. Gunung terisi sebanding X ÷ Y; matahari terbit saat X = Y dan Y > 0.
- Y = habit harian dan hari tertentu yang terjadwal, sudah mulai, serta tidak ditunda atau diarsipkan. "X kali seminggu" tidak dihitung.
- **[Diubah]** Habit hitungan baru masuk X setelah **targetnya tercapai**. Progres sebagian tidak dihitung.
- Teks pendukung mengikuti v1.1.0.

### 4.4 Card habit **[Diubah]**

```
┌────────────────────────────────┐
│ [ikon] Minum air       (−) (+) │
│        ⛰ 12 · 3/8 gelas        │
│ ▪▪▫▪▪▪▫▫▪▪▪▪▫▪▪▫▪▪▪▫▪▪        │
└────────────────────────────────┘
```

- Baris 1: ikon, judul (satu baris, sisanya dipotong), tombol.
- Baris 2: ikon gunung + total repetisi. Habit hitungan menambahkan "· nilai/target satuan" untuk tanggal terpilih.
- Angka memakai format Indonesia (`5.000`, `2,5`).
- Bentuk tombol dan teks progres mengikuti tipe yang berlaku **pada tanggal terpilih**, bukan tipe habit saat ini.
- Habit Ya/Tidak memakai susunan yang sama tanpa teks progres.
- Mengetuk card (selain tombol) membuka Overview.
- Habit yang tidak dijadwalkan atau ditunda tampil redup. Habit tidak tampil sebelum tanggal mulainya.
- Card diurutkan dari yang paling lama dibuat.
- Judul tidak boleh terdesak habis oleh dua tombol pada layar lebar 360 dp.

### 4.5 Tombol check **[Diubah]** (C2)

Berbeda dari v1.1.0: **ikon kini tampil juga saat belum selesai.** Ini disengaja. Status dibedakan lewat warna dan kecerahan.

| Tipe | Belum selesai | Selesai |
|---|---|---|
| Ya/Tidak | Latar warna habit sangat pudar, garis tipis, **centang redup** | Lingkaran terisi penuh, centang kontras |
| Hitungan | Sama, dengan **ikon plus redup** | Lingkaran terisi penuh, plus kontras |

- **[Usulan]** Diameter visual 40 px (ikon 20 px). Bandingkan dengan ukuran saat ini dan pastikan memang mengecil.
- Area sentuh tetap minimal 48 × 48.
- **[Usulan]** Habit hitungan dengan progres sebagian menampilkan cincin progres di sekeliling tombol (nilai ÷ target).
- Warna ikon pada lingkaran penuh dipilih otomatis (`#17100E` atau putih), kontras minimal 3 : 1.
- Ya/Tidak: `aria-pressed`, label "Tandai selesai: {nama}" / "Batalkan selesai: {nama}".
- Hitungan: label "Tambah 1: {nama}, {nilai} dari {target} {satuan}", "Kurangi 1: {nama}", atau "Isi total: {nama}, {nilai} dari {target} {satuan}".

### 4.6 Perilaku check habit hitungan **[Baru]**

#### a. Mode "Tambah 1"

- Tiap ketuk tombol plus menambah nilai 1. Nilai boleh melebihi target.
- Setelah nilai lebih dari 0, tombol **minus** muncul di samping kiri plus. Minus mengurangi 1, paling rendah 0, lalu hilang saat nilai 0.
- Minus bergaya garis (tidak terisi), ukuran sama dengan plus, jarak minimal 8 px, area sentuh tidak tumpang tindih.
- Ketukan cepat harus tercatat semua (penulisan berurutan atau penambahan atomik).

#### b. Mode "Input total"

Mengetuk plus membuka bottom sheet. Tidak ada tombol minus di card.

```
┌──────────────────────────────┐
│             ▬▬▬              │
│ [ikon] Minum air    Hari ini │
│        [    3    ] / 8 gelas │
│   (+1)    (+5)    (+10)      │
│   (Penuhi target)  (Reset)   │
│   [ Batal ]      [ Simpan ]  │
└──────────────────────────────┘
```

- Kolom berisi nilai tanggal tersebut. Angka yang disimpan **mengganti** nilai hari itu, bukan menambah.
- Tombol +1, +5, +10 menambah angka di kolom. "Penuhi target" mengisi sama dengan target. "Reset" mengisi 0.
- Tombol cepat hanya mengubah kolom. Data baru tersimpan setelah **Simpan**.
- Keyboard angka desimal; menerima koma atau titik; maksimal 2 desimal; tidak boleh negatif; kosong = 0.
- **[Usulan]** Nilai maksimal 999.999. Kolom tidak otomatis fokus agar tombol cepat terlihat.
- Batal, back, atau ketuk luar menutup tanpa menyimpan dan tanpa konfirmasi.
- Keyboard HP tidak boleh menutupi tombol Simpan.

Sheet yang sama dipakai di kalender mingguan (tanggal lampau) dan mode Edit di Overview.

### 4.7 Heatmap card **[Diubah]** (C1)

Tetap seperti v1.1.0:

- Senin pada minggu yang memuat (hari ini − 6 bulan) sampai Minggu pada minggu berjalan.
- Grid penuh 7 baris; hari mendatang dan sebelum tanggal mulai berupa kotak kosong.
- Tanpa label, tanpa gulir, selebar card (SVG `viewBox`).

**[Baru]** Tingkat kecerahan untuk habit hitungan, dengan r = nilai ÷ target **pada tanggal itu**:

| Level | Kondisi | Warna sel |
|---|---|---|
| 0 | r = 0 | Abu-abu (kosong) |
| 1 | 0 < r ≤ 1/3 | Warna habit 30% |
| 2 | 1/3 < r ≤ 2/3 | Warna habit 50% |
| 3 | 2/3 < r < 1 | Warna habit 72% |
| 4 | r ≥ 1 | Warna habit 100% |

- Target kecil otomatis memakai level lebih sedikit. Target 1: hanya level 0 dan 4. Target 3: level 0, 1, 2, 4.
- Persentase warna **[Usulan]**; level 1 harus tetap bisa dibedakan dari kosong di tema Gelap dan Terang.
- Habit Ya/Tidak hanya memakai level 0 dan 4.
- Level yang sama dipakai di heatmap Overview dan kalender Edit.

---

## 5. Overview Habit

Bottom sheet layar penuh. Urutan: header, judul, card heatmap, info habit, statistik, milestones.

### 5.1 Header dan area aman

- Share (Segera Hadir), menu titik tiga (**Edit**, **Tunda**, **Arsipkan**), tombol X.
- Isi tidak boleh tertutup tombol navigasi atau garis gestur (perbaikan v1.1.0 harus tetap berlaku).
- Tunda: 1, 3, 7 hari, atau tanggal akhir sendiri, mulai hari ini. Selama aktif, tampil tanggal berakhir dan tombol "Akhiri penundaan".

### 5.2 Card heatmap **[Diubah]** (O1)

- Baris atas di dalam card: tombol pensil **"Edit"** di kiri, "N repetisi" di kanan.
- Rentang: **6 bulan ke belakang**, sama dengan rentang heatmap card (menggantikan batas 12 bulan di v1.1.0).
- **[Usulan]** Selalu 6 bulan penuh walau habit masih baru; hari sebelum mulai tampil pudar.
- **[Usulan]** Ukuran sel turun dari sekitar 24 px menjadi **18 px**, jarak 4 px, sudut 4 px. Sesuaikan ukuran label agar sejajar.
- Posisi gulir awal **paling kanan**, diterapkan setelah sheet selesai terbuka.
- Label hari (Sen, Rab, Jum, Min) tetap di kiri; label bulan ikut tergulir.
- Tidak ada minggu atau bulan masa depan; sisa hari minggu berjalan dibiarkan kosong. Hari ini berbingkai.
- Mengetuk sel menampilkan tanggal dan status di bawah heatmap, misalnya "Senin, 28 Des · 3/8 gelas". Sel tidak mengubah data.
- Riwayat lebih dari 6 bulan tetap tersimpan, dihitung dalam statistik, dan bisa diubah lewat "Edit".

**Mode Edit** (kalender bulanan, ditutup dengan "Selesai"):

- Tanggal dengan aturan Ya/Tidak: ketuk untuk check/uncheck.
- **[Baru]** Tanggal dengan aturan hitungan: ketuk membuka sheet Input total (4.6b), apa pun cara check habitnya.
- Tanggal masa depan dan sebelum tanggal mulai tidak bisa diubah.

### 5.3 Info habit **[Diubah]**

Deskripsi, tipe (beserta target, satuan, cara check), frekuensi, tanggal mulai, tanggal dibuat, daftar waktu kebiasaan, dan status pengingat.

### 5.4 Statistik

Grid 2 × 2 dengan ikon, angka, label: total repetisi (gunung), tingkat keberhasilan (cincin), streak saat ini (api), streak tertinggi (piala). Animasi dan teks streak 0 mengikuti v1.1.0.

### 5.5 Milestones

Versi ringkas, lihat bagian 8.

---

## 6. Habit Form **[Diubah]**

### 6.1 Field

Urutan di layar mengikuti tabel.

| Field | Wajib | Keterangan |
|---|---|---|
| Nama | Ya | |
| Ikon | Ya | Layar pemilih (6.5) |
| Warna | Ya | 18 pilihan (6.4) |
| Tipe | Ya | Ya/Tidak (awal) atau Hitungan (6.2) |
| Frekuensi | Ya | Setiap hari, hari tertentu, atau X kali seminggu (1–6) |
| Tanggal mulai | Ya | Awal: hari ini; tidak boleh di masa depan |
| Waktu kebiasaan | Ya | Minimal satu (6.6) |
| Pengingat | Tidak | Toggle (6.6) |
| Deskripsi | Tidak | |

- Header: batal, "Habit baru" / "Edit habit", "Simpan". "Simpan" nonaktif sampai semua field wajib valid.
- Menutup form yang sudah diubah meminta konfirmasi.

### 6.2 Tipe habit **[Baru]** (H1)

Jika **Hitungan** dipilih, tampil:

| Field | Ketentuan |
|---|---|
| Target harian | Angka lebih dari 0, maksimal 2 desimal |
| Satuan | kali, menit, halaman, gelas, km, atau **Satuan lain…** |
| Cara check | **Tambah 1** (awal) atau **Input total** |

- Satuan custom: teks 1–12 karakter. **[Usulan]** Satuan custom yang sudah dipakai habit lain muncul di daftar.
- Habit hitungan **selesai** pada suatu hari bila nilai ≥ target.
- Pada "X kali seminggu", X berarti jumlah hari yang mencapai target.

### 6.3 Mengubah tipe, target, atau satuan **[Baru]**

Aturan baru **berlaku mulai hari perubahan**. Hari sebelumnya tetap memakai tipe, target, dan satuan lama.

| Perubahan | Hari lampau | Hari perubahan |
|---|---|---|
| Ya/Tidak → Hitungan | Hari tercentang tetap selesai | Sudah dicentang: nilai = target baru. Belum: 0 |
| Hitungan → Ya/Tidak | Selesai hanya bila dulu mencapai target | Mencapai target lama: tercentang. Belum: nilai dihapus |
| Ganti satuan | Memakai satuan lama | Selesai: nilai = target baru. Belum: nilai dihapus |
| Ganti target saja | Memakai target lama | Nilai tetap, dinilai dengan target baru |
| Ganti cara check | Tidak terpengaruh | Tidak terpengaruh |

- Sebelum menyimpan perubahan tipe, target, atau satuan, tampilkan konfirmasi: aturan berlaku mulai hari ini dan riwayat lama tidak berubah.
- Jika nilai hari ini akan hilang, konfirmasi harus menyebutkannya.
- Beberapa perubahan pada hari yang sama: hanya yang terakhir disimpan.
- Perubahan tanggal mulai: baris riwayat pertama mengikuti tanggal mulai, sama seperti riwayat frekuensi.

### 6.4 Warna habit **[Diubah]** (H3)

Grid **3 baris × 6 kolom**, sesuai urutan berikut.

| Baris | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| A | Merah `#EF4444` | Oranye `#F97316` | Persik `#FDA77F` | Kuning `#FACC15` | Zaitun `#A3A33A` | Limau `#84CC16` |
| B | Hijau `#22C55E` | Hutan `#15803D` | Teal `#14B8A6` | Sian `#22D3EE` | Biru `#3B82F6` | Indigo `#6366F1` |
| C | Lavender `#B4A0FF` | Ungu `#9333EA` | Fuchsia `#D946EF` | Merah Muda `#F472B6` | Cokelat `#A8713A` | Abu Biru `#64748B` |

- Delapan warna lama (merah, oranye, kuning, hijau, teal, biru, ungu, merah muda) dipetakan ke nama yang sama. Habit lama tidak boleh berubah ke warna lain atau kehilangan warnanya. Periksa cara kode menyimpan warna.
- Pilihan aktif ditandai cincin dan centang. Tiap warna punya label teks untuk aksesibilitas. Area sentuh 48 × 48.
- Semua warna sudah memenuhi kontras minimal 3 : 1 terhadap card gelap `#241A16`.
- Di tema Terang beberapa warna cerah kurang kontras terhadap card `#F6F3F1`. **[Usulan]** Untuk garis dan ikon redup, gelapkan warna habit (campur dengan `#17100E`) sampai kontras minimal 3 : 1. Isian penuh tetap memakai warna asli.

### 6.5 Ikon habit **[Diubah]** (H4)

- 100 ikon Ionicons dalam 10 kategori, daftar di Lampiran A.
- Di form hanya tampil ikon terpilih dan tombol "Pilih ikon".
- Layar pemilih: modal layar penuh berisi kolom cari, kelompok per kategori, grid **[Usulan]** 5 kolom.
- Pencarian memakai label Indonesia dan nama kategori. Hasil kosong: "Ikon tidak ditemukan".
- Mengetuk ikon memilihnya dan menutup layar. Ikon terpilih ditandai; layar terbuka di posisi ikon tersebut.
- Gaya ikon (outline atau filled) sama dengan yang sekarang dipakai.
- Impor ikon secara statis dari `ionicons/icons`, jangan mengimpor seluruh paket.
- Semua ikon habit lama harus tetap tampil. Jika ada ikon lama di luar Lampiran A, ganti satu entri yang paling mirip dengan ikon lama itu agar total tetap 100.

### 6.6 Waktu kebiasaan dan pengingat **[Diubah]** (H2)

**Waktu kebiasaan**

- Tiap habit punya minimal satu waktu. User bisa menambah lewat "+ Tambah waktu" dan memilih jam bebas (format 24 jam).
- **[Usulan]** Awal 09.00; maksimal 10; tidak boleh kembar; diurutkan dari paling pagi.
- Tombol hapus nonaktif bila hanya tersisa satu.
- Waktu kebiasaan hanya jadwal. Tidak memengaruhi check, streak, atau statistik.

**Pengingat**

- Toggle "Pengingat", awalnya mati.
- Saat aktif, tampil dropdown "Ingatkan": Tepat waktu (awal), 5, 10, 15, 30 menit sebelumnya, atau 1 jam sebelumnya.
- Satu pilihan berlaku untuk semua waktu habit tersebut.
- Izin notifikasi diminta saat pertama diaktifkan. Jika ditolak, toggle kembali mati dan tampil penjelasan cara mengaktifkannya.

**Penjadwalan**

- Mengikuti frekuensi. "X kali seminggu" diingatkan setiap hari.
- Jika pengingat bergeser ke hari sebelumnya (waktu 00.02 dengan "5 menit sebelumnya" menjadi 23.57), hari dalam minggunya ikut mundur.
- Setiap habit disimpan, batalkan semua notifikasi lamanya lalu jadwalkan ulang. ID notifikasi harus unik dan bisa ditelusuri ke habitnya.
- Habit "Setiap hari" memakai satu jadwal harian per waktu, bukan tujuh jadwal mingguan, agar tidak mendekati batas alarm Android.
- Isi: judul nama habit; teks "Saatnya pukul 09.00" atau "5 menit lagi, pukul 09.00".
- Tidak meminta izin alarm presisi; waktu boleh meleset sedikit.
- Ditunda: pengingat berulang dibatalkan dan diganti pengingat sekali jalan setelah penundaan berakhir; kembali berulang saat aplikasi dibuka lagi. Berlaku untuk semua waktu.
- Diarsipkan atau dihapus: semua dibatalkan.
- Toggle notifikasi global di Pengaturan tetap berlaku.

---

## 7. Aturan Perhitungan

### 7.1 Definisi "selesai" **[Diubah]**

```
selesai(habit, tanggal) = nilai(tanggal) ≥ target(tanggal)
```

- Ya/Tidak: target 1, nilai 1 bila dicentang.
- Hitungan: target dan satuan diambil dari riwayat yang berlaku pada tanggal itu.
- **Satu fungsi ini dipakai di semua tempat.** Keberadaan baris check-in saja **tidak lagi** berarti selesai.
- Progres sebagian hanya terlihat pada teks progres, cincin, dan heatmap habit.

### 7.2 Rumus

- **Total repetisi:** jumlah **hari selesai**, bukan jumlah nilai.
- **Streak:** jumlah hari terjadwal selesai berturut-turut. Hari ini yang belum selesai belum memutus streak. Hari tidak terjadwal, ditunda, atau diarsipkan tidak memutus streak.
- **Tingkat keberhasilan:** hari terjadwal selesai ÷ jadwal sejak tanggal mulai × 100%.
- **Hari sempurna:** semua habit terjadwal hari itu selesai.

### 7.3 Kasus khusus

- Selesai di luar jadwal (termasuk saat ditunda) menambah repetisi, tidak menambah streak atau tingkat keberhasilan.
- "X kali seminggu": minggu dimulai Senin; streak bertambah per hari selesai (maksimal X per minggu) dan putus jika target minggu tidak tercapai.
- Target minggu terpotong = X × hari aktif ÷ 7, dibulatkan ke bawah.
- Hari atau minggu berjalan baru masuk penyebut setelah targetnya tercapai atau periodenya berakhir.
- Perubahan frekuensi berlaku mulai hari perubahan.
- Belum ada jadwal terhitung: tingkat keberhasilan "–".

Jika perilaku kode v1.1.0 berbeda dari rumus di atas untuk habit Ya/Tidak, **pertahankan hasil v1.1.0** dan laporkan perbedaannya.

---

## 8. Milestones

Tidak berubah, kecuali "repetisi" dan "streak" mengikuti definisi selesai di 7.1.

| Total repetisi | Badge | Streak terpanjang | Badge |
|---|---|---|---|
| 1 | First Step | 3 | Spark |
| 10 | Trailblazer | 7 | Kindling |
| 25 | Hill Climber | 14 | Flame |
| 50 | Ridge Walker | 30 | Blaze |
| 100 | Mountaineer | 100 | Wildfire |
| 250 | High Peak | 365 | Eternal Flame |
| 365 | Summit | | |

- Komponen `MilestoneBadge`, ringkasan di Overview, "Lihat semua", dan perayaan tetap seperti v1.1.0.
- Perayaan dipicu saat aksi user (tombol, sheet Input total, atau "Selesai" di mode Edit) menghasilkan badge baru.
- Tiap badge dirayakan satu kali per habit.
- Badge yang muncul akibat migrasi, impor, atau edit habit dicatat **tanpa** perayaan.
- Badge streak tetap tersimpan walaupun streak putus. Uncheck atau koreksi nilai menghitung ulang badge.

---

## 9. Halaman Progres

Susunan v1.1.0 tetap: pilihan Minggu/Bulan/Tahun, kartu ringkasan, grafik batang, heatmap gabungan 12 bulan, peringkat, milestone terbaru.

- Semua angka memakai definisi selesai di 7.1. Progres sebagian tidak dihitung.
- Heatmap gabungan: intensitas tetap berdasarkan **persentase habit yang selesai** (kosong, 1–33%, 34–66%, 67–99%, 100%), posisi awal paling kanan, label hari tetap.
- "X kali seminggu" tidak dihitung dalam hari sempurna dan heatmap gabungan. Habit diarsipkan tidak dihitung.
- Ikon, animasi, dan tampilan data kosong tetap seperti v1.1.0.

---

## 10. Arsip dan Pengaturan

- **Arsip:** pulihkan atau hapus permanen (dengan konfirmasi). Hapus permanen ikut menghapus waktu, riwayat target, check-in, dan catatan badge.
- **Pengaturan:** Tema (Sistem, Gelap, Terang), notifikasi, **Ekspor cadangan**, **Impor cadangan**, tentang, lalu versi `v1.2.0` di paling bawah.
- **Loading screen:** logo, "Streakwise", dan `v1.2.0` di latar `#17100E`, tampil selama database dan migrasi disiapkan. Jika gagal, tampilkan pesan dan tombol "Coba lagi".

---

## 11. Cadangan dan Pemulihan **[Diubah]** (B1)

Periksa dulu apakah ekspor/impor JSON sudah ada di kode. Jika ada, ganti formatnya. Jika belum, buat baru dan lewati dukungan JSON lama.

### 11.1 Format file

- Arsip **ZIP** dengan ekstensi **`.streakwise`**.
- **[Usulan]** Nama: `streakwise-YYYYMMDD-HHmm.streakwise`.

```
streakwise-20270102-1405.streakwise
├── manifest.json
├── habits/data.json     (habits, waktu, riwayat target dan frekuensi,
│                         check-in, jeda, catatan badge)
└── settings/data.json
```

`manifest.json` (contoh):

```json
{
  "app": "streakwise",
  "formatVersion": 1,
  "appVersion": "1.2.0",
  "schemaVersion": 3,
  "createdAt": "2027-01-02T14:05:00+07:00",
  "modules": ["habits", "settings"]
}
```

- Tiap fitur adalah satu **modul** berfolder sendiri, sehingga V2 cukup menambah `app_block/`.
- Modul yang tidak dikenal diabaikan. Hanya modul yang ada di file yang ditimpa.
- `schemaVersion` diisi dari versi skema sebenarnya.

### 11.2 Ekspor

1. Baca semua data dalam satu kondisi yang konsisten.
2. Buat ZIP dengan `fflate`, simpan ke direktori cache lewat `@capacitor/filesystem` (base64).
3. Buka lembar bagikan lewat `@capacitor/share`.
4. Jika user membatalkan lembar bagikan, jangan tampilkan pesan error.

### 11.3 Impor

1. User memilih file. Jangan membatasi pemilih hanya ke `.streakwise`, karena Android bisa tidak mengenali ekstensi custom; validasi berdasarkan isi.
2. Validasi: ZIP terbaca, `app` = `streakwise`, versi format dan skema tidak lebih baru, JSON valid, tipe dan relasi data konsisten.
3. **[Usulan]** Tolak bila ukuran isi lebih dari 20 MB.
4. Konfirmasi: tanggal cadangan, jumlah habit, dan peringatan bahwa data saat ini akan diganti.
5. Tulis dalam **satu transaksi**. Jika gagal, data lama tetap utuh.
6. Catat badge yang sudah diraih tanpa perayaan, jadwalkan ulang pengingat, muat ulang tampilan.

| Kondisi | Pesan |
|---|---|
| Bukan cadangan Streakwise | "File ini bukan cadangan Streakwise." |
| Rusak atau tidak lengkap | "File cadangan rusak." |
| Versi lebih baru | "Perbarui Streakwise untuk membuka cadangan ini." |
| Berhasil | "Data berhasil dipulihkan." |

### 11.4 File JSON lama

- Tetap bisa diimpor. Kenali dari isinya, bukan dari ekstensi.
- Lengkapi data yang belum ada dengan aturan yang sama seperti migrasi (14.2), memakai fungsi yang sama.
- Ekspor baru selalu `.streakwise`.

---

## 12. Animasi dan Umpan Balik **[Diubah]**

| Aksi | Umpan balik |
|---|---|
| Check Ya/Tidak, atau hitungan **mencapai target** | Animasi v1.1.0: getar ringan, tombol membal, ikon tergambar, percikan, sel heatmap, repetisi bergulir, gunung naik |
| Hitungan bertambah, belum mencapai target | Getar ringan, tombol membal, angka progres bergulir, cincin dan level sel berubah |
| Hitungan bertambah di atas target | Getar ringan dan angka bergulir saja |
| Minus, uncheck, atau nilai turun | Transisi singkat tanpa percikan atau perayaan |

- Untuk mode Input total, umpan balik diputar setelah sheet tertutup.
- Tombol minus muncul dan hilang dengan transisi singkat tanpa membuat judul melompat berlebihan.
- Animasi dimulai seketika; jika penyimpanan gagal, kembalikan tampilan dan tampilkan pesan.
- Utamakan `transform` dan `opacity`. Hormati `prefers-reduced-motion`.

---

## 13. Struktur UI

### 13.1 Gaya dasar

| Peran | Gelap | Terang |
|---|---|---|
| Latar | `#17100E` | `#FFFFFF` |
| Card | `#241A16` | `#F6F3F1` |
| Teks | `#F8F1EC` | `#17100E` |
| Utama | `#F97316` | `#F97316` |
| Sorotan | `#FDE047` | `#C2410C` |
| Aksen | `#2DD4BF` | `#0F9D8A` |

- Teks di atas warna utama: `#17100E`.
- Teks: judul 20, isi 16, keterangan 13. Jarak kelipatan 4, margin 16, sudut card 16.
- Area sentuh minimal 48 × 48. Konten tidak tertutup bilah sistem.
- Mockup v1.1.0 di `docs/mockup/` tetap acuan gaya. Jika berbeda, PRD ini yang berlaku.

### 13.2 Layar baru

| Layar | Komponen Ionic | Dibuka dari |
|---|---|---|
| Sheet Input total | `IonModal` bentuk sheet | Tombol plus, kalender |
| Pemilih ikon | `IonModal` layar penuh | Habit Form |
| Pemilih waktu | `IonModal` + `IonDatetime` (`presentation="time"`) | Habit Form |
| Konfirmasi ubah tipe / impor | `IonAlert` | Habit Form, Pengaturan |

---

## 14. Model Data dan Migrasi

Cocokkan lebih dulu dengan skema yang benar-benar ada di kode.

### 14.1 Skema

| Tabel | Kolom |
|---|---|
| habits | kolom lama + **check_mode** (`add_one` / `total`), **reminder_enabled**, **reminder_offset_min** |
| check_ins | id, habit_id, date (unik per habit), **value** (angka) |
| **habit_times** [Baru] | id, habit_id, time (`HH:mm`), unik per habit |
| **goal_history** [Baru] | id, habit_id, effective_from, habit_type (`yes_no` / `count`), target, unit; unik per habit + tanggal |
| pauses | tidak berubah |
| frequency_history | tidak berubah |
| settings | tidak berubah |
| badge_celebrations | tidak berubah |

- `goal_history` adalah satu-satunya sumber tipe, target, dan satuan.
- Nilai 0 berarti baris check-in dihapus.
- Nilai dan target dibulatkan 2 desimal setiap kali diubah.
- Tanggal disimpan `YYYY-MM-DD` waktu lokal.
- Streak, statistik, dan badge dihitung dari data, tidak disimpan.

### 14.2 Migrasi

Naikkan versi skema satu tingkat, dalam satu transaksi, selama loading screen. Hanya menambah; data lama tidak dihapus.

| Data lama | Diisi menjadi |
|---|---|
| Setiap check-in | `value = 1` |
| Setiap habit | `goal_history`: `yes_no`, target 1, berlaku sejak tanggal mulai |
| Habit dengan `reminder_time` | Satu waktu kebiasaan di jam itu; pengingat aktif; tepat waktu |
| Habit tanpa `reminder_time` | **[Usulan]** Waktu 09.00; pengingat mati |
| `check_mode` | `add_one` |

- Kolom `reminder_time` lama boleh tetap ada tetapi tidak dipakai lagi.
- Setelah migrasi, jadwalkan ulang semua pengingat dan pastikan tidak ada notifikasi ganda.
- Angka repetisi, streak, keberhasilan, dan badge harus sama sebelum dan sesudah migrasi.

---

## 15. Kriteria Selesai

**Habit hitungan**

- [ ] Bisa membuat habit hitungan dengan target, satuan (termasuk custom), dan cara check.
- [ ] Tambah 1, minus, dan Input total bekerja untuk hari ini dan hari lampau.
- [ ] Streak dan repetisi hanya bertambah saat target tercapai.
- [ ] Ubah tipe/target/satuan tidak mengubah status hari lampau.

**Habit Form**

- [ ] 18 warna tampil 3 × 6; warna habit lama tetap.
- [ ] 100 ikon unik, pencarian bekerja, ikon habit lama tetap.
- [ ] Waktu kebiasaan minimal satu; pengingat muncul sesuai pilihan, termasuk setelah HP dimulai ulang.

**Tampilan**

- [ ] Heatmap Overview 6 bulan, sel lebih kecil, terbuka di posisi paling kanan.
- [ ] Heatmap card menampilkan level sesuai 4.7 di dua tema.
- [ ] Tombol lebih kecil, berikon di semua status, area sentuh 48 × 48.

**Cadangan**

- [ ] Ekspor lalu impor `.streakwise` mengembalikan data yang sama.
- [ ] File rusak atau asing ditolak tanpa mengubah data.
- [ ] JSON v1.1.0 bisa diimpor (bila sebelumnya ada ekspor).

**Regresi dan rilis**

- [ ] Memasang v1.2.0 di atas v1.1.0 berhasil dan data tetap ada.
- [ ] Pasang baru berjalan normal.
- [ ] Back sesuai 3.3.
- [ ] Tema Sistem, Gelap, Terang benar; "kurangi gerakan" dihormati.
- [ ] Semua tes Vitest lolos.
- [ ] Versi `1.2.0` sama di loading screen, Pengaturan, dan info aplikasi.
- [ ] Build release tanpa NDK berjalan normal di HP.
- [ ] `main` memiliki tag `v1.2.0`.

---

## 16. Urutan Pengerjaan

| Tahap | Pekerjaan | Lolos bila |
|---|---|---|
| 0 | Baca kode, branch, cadangkan data uji | Tes lama lolos, build berjalan |
| 1 | Skema, migrasi, fungsi "selesai", riwayat target | Tes lolos, angka lama tidak berubah |
| 2 | Habit Form: tipe, target, satuan, cara check, konfirmasi ubah | Habit hitungan bisa dibuat dan diubah |
| 3 | Card, tombol, minus, sheet Input total, kalender Edit, animasi | Check lancar di HP |
| 4 | Level heatmap dan heatmap Overview | Tampilan benar di dua tema |
| 5 | 18 warna dan 100 ikon | Data lama tetap tampil benar |
| 6 | Waktu kebiasaan dan pengingat | Notifikasi muncul sesuai jadwal |
| 7 | Cadangan `.streakwise` | Ekspor-impor utuh, file rusak ditolak |
| 8 | Regresi, pasang di atas v1.1.0, rilis | Semua kriteria bagian 15 |

**Tes Vitest minimal:** fungsi selesai dengan riwayat target; level heatmap (target 1, 3, 8, desimal); tiap jenis ubah tipe; migrasi; jadwal pengingat (lewat tengah malam, tiap frekuensi); ekspor-impor bolak-balik; impor JSON lama; penolakan file rusak; 18 warna dan 100 ikon unik.

---

## 17. Versi dan Git

- Versi `1.2.0`, satu sumber di `package.json`. **`versionCode` = 3.**
- **ID aplikasi dan keystore harus sama dengan v1.1.0.** Jangan menghapus aplikasi lama untuk mengatasi gagal pasang, karena data akan hilang.
- Pengembangan di branch `develop`; `main` hanya kode stabil. Commit setelah tahap dinyatakan lolos.
- Rilis: gabungkan `develop` ke `main`, lalu tag `v1.2.0`.

---

## Lampiran A: 100 Ikon

Format: `nama-ionicons` Label.

| Kategori | Ikon |
|---|---|
| Kesehatan | `water` Minum air, `medkit` Obat, `medical` Medis, `heart` Jantung, `pulse` Denyut nadi, `thermometer` Suhu, `bandage` Perawatan luka, `eyedrop` Tetes mata, `body` Tubuh, `scale` Timbang |
| Olahraga | `barbell` Angkat beban, `fitness` Kebugaran, `walk` Jalan kaki, `bicycle` Sepeda, `football` Sepak bola, `basketball` Basket, `tennisball` Tenis, `golf` Golf, `footsteps` Langkah, `stopwatch` Stopwatch |
| Makanan | `restaurant` Makan, `cafe` Kopi, `pint` Minuman, `fast-food` Cepat saji, `pizza` Pizza, `ice-cream` Es krim, `fish` Ikan, `egg` Telur, `nutrition` Buah dan sayur, `basket` Belanja dapur |
| Belajar | `book` Membaca, `library` Perpustakaan, `school` Sekolah, `pencil` Menulis, `reader` Catatan bacaan, `language` Bahasa, `bulb` Ide, `calculator` Berhitung, `flask` Sains, `newspaper` Berita |
| Kerja | `briefcase` Kerja, `laptop` Laptop, `code-slash` Ngoding, `terminal` Terminal, `mail` Email, `calendar` Jadwal, `checkbox` Tugas, `clipboard` Daftar kerja, `time` Waktu, `rocket` Proyek |
| Pikiran | `bed` Tidur, `moon` Malam, `sunny` Bangun pagi, `alarm` Alarm, `happy` Suasana hati, `flower` Meditasi, `journal` Jurnal, `headset` Audio tenang, `sparkles` Syukur, `glasses` Istirahat mata |
| Keuangan | `wallet` Dompet, `cash` Uang tunai, `card` Kartu, `trending-up` Investasi, `bar-chart` Laporan, `pie-chart` Anggaran, `cart` Belanja, `pricetag` Harga, `gift` Hadiah, `diamond` Impian |
| Rumah | `home` Rumah, `trash` Buang sampah, `shirt` Cucian, `construct` Perbaikan, `hammer` Pertukangan, `brush` Bersih-bersih, `key` Kunci, `cut` Potong rambut, `paw` Hewan peliharaan, `rose` Tanaman |
| Sosial & Digital | `people` Keluarga, `person` Diri sendiri, `call` Telepon, `chatbubbles` Obrolan, `hand-left` Menahan diri, `thumbs-up` Apresiasi, `phone-portrait` Ponsel, `notifications-off` Tanpa notifikasi, `power` Matikan layar, `shield-checkmark` Komitmen |
| Hobi & Alam | `musical-notes` Musik, `mic` Latihan bicara, `camera` Foto, `color-palette` Menggambar, `game-controller` Game, `film` Film, `leaf` Alam, `earth` Lingkungan, `airplane` Perjalanan, `compass` Petualangan |