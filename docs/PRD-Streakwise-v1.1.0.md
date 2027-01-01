# PRD Streakwise (v1.1.0)

Dokumen ini adalah pembaruan dari v1.0.0, yang **sudah selesai dibangun**. Jangan membangun ulang aplikasi: baca kode yang ada lebih dulu, lalu kerjakan hanya perubahan v1.1.0.

| Tanda | Arti |
|---|---|
| **[Baru]** | Belum ada di v1.0.0 |
| **[Diubah]** | Sudah ada, perilaku atau tampilannya berubah |
| **[Perbaikan]** | Memperbaiki masalah di v1.0.0 |
| **[Usulan]** | Rincian yang belum diputuskan secara eksplisit. Ubah atau hapus bila tidak cocok |

Bagian tanpa tanda menjelaskan perilaku v1.0.0 yang harus tetap berjalan. Item **[Usulan]** bawaan v1.0.0 yang ternyata belum ada di aplikasi **tidak** perlu ditambahkan di v1.1.0.

## 1. Ringkasan

Streakwise adalah aplikasi habit tracker Android dengan konsep yang terinspirasi dari Atoms (Atomic Habits). Filosofinya: sedikit demi sedikit, lama-lama menjadi bukit.

### 1.1 Tujuan v1.1.0

- Menandai habit terasa memuaskan (prinsip *Make it Satisfying*).
- Progres terlihat lebih jelas dan menarik di halaman Kebiasaan, Overview, dan Progres.
- Memperbaiki masalah tampilan yang ditemukan di v1.0.0.

### 1.2 Daftar perubahan

| Kode | Jenis | Perubahan | Bagian |
|---|---|---|---|
| F1 | Perbaikan | Overview tidak tertutup tombol navigasi HP | 5.1 |
| F2 | Perbaikan | Tombol yang belum selesai tidak menampilkan centang | 4.4 |
| F3 | Perbaikan | Tombol Edit (ikon pensil) masuk ke card heatmap | 5.2 |
| U1 | Baru | Ringkasan gunung harian | 4.3 |
| U2 | Baru | Animasi dan getar saat check | 12 |
| U3 | Diubah | Heatmap card: 6 bulan ke belakang, grid penuh | 4.5 |
| U4 | Diubah | Statistik Overview dengan ikon dan animasi | 5.4 |
| U5 | Diubah | Heatmap Overview | 5.2 |
| U6 | Diubah | Milestones diringkas dan badge baru | 8 |
| U7 | Baru | Animasi perayaan badge | 8.3 |
| U8 | Diubah | Heatmap gabungan di Progres | 9.1 |
| U9 | Diubah | Ikon dan animasi halaman Progres | 9.2 |

### 1.3 Di luar cakupan v1.1.0

- Fitur berbasis psikologi atau Atomic Habits (rencana Jika–Maka, streak pemaaf, habit stacking, versi mini, identitas, dan lainnya). **Belum diputuskan.**
- Perubahan aturan perhitungan streak, keberhasilan, atau repetisi.
- App blocking, widget, timer fokus/Pomodoro, dan share habit (tetap "Segera Hadir" bila sudah ada tombol atau tabnya).
- **[Usulan]** Akun, login, sinkronisasi cloud, dan iOS.

### 1.4 Acuan visual

Simpan dua mockup di repo:

- `docs/mockup/streakwise-mockup.html` (halaman Kebiasaan).
- `docs/mockup/streakwise-overview.html` (Overview dan badge).

Mockup adalah acuan **gaya dan animasi**, bukan kode yang disalin. **Jika berbeda dengan PRD, PRD yang berlaku.** Perbedaan yang sudah diketahui:

- Heatmap card di mockup menampilkan 18 minggu; yang berlaku 6 bulan (4.5).
- Card di mockup disederhanakan. Card asli tetap memakai ikon habit, judul, ikon gunung + repetisi, dan tombol check.
- Tombol "Tandai selesai hari ini" di mockup Overview hanya pemicu demo. **Jangan dibuat.**
- Mockup menampilkan semua badge; yang berlaku versi ringkas (8.2).
- Data dan warna oranye di mockup hanya contoh.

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
| Ikon antarmuka | Ionicons |
| Tombol back | `@capacitor/app` + event back milik Ionic |
| Pengingat | `@capacitor/local-notifications` |
| Splash | `@capacitor/splash-screen` |
| Status bar | `SystemBars` bawaan Capacitor |
| Ikon aplikasi | `@capacitor/assets` |
| Ekspor data | `@capacitor/filesystem`, `@capacitor/share` |
| Testing | Vitest |
| Getar **[Baru]** | `@capacitor/haptics` 9 |
| Animasi **[Baru]** | CSS, SVG, dan `createAnimation` Ionic. Tanpa library animasi baru |

- Semua paket `@capacitor/*` harus satu versi mayor (9).
- Styling memakai CSS dan variabel tema Ionic. Tidak memakai Tailwind.
- Satu-satunya dependensi baru di v1.1.0 adalah `@capacitor/haptics`. Setelah memasangnya, jalankan `npx cap sync android` dan pastikan izin `android.permission.VIBRATE` ada di manifest hasil gabungan.

### 2.1 Lingkungan build

| Komponen | Ketentuan |
|---|---|
| Sistem | Ubuntu, laptop spesifikasi rendah |
| Node | 24 atau lebih baru (terpasang: 26) |
| JDK | 21 |
| Android SDK | `platforms;android-37.0`, build-tools 36.0.0, platform-tools |
| compileSdk / targetSdk | 37 |
| minSdk | 26 (Android 8.0) |
| Gradle | Wrapper bawaan proyek (`./gradlew`), bukan Gradle global |
| Uji perangkat | HP asli lewat USB, tanpa emulator |

- **Dilarang memasang NDK atau CMake.** Jika ada yang memintanya, berhenti dan tanyakan.
- Tanpa Android Studio.
- Hemat memori: `org.gradle.jvmargs=-Xmx2048m`, `org.gradle.workers.max=2`, `org.gradle.parallel=false`.

## Bahasa Antarmuka

- Seluruh antarmuka memakai bahasa Indonesia.
- Nama milestone tetap bahasa Inggris.
- **[Usulan]** Label: Kebiasaan (Habits), Progres (Progress), Blokir Aplikasi (App Block), Fokus (Focus), Arsipkan (Archive), Tunda (Snooze).

## 3. Navigasi

### 3.1 Top bar

- **Kiri:** logo dan nama aplikasi.
- **Kanan:** tambah habit, arsip, pengaturan.

### 3.2 Bottom bar

| Tab | Isi |
|---|---|
| Kebiasaan | Daftar habit (halaman awal) |
| Progres | Statistik |
| Blokir (Blokir Aplikasi) | Segera Hadir |
| Fokus | Timer fokus/Pomodoro, Segera Hadir |

### 3.3 Logo

Api di bagian luar, dengan sasaran panah yang menyatu sebagai bagian dari api. Tanpa unsur heatmap.

- File resmi: `assets/logo/streakwise.svg`.
- Ikon aplikasi: `assets/logo/streakwise-1024.png`.
- Ikon adaptif dan splash: `assets/logo/streakwise-foreground.png` dengan latar `#17100E`.
- **Jangan menggambar ulang atau membuat ikon pengganti.** Jika file tidak ada, berhenti dan minta.

### 3.4 Tombol back Android

Tombol atau gestur back **tidak boleh langsung menutup aplikasi** selama masih ada tempat untuk kembali. Urutannya:

1. Tutup menu, dialog, bottom sheet, atau modal yang terbuka (satu per tekan). **[Baru]** Termasuk layar perayaan badge dan modal "Semua milestone" di atas Overview.
2. Jika form sudah diubah, minta konfirmasi sebelum menutup.
3. Di halaman turunan (Arsip, Pengaturan, Semua milestone), kembali ke halaman sebelumnya.
4. Di halaman utama sebuah tab, kembali ke **tab yang dikunjungi sebelumnya**.
5. Jika riwayat habis, keluar dari aplikasi.

Aturan teknis:

- Pasang `@capacitor/app` dan gunakan event `ionBackButton` / `useBackButton` milik Ionic. Jangan menambah listener `App.addListener('backButton')` terpisah.
- Handler riwayat tab diberi prioritas di atas navigasi (0) dan di bawah overlay (100), dan meneruskan ke handler berikutnya untuk kasus yang bukan miliknya.
- Riwayat tab menyimpan tiap tab satu kali, urut dari kunjungan terakhir, supaya tidak bolak-balik tanpa akhir.
- Wajib diuji di HP asli, dengan tombol maupun gestur.

## 4. Halaman Kebiasaan

### 4.1 Kalender mingguan

- Menampilkan 7 hari, berakhir pada hari ini.
- Hari ini diberi highlight.
- **[Usulan]** Tanggal terpilih diberi penanda berbeda.
- Mengetuk tanggal menampilkan kondisi habit pada hari itu, dan user bisa check/uncheck.

### 4.2 Toggle heatmap

- Di bawah kalender, sebelah kanan.
- Menampilkan atau menyembunyikan heatmap di semua card.
- **[Usulan]** Pilihan disimpan.

### 4.3 Ringkasan gunung harian **[Baru]** (U1)

Card di bawah toggle heatmap, ikut tergulir bersama daftar habit.

- Judul: "X dari Y selesai" untuk tanggal yang sedang dipilih.
- Gunung SVG terisi dari bawah sebanding dengan X ÷ Y.
- Saat X = Y dan Y > 0, matahari terbit di dekat puncak.
- **[Usulan]** Tinggi card maksimal 160 px agar card habit pertama tetap terlihat.
- **[Usulan]** Y = habit harian dan hari tertentu yang terjadwal pada tanggal itu, sudah mulai, serta tidak ditunda atau diarsipkan pada tanggal itu. "X kali seminggu" tidak dihitung, sama seperti aturan hari sempurna.
- **[Usulan]** Teks pendukung untuk hari ini:

| Kondisi | Teks |
|---|---|
| X = 0 | Mulai dari satu langkah kecil. |
| 0 < X < Y | Tinggal sedikit lagi. |
| X = Y | Puncak hari ini tercapai. |
| Y = 0 | Tidak ada jadwal hari ini. (judul disembunyikan, gunung abu-abu) |

- **[Usulan]** Untuk tanggal lampau, teks pendukung diganti tanggalnya, misalnya "Senin, 28 Des".
- Jika belum ada habit, ringkasan disembunyikan dan tampilan kosong v1.0.0 tetap dipakai.

### 4.4 Card habit

- Ikon habit, judul, dan tombol check/uncheck.
- Ikon gunung dengan jumlah total repetisi (SVG sendiri, bukan ikon api).
- Mengetuk card (selain tombol check) membuka Overview.
- **[Usulan]** Habit yang tidak dijadwalkan atau sedang ditunda tampil redup.
- **[Usulan]** Habit tidak ditampilkan pada tanggal sebelum tanggal mulainya.

**[Perbaikan]** Tombol check (F2):

| Status | Tampilan |
|---|---|
| Belum selesai | Lingkaran kosong bergaris warna habit, **tanpa centang** |
| Selesai | Lingkaran terisi warna habit, dengan centang |

- Warna centang dipilih (gelap atau putih) agar kontras dengan warna habit, minimal 3 : 1, untuk semua 8 warna.
- Area sentuh minimal 48 × 48.
- Tombol memiliki `aria-pressed` dan label "Tandai selesai: {nama}" atau "Batalkan selesai: {nama}".

### 4.5 Heatmap card **[Diubah]** (U3)

- Rentang: dari Senin pada minggu yang memuat tanggal (hari ini − 6 bulan) sampai Minggu pada minggu berjalan.
- Grid **selalu penuh**: setiap kolom berisi 7 kotak (Senin di atas, Minggu di bawah). Jumlah kolom sekitar 26–28.
- Hari di masa mendatang pada minggu berjalan tetap digambar sebagai kotak kosong.
- **[Usulan]** Hari sebelum tanggal mulai juga digambar sebagai kotak kosong.
- Kotak selesai memakai warna habit.
- Tanpa label bulan dan hari, tanpa gulir, selebar card. Ukuran kotak mengikuti lebar card (SVG dengan `viewBox`).
- Rentang selalu berakhir di minggu berjalan, tidak mengikuti tanggal yang dipilih di kalender.
- Riwayat yang lebih lama dari rentang ini tetap tersimpan dan terlihat di Overview.

## 5. Overview Habit

**[Usulan]** Berbentuk bottom sheet layar penuh. Urutan isi: header, judul, card heatmap, info habit, statistik, milestones.

### 5.1 Header dan area aman

Tombol header mengikuti aplikasi saat ini (**[Usulan]** kanan atas):

- Share: Segera Hadir.
- Menu titik tiga: **Edit** (Habit Form), **Tunda** (rentang hari; streak tidak rusak), **Arsipkan**.
- Tombol X untuk menutup.

**[Perbaikan]** (F1) Isi Overview tidak boleh tertutup tombol navigasi atau garis gestur HP.

```css
/* pada pembungkus isi Overview */
padding-bottom: calc(24px + var(--ion-safe-area-bottom, 0px));
```

- Pastikan `index.html` memakai `viewport-fit=cover`.
- Capacitor 9 secara bawaan tidak lagi menyuntikkan `--safe-area-inset-*`. Jangan mengandalkan variabel itu tanpa fallback; pakai `--ion-safe-area-bottom` atau `var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))`.
- Jangan memakai angka piksel tetap sebagai pengganti inset.
- Periksa di HP asli dulu untuk memastikan penyebabnya, termasuk pengaruh breakpoint sheet.
- Periksa juga sheet Tunda, Habit Form, Semua milestone, dan Pengaturan.

### 5.2 Card heatmap **[Diubah]** (F3, U5)

Baris atas **di dalam card**:

- **Kiri:** tombol berisi ikon pensil (Ionicons `pencil-outline`) dan teks **"Edit"**. Tinggi minimal 48.
- **Kanan:** "N repetisi".
- Tombol "Edit tanggal" lama di luar card **dihapus**.
- Fungsinya tetap: membuka kalender bulanan untuk check/uncheck tanggal tertentu, ditutup dengan "Selesai".
- **[Usulan]** Tanggal masa depan dan sebelum tanggal mulai tidak bisa diubah.

Heatmap:

- Baris Senin di atas sampai Minggu di bawah. Label hari (Sen, Rab, Jum, Min) **tetap di kiri** saat digulir.
- Label bulan di atas, ikut tergulir.
- Berakhir di minggu berjalan. **Tidak menampilkan minggu atau bulan masa depan**; sisa hari di minggu berjalan dibiarkan kosong.
- **[Usulan]** Mulai dari minggu tanggal mulai. Jika belum memenuhi lebar card, tambahkan minggu sebelumnya (kotak pudar). Maksimal 12 bulan terakhir.
- Posisi gulir awal di paling kanan, diterapkan setelah sheet selesai terbuka.
- Kotak sekitar 24 px dengan jarak 4 px dan sudut membulat.
- Status kotak: selesai (warna habit), belum selesai (abu-abu), sebelum mulai (pudar), hari ini (berbingkai).
- Mengetuk kotak menampilkan tanggal dan statusnya di bawah heatmap. Kotak tidak mengubah data; perubahan hanya lewat "Edit".

### 5.3 Info habit

Deskripsi, frekuensi, tanggal mulai, tanggal dibuat, pengingat.

### 5.4 Statistik **[Diubah]** (U4)

Grid 2 × 2. Tiap card berisi ikon, angka besar, dan label.

| Card | Ikon | Animasi |
|---|---|---|
| Total repetisi | Gunung bersalju | Gunung naik dari bawah |
| Tingkat keberhasilan | Cincin persentase (warna aksen) | Cincin terisi sesuai persentase |
| Streak saat ini | Api | Berkedip 3 kali bila streak > 0 |
| Streak tertinggi | Piala (warna sorotan) | Bergoyang sekali |

- Angka bergulir dari 0 saat Overview dibuka (±700 ms). Setelah data berubah, bergulir dari nilai lama ke nilai baru.
- Jika tingkat keberhasilan "–", cincin kosong dan tidak ada angka bergulir.
- Streak 0: api abu-abu dan diam, dengan teks:

| Kondisi | Teks |
|---|---|
| Terjadwal hari ini | Mulai streak baru hari ini |
| **[Usulan]** Tidak terjadwal hari ini | Mulai streak baru di jadwal berikutnya |
| **[Usulan]** Sedang ditunda | Sedang ditunda |

- Selama penundaan, tanggal berakhir dan tombol "Akhiri penundaan" tetap tampil seperti v1.0.0.

### 5.5 Milestones

Versi ringkas, lihat 8.2.

## 6. Habit Form

| Field | Wajib | Keterangan |
|---|---|---|
| Nama | Ya | |
| Ikon | Ya | Pilih dari daftar |
| Warna | Ya | **[Diubah]** Dipakai di card dan heatmap (badge punya warna sendiri) |
| Frekuensi | Ya | Setiap hari, hari tertentu, atau X kali seminggu |
| Tanggal mulai | Ya | Default hari ini, tidak boleh di masa depan |
| Deskripsi | Tidak | |
| Pengingat | Tidak | Jam notifikasi |

- Tanggal dibuat terisi otomatis.
- Setiap habit cukup sekali check per hari.
- Tanggal lampau tidak otomatis tercentang; user menandainya sendiri.

## 7. Aturan Perhitungan

Tidak berubah di v1.1.0.

- **Total repetisi:** jumlah semua check.
- **Streak:** jumlah check terjadwal berturut-turut tanpa bolong.
  - Hari ini yang belum di-check belum memutus streak.
  - Hari yang tidak dijadwalkan, ditunda, atau diarsipkan tidak memutus streak.
- **Tingkat keberhasilan:** check terjadwal ÷ jadwal sejak tanggal mulai × 100%.

**[Usulan] Kasus khusus**

- Check di luar jadwal (termasuk saat ditunda) menambah repetisi, tetapi tidak menambah streak atau tingkat keberhasilan.
- "X kali seminggu": minggu dimulai Senin. Streak bertambah per check (maksimal X per minggu) dan putus jika target minggu itu tidak tercapai.
- Target minggu yang terpotong (tanggal mulai, tunda, arsip) = X × hari aktif ÷ 7, dibulatkan ke bawah.
- Hari atau minggu berjalan baru masuk penyebut setelah targetnya tercapai atau periodenya berakhir.
- Perubahan frekuensi berlaku mulai hari perubahan; riwayat lama tetap.
- Jika belum ada jadwal yang dihitung, tingkat keberhasilan ditampilkan "–".

## 8. Milestones

### 8.1 Daftar dan tampilan badge **[Diubah]** (U6)

Ambang dan nama tidak berubah. Nama tetap bahasa Inggris. Berlaku per habit.

**Total repetisi**

| Repetisi | Badge | Warna | Ilustrasi |
|---|---|---|---|
| 1 | First Step | `#2F9E75` | Dua jejak kaki |
| 10 | Trailblazer | `#1D8A99` | Jalur putus-putus dan bendera kuning |
| 25 | Hill Climber | `#3B82C4` | Dua bukit hijau dan matahari |
| 50 | Ridge Walker | `#5B63C7` | Punggung gunung bergaris kuning |
| 100 | Mountaineer | `#7C55B8` | Gunung bersalju |
| 250 | High Peak | `#B04F8C` | Puncak bersalju di atas awan |
| 365 | Summit | `#E0661B` | Puncak berbendera dengan matahari |

**Streak terpanjang**

| Streak | Badge | Warna | Ilustrasi |
|---|---|---|---|
| 3 | Spark | `#8A4B2A` | Percikan bintang |
| 7 | Kindling | `#9A3F22` | Api kecil di atas kayu |
| 14 | Flame | `#B53A1C` | Api |
| 30 | Blaze | `#8F1F2E` | Api besar berlapis |
| 100 | Wildfire | `#5C1A3C` | Tiga api |
| 365 | Eternal Flame | `#1E2A5E` | Api kehijauan-putih dengan cincin emas |

- Bentuk: medali segi enam, SVG `viewBox="0 0 64 72"`, path `M32 2 60 18v36L32 70 4 54V18Z`, garis tepi emas `#F5B400` tebal 3.
- Gambar SVG ada di `docs/mockup/streakwise-overview.html`; pindahkan menjadi satu komponen React `MilestoneBadge`.
- Belum diraih: ilustrasi abu-abu dan pudar. Teks tetap terbaca jelas.
- Komponen yang sama dipakai di Overview, Semua milestone, Progres, dan perayaan.
- Larangan membuat ikon pengganti di 3.3 berlaku untuk **logo aplikasi**, bukan badge ini.

**Aturan**

- Badge streak tetap tersimpan walaupun streak kemudian putus.
- **[Usulan]** Jika riwayat dikoreksi (uncheck), badge dihitung ulang.

### 8.2 Ringkasan di Overview **[Diubah]**

- Header: "Milestones", "n/13 diraih", dan tombol **"Lihat semua"**.
- Untuk tiap seri: bar progres dengan teks seperti "14/25 → Hill Climber".
- Di bawah bar: badge yang sudah diraih (urut naik) ditambah **satu** target berikutnya. Badge lain disembunyikan.
- Jika tidak muat, baris digulir ke samping. **[Usulan]** Posisi awal memperlihatkan target berikutnya.
- Jika satu seri sudah lengkap, teks progres menjadi "Semua sudah diraih".
- "Lihat semua" menampilkan 13 badge habit itu. **[Usulan]** Dibuka sebagai modal layar penuh di atas Overview, sehingga back kembali ke Overview.
- Mengetuk badge memutarnya sekali.

### 8.3 Perayaan badge **[Baru]** (U7)

**Kapan muncul**

- Setelah aksi check oleh user menghasilkan badge yang belum pernah dirayakan: tombol card (hari ini atau tanggal lampau), atau setelah menekan "Selesai" di mode Edit.
- Tiap badge dirayakan **satu kali per habit**. Uncheck lalu check lagi tidak mengulang perayaan.
- Tidak muncul saat aplikasi dibuka, setelah pembaruan, atau setelah impor data. Badge yang diperoleh karena edit frekuensi, tanggal mulai, atau tunda dicatat tanpa perayaan.

**Isi layar**

- Latar digelapkan.
- Badge muncul dari abu-abu, berputar sekali, lalu berwarna dan sedikit membesar.
- Percikan memancar dari belakang badge (maksimal 24 partikel, warna badge dan emas).
- Teks "Milestone diraih!", nama badge, nama habit, dan syaratnya (misalnya "25 repetisi").
- Tombol **"Lanjut"**.
- Getar tipe sukses satu kali.
- **[Usulan]** Jika beberapa badge diraih sekaligus, tampilkan bersama di satu layar.

**Perilaku**

- Animasi selesai dalam ±1,5 detik, layar tetap tampil sampai ditutup.
- "Lanjut" atau back menutupnya. Ketukan "Lanjut" boleh sebelum animasi selesai.
- Jika semua habit hari itu juga selesai, matahari di ringkasan gunung terbit setelah layar ditutup.

## 9. Halaman Progres

| No | Bagian | Isi |
|---|---|---|
| 1 | Pilihan waktu | Minggu, Bulan, Tahun |
| 2 | Kartu ringkasan | Selesai, tingkat keberhasilan, hari sempurna |
| 3 | Grafik batang | Per hari (Minggu/Bulan), per bulan (Tahun) |
| 4 | Heatmap gabungan | Makin pekat, makin banyak jadwal selesai |
| 5 | Peringkat habit | Urut dari yang paling konsisten, dengan persentase |
| 6 | Milestone terbaru | Badge terakhir dan tombol "Lihat semua" |

- Pilihan waktu memengaruhi ringkasan, grafik, dan peringkat. **Tidak** memengaruhi heatmap gabungan.
- **Hari sempurna:** semua habit terjadwal hari itu selesai.
- Data kosong: "Check habit pertamamu untuk melihat progres".
- **[Usulan]** Periode adalah minggu, bulan, atau tahun yang sedang berjalan.
- **[Usulan]** Habit "X kali seminggu" tidak dihitung dalam hari sempurna dan heatmap gabungan.
- **[Usulan]** Habit yang diarsipkan tidak dihitung.

### 9.1 Heatmap gabungan **[Diubah]** (U8)

- Rentang **12 bulan ke belakang dari hari ini**: Senin pada minggu yang memuat tanggal (hari ini − 12 bulan) sampai Minggu pada minggu berjalan.
- **[Usulan]** Grid penuh 7 baris (sekitar 53–54 kolom); hari mendatang di minggu berjalan digambar kosong.
- Posisi gulir awal di **paling kanan** (terbaru). User bisa menggulir ke kiri.
- Label baris hari (Sen, Rab, Jum, Min) **tetap terlihat** sejauh apa pun digulir. Buat sebagai kolom terpisah di luar area gulir.
- Label bulan ikut tergulir.
- Halaman Ionic tetap ada di DOM saat tab tersembunyi. Atur posisi gulir pada `useIonViewDidEnter` dan setelah data selesai dimuat.
- **[Usulan]** Intensitas: kosong, 1–33%, 34–66%, 67–99%, 100%.

### 9.2 Ikon dan animasi **[Diubah]** (U9)

| Bagian | Ikon | Animasi |
|---|---|---|
| Selesai | Gunung (sama dengan Overview) | Angka bergulir |
| Tingkat keberhasilan | Cincin persentase (sama dengan Overview) | Cincin terisi |
| Hari sempurna | Matahari di atas puncak | Matahari terbit, angka bergulir |
| Grafik batang | – | Batang tumbuh dari bawah |
| Heatmap gabungan | – | Muncul bergelombang dari kiri ke kanan pada area yang terlihat |
| Peringkat | Ikon habit; **[Usulan]** nomor medali untuk 3 teratas | Bar persentase terisi |
| Milestone terbaru | Badge baru (8.1) | Muncul membesar |
| Data kosong | Ilustrasi gunung | Muncul halus |

- Berganti pilihan waktu menganimasikan ulang ringkasan, grafik, dan peringkat saja.
- **[Usulan]** Animasi diputar setiap masuk ke tab Progres, selesai dalam 700 ms.

## 10. Arsip dan Pengaturan

**[Usulan] Arsip**

- Daftar habit yang diarsipkan.
- Aksi: pulihkan atau hapus permanen (dengan konfirmasi).
- Riwayat tetap tersimpan, dan masa arsip tidak memutus streak.

**Pengaturan**

- **Tema:** Sistem, Gelap, atau Terang.
  - Sistem mengikuti tema perangkat.
  - Perubahan langsung diterapkan dan pilihan disimpan.
  - **[Usulan]** Pilihan awal: Sistem.
- **Versi aplikasi:** di bagian bawah halaman, saat ini `v1.1.0`.

**[Usulan] Pengaturan lainnya**

- Notifikasi aktif/nonaktif.
- Ekspor dan impor data (file JSON). Impor divalidasi dan dikonfirmasi sebelum menimpa data.
- Tentang aplikasi.

**[Usulan] Perilaku pengingat**

- Izin notifikasi diminta saat pengingat pertama diaktifkan.
- Tidak meminta izin alarm presisi (exact alarm); waktu boleh meleset sedikit.
- Jadwal mengikuti frekuensi. "X kali seminggu" diingatkan setiap hari.
- Saat ditunda, pengingat berulang dibatalkan dan diganti pengingat sekali jalan mulai setelah penundaan berakhir. Saat aplikasi dibuka lagi, kembali ke pengingat berulang.
- Saat diarsipkan atau dihapus, pengingat dibatalkan.

**[Baru]** Jika ekspor/impor sudah ada di aplikasi:

- Ekspor menyertakan catatan perayaan badge.
- File ekspor v1.0.0 tetap bisa diimpor. Setelah impor, semua badge yang sudah diraih dicatat tanpa perayaan.

## 11. Struktur UI Detail

Tata letak di bawah adalah **[Usulan]** rincian dari keputusan di bagian 3–10. Tampilan harus semirip mungkin dengan aplikasi Android (Material Design).

### 11.1 Gaya dasar

- `setupIonicReact({ mode: 'md' })`.
- Tema gelap memakai palet berbasis class milik Ionic, supaya bisa dipilih manual.
- Warna dari ikon aplikasi, dipetakan ke variabel tema Ionic:

| Peran | Gelap | Terang |
|---|---|---|
| Latar | `#17100E` | `#FFFFFF` |
| Card | `#241A16` | `#F6F3F1` |
| Teks | `#F8F1EC` | `#17100E` |
| Utama (tombol, tab aktif) | `#F97316` | `#F97316` |
| Sorotan (streak) | `#FDE047` | `#C2410C` |
| Aksen (info, pilihan) | `#2DD4BF` | `#0F9D8A` |

- Teks di atas warna utama memakai `#17100E`.
- Warna habit: merah, oranye, kuning, hijau, teal, biru, ungu, merah muda.
- Ukuran teks: judul 20, isi 16, keterangan 13. Jarak kelipatan 4, margin 16, sudut card 16.
- Area sentuh minimal 48 × 48.
- **[Perbaikan]** Centang hanya tampil pada tombol yang sudah selesai (4.4).
- Konten tidak boleh tertutup status bar atau bilah navigasi HP (edge-to-edge).

### 11.2 Peta layar

| Layar | Komponen Ionic | Dibuka dari |
|---|---|---|
| 4 halaman utama | `IonTabs`, `IonTabBar` | Bottom bar |
| Habit Form | `IonModal` layar penuh | Tombol tambah, menu Edit |
| Overview | `IonModal` bentuk sheet | Card habit |
| Menu titik tiga | `IonPopover` | Overview |
| Tunda | `IonModal` sheet kecil | Menu titik tiga |
| Arsip, Pengaturan | Halaman | Top bar |
| Semua milestone | Halaman | Progres |
| Semua milestone satu habit **[Usulan]** | `IonModal` layar penuh | Overview |
| Perayaan badge **[Baru]** | `IonModal` transparan | Aksi check |
| Konfirmasi | `IonAlert` | Aksi berisiko |

### 11.3 Kebiasaan **[Diubah]**

```
┌──────────────────────────────┐
│ [logo] Streakwise    ＋ ▤ ⚙  │
├──────────────────────────────┤
│ Rab Kam Jum Sab Min Sen Sel  │
│ 23  24  25  26  27  28 (29)  │
├──────────────────────────────┤
│                  Heatmap [●] │
│ ┌──────────────────────────┐ │
│ │ 1 dari 2 selesai         │ │
│ │ Tinggal sedikit lagi.    │ │
│ │        /\    /\      ☀   │ │
│ │   ____/██\__/  \____     │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ [ikon] Judul    ⛰ 14 (✓) │ │
│ │ ▪▪▫▪▪▪▫▫▪▪▪▪▫▪▪▫▪▪▪▫▪▪  │ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ Kebiasaan Progres Blokir Fokus│
└──────────────────────────────┘
```

Matahari hanya tampil saat semua selesai.

- Top bar dan kalender tetap di atas; isi di bawahnya digulir.
- Card diurutkan dari yang paling lama dibuat.
- Judul satu baris, sisanya dipotong.
- Kosong: "Belum ada habit" dengan tombol "Buat habit".

### 11.4 Overview **[Diubah]**

```
┌──────────────────────────────┐
│              [share] [⋮] [✕] │
│ [ikon] Judul habit           │
│ ┌──────────────────────────┐ │
│ │ [✎ Edit]     14 repetisi │ │
│ │      Nov        Des      │ │
│ │ Sen ▫▫▫▫▫▫▪▫▫▫           │ │
│ │ Rab ▫▫▫▫▪▪▪▪▪            │ │
│ │ Jum ▫▫▫▫▪▫▫▫▫            │ │
│ └──────────────────────────┘ │
│ Info habit                   │
│ [⛰ Repetisi] [◔ Keberhasilan]│
│ [♨ Streak]   [🏆 Terbaik]    │
│ Milestones      Lihat semua  │
│ ███████░░░  14/25            │
│ ⬢ ⬢ ⬡                        │
└──────────────────────────────┘
```

Simbol pada wireframe hanya penanda; ikon asli memakai SVG atau Ionicons.

### 11.5 Habit Form

- Header: tombol batal, judul "Habit baru" atau "Edit habit", tombol "Simpan".
- Urutan: nama, ikon (grid Ionicons), warna, frekuensi, tanggal mulai, pengingat, deskripsi.
- "Hari tertentu" memunculkan pilihan Sen–Min; "X kali seminggu" memunculkan pengatur 1–6.
- "Simpan" nonaktif sampai field wajib terisi.
- Menutup form yang sudah diubah meminta konfirmasi.

### 11.6 Tunda

- Pilihan: 1, 3, 7 hari, atau tanggal akhir sendiri. Mulai dari hari ini.
- Selama aktif, Overview menampilkan tanggal berakhir dan tombol "Akhiri penundaan".

### 11.7 Progres

Satu halaman gulir: pilihan waktu (`IonSegment`), tiga kartu ringkasan, grafik batang, heatmap gabungan (label hari tetap di kiri), peringkat dengan bar persentase, badge terbaru.

### 11.8 Layar lain

- **Arsip:** daftar dengan tombol "Pulihkan" dan "Hapus". Kosong: "Arsip masih kosong".
- **Pengaturan:** Tema (3 pilihan), notifikasi, ekspor/impor, tentang, lalu versi di paling bawah.
- **Blokir Aplikasi dan Fokus:** ikon, judul fitur, "Segera Hadir".

### 11.9 Splash dan loading screen

- Splash sistem (ikon di latar `#17100E`) tampil lebih dulu.
- Lalu loading screen aplikasi: logo, "Streakwise", dan versi `v1.1.0`, dengan latar `#17100E`.
- Tampil selama database dan tema disiapkan.
- **[Usulan]** Minimal 1 detik agar versi terbaca.
- Jika database gagal dibuka, tampilkan pesan dan tombol "Coba lagi".

## 12. Animasi dan Umpan Balik **[Baru]**

### 12.1 Saat check (U2)

Dimulai seketika saat tombol diketuk, tanpa menunggu database. Jika penyimpanan gagal, kembalikan tampilan dan tampilkan pesan.

| Elemen | Gerakan | Waktu |
|---|---|---|
| Getar | Ringan (`ImpactStyle.Light`) | 0 ms |
| Tombol | Terisi warna lalu membal (skala 1 → 1,18 → 0,95 → 1) | 0–400 ms |
| Centang | Tergambar (`stroke-dashoffset`) | 100–400 ms |
| Percikan | 6–8 titik warna habit memancar dari tombol lalu hilang | 100–550 ms |
| Kotak heatmap tanggal itu | Terisi lalu membesar sesaat | 150–550 ms |
| Angka repetisi | Bergulir ke nilai baru | 300 ms |
| Ikon gunung card | Naik sedikit lalu turun | 300 ms |
| Ringkasan gunung | Isian naik | 600 ms |
| Semua selesai | Matahari terbit | 700 ms |

- **Uncheck:** tanpa getar kuat, percikan, atau perayaan. Status kembali dengan transisi singkat.
- Ketukan cepat berulang tidak boleh membuat data ganda atau animasi macet; keadaan akhir selalu sama dengan data.
- Animasi tidak mengunci layar.
- Hanya card yang diketuk yang dianimasikan.
- Di Overview, check lewat kalender "Edit" diterapkan pada heatmap dan statistik setelah "Selesai".

### 12.2 Aturan umum

- Utamakan `transform` dan `opacity`. Bar progres memakai `scaleX`, bukan mengubah `width`.
- Jika "kurangi gerakan" aktif (`prefers-reduced-motion`), langsung tampilkan keadaan akhir tanpa gerakan dan percikan. Termasuk animasi JavaScript (angka bergulir, Recharts, `createAnimation`). Getar tetap.
- Animasi muncul heatmap tidak diputar ulang pada setiap render.
- Harus lancar di HP asli. Jika tersendat, kurangi partikel atau animasi per kotak.
- Semua berfungsi di tema Gelap dan Terang.
- Kegagalan getar (perangkat tidak mendukung) diabaikan tanpa pesan.

## 13. Model Data [Usulan]

| Tabel | Kolom |
|---|---|
| habits | id, name, icon, color, description, start_date, reminder_time, created_at, archived_at |
| check_ins | id, habit_id, date (unik per habit) |
| pauses | id, habit_id, type (snooze/archive), start_date, end_date |
| frequency_history | id, habit_id, effective_from, frequency_type, days_of_week, times_per_week |
| settings | key, value (tema, toggle heatmap, notifikasi) |
| badge_celebrations **[Baru]** | habit_id, badge_key, celebrated_at (unik per habit_id + badge_key) |

- `pauses` menyimpan masa tunda dan arsip.
- `frequency_history` menjadi satu-satunya sumber frekuensi. Baris pertama berlaku sejak tanggal mulai.
- Tanggal disimpan sebagai teks `YYYY-MM-DD` menurut waktu lokal. Jangan dikonversi ke UTC.
- Skema diberi nomor versi dan migrasi.
- Streak, statistik, dan badge dihitung dari data, tidak disimpan.

### 13.1 Migrasi **[Baru]**

- Cocokkan lebih dulu dengan skema yang benar-benar ada di kode.
- Naikkan versi skema satu tingkat. Migrasi hanya menambah; data lama tidak diubah atau dihapus.
- Setelah migrasi, catat semua badge yang sudah diraih **tanpa** perayaan. Proses ini berjalan satu kali, dalam satu transaksi, selama loading screen.
- Menghapus habit permanen ikut menghapus catatannya.
- `badge_celebrations` hanya mencatat perayaan. Status diraih tetap dihitung dari data.

## 14. Kriteria Selesai

**Perbaikan**

- [ ] Bagian terbawah Overview bisa digulir sampai terlihat penuh, dengan 3 tombol maupun gestur.
- [ ] Tombol belum selesai kosong; tombol selesai terisi dan bercentang.
- [ ] Tombol "Edit" (pensil) berada di kiri atas di dalam card heatmap dan membuka kalender.

**Halaman Kebiasaan**

- [ ] Ringkasan gunung benar untuk hari ini, tanggal lampau, Y = 0, dan semua selesai.
- [ ] Animasi check dan getar berjalan; uncheck tidak merayakan.
- [ ] Heatmap card mencakup 6 bulan, semua kolom berisi 7 kotak.

**Overview dan milestones**

- [ ] Heatmap tidak menampilkan minggu masa depan, terbuka di posisi terbaru, label hari tetap.
- [ ] Empat statistik punya ikon dan animasi; streak 0 menampilkan ajakan.
- [ ] 13 badge berbeda; versi ringkas dan "Lihat semua" benar.
- [ ] Perayaan muncul sekali per badge dan tidak muncul setelah pembaruan.

**Progres**

- [ ] Heatmap gabungan 12 bulan, langsung di posisi paling akhir, label hari tetap saat digulir.
- [ ] Ikon dan animasi sesuai 9.2, termasuk data kosong.

**Regresi dan rilis**

- [ ] Memasang v1.1.0 **di atas** v1.0.0 berhasil dan semua data tetap ada.
- [ ] Pasang baru berjalan normal.
- [ ] Aturan streak, keberhasilan, dan repetisi menghasilkan angka yang sama dengan v1.0.0.
- [ ] Tombol dan gestur back sesuai 3.4.
- [ ] Tema Sistem, Gelap, dan Terang benar di semua layar.
- [ ] "Kurangi gerakan" dihormati.
- [ ] Tes Vitest lama dan baru lolos.
- [ ] Versi `1.1.0` sama di loading screen, Pengaturan, dan info aplikasi Android.
- [ ] Build tidak memerlukan NDK; build release berjalan normal di HP.
- [ ] Rilis di `main` memiliki tag `v1.1.0`.

## 15. Urutan Pengerjaan

| Tahap | Pekerjaan | Lolos bila |
|---|---|---|
| 0 | Baca kode, buat branch dari `develop`, cadangkan data uji | Tes lama lolos, build berjalan |
| 1 | F1, F2, F3 | Tiga kriteria perbaikan terpenuhi di HP |
| 2 | Fungsi rentang heatmap + tes; U3, U5, U8 | Tes lolos, tampilan benar |
| 3 | Plugin getar, U2, aturan animasi | Check lancar di HP |
| 4 | U1 | Semua kondisi ringkasan benar |
| 5 | U4 | Statistik benar dan beranimasi |
| 6 | Komponen badge, ringkasan milestones (U6) | 13 badge tampil benar |
| 7 | Migrasi, perayaan (U7) + tes | Sekali per badge, data lama aman |
| 8 | U9 | Progres sesuai 9.2 |
| 9 | Uji regresi, pasang di atas v1.0.0, rilis | Semua kriteria di bagian 14 |

Tes Vitest minimal: rentang heatmap (6 dan 12 bulan, pergantian tahun, tahun kabisat), hitungan ringkasan harian, daftar badge ringkas, pencegahan perayaan ganda, dan migrasi.

Laporan AI Agent cukup 1–3 kalimat per tahap. Uji manual disebutkan hanya bila perlu.

## 16. Versi dan Git

- Versi rilis: `1.1.0`.
- Satu sumber versi: `version` di `package.json`. Web membacanya lewat Vite, Android lewat `build.gradle` (`versionName`).
- **`versionCode` = 2** (v1.0.0 memakai 1).
- **ID aplikasi dan keystore harus sama dengan v1.0.0.** Jika berbeda, pembaruan tidak bisa dipasang di atas versi lama. Jangan menghapus aplikasi lama untuk mengakalinya, karena data akan hilang.
- `main` hanya berisi kode stabil. Pengembangan di branch `develop`.
- Commit dilakukan setelah sebuah tahap dinyatakan lolos.
- Folder `android/` ikut di-commit; hasil build, `node_modules`, `dist`, `.env`, dan keystore tidak.
- Rilis final: gabungkan `develop` ke `main`, lalu beri tag `v1.1.0`.
