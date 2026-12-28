# PRD Streakwise (v1.0.0)

> Tanda **[Usulan]** berarti belum diputuskan secara eksplisit. Ubah atau hapus bila tidak cocok.

## 1. Ringkasan

Streakwise adalah aplikasi habit tracker Android dengan konsep yang terinspirasi dari Atoms (Atomic Habits). Filosofinya: sedikit demi sedikit, lama-lama menjadi bukit.

**Tujuan v1**

- User bisa membuat habit dan menandainya selesai dengan cepat.
- User bisa melihat konsistensinya lewat heatmap, streak, dan statistik.
- User termotivasi lewat milestones.
- Aplikasi berjalan sepenuhnya offline.

**Di luar cakupan v1**

- App blocking (versi mendatang).
- Widget (versi mendatang).
- Timer fokus/Pomodoro (tab tersedia, berisi "Segera Hadir").
- Fitur share habit (tombol tersedia, berisi "Segera Hadir").
- **[Usulan]** Akun, login, sinkronisasi cloud, dan iOS.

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

- Semua paket `@capacitor/*` harus satu versi mayor (9).
- Styling memakai CSS dan variabel tema Ionic. Tidak memakai Tailwind.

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
| Blokir Aplikasi | Segera Hadir |
| Fokus | Timer fokus/Pomodoro, Segera Hadir |

### 3.3 Logo

Api di bagian luar, dengan sasaran panah yang menyatu sebagai bagian dari api. Tanpa unsur heatmap.

- File resmi: `assets/logo/streakwise.svg`.
- Ikon aplikasi: `assets/logo/streakwise-1024.png`.
- Ikon adaptif dan splash: `assets/logo/streakwise-foreground.png` dengan latar `#17100E`.
- **Jangan menggambar ulang atau membuat ikon pengganti.** Jika file tidak ada, berhenti dan minta.

### 3.4 Tombol back Android

Tombol atau gestur back **tidak boleh langsung menutup aplikasi** selama masih ada tempat untuk kembali. Urutannya:

1. Tutup menu, dialog, bottom sheet, atau modal yang terbuka (satu per tekan).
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

### 4.3 Card habit

- Ikon habit, judul, dan tombol check/uncheck.
- Ikon gunung dengan jumlah total repetisi (SVG sendiri, bukan ikon api).
- Heatmap (saat toggle aktif):
  - 12 bulan, dimulai dari bulan tanggal mulai habit.
  - Tanpa label bulan dan hari.
  - **[Usulan]** Jika usia habit lebih dari 12 bulan, tampilkan 12 bulan terakhir.
- Mengetuk card (selain tombol check) membuka Overview.
- **[Usulan]** Habit yang tidak dijadwalkan atau sedang ditunda tampil redup.
- **[Usulan]** Habit tidak ditampilkan pada tanggal sebelum tanggal mulainya.

## 5. Overview Habit

**[Usulan]** Berbentuk bottom sheet layar penuh.

### 5.1 Header

Ketiga tombol berada di kiri atas.

- Share: Segera Hadir.
- Menu titik tiga:
  - **Edit:** membuka Habit Form.
  - **Tunda:** pilih rentang hari; streak tidak rusak.
  - **Arsipkan:** memindahkan habit ke arsip.
- Tombol X untuk menutup.

### 5.2 Konten

1. **Heatmap detail**
   - Label bulan dan hari.
   - Kiri atas: tombol edit untuk check/uncheck tanggal tertentu.
   - Kanan atas: total repetisi.
   - **[Usulan]** Tanggal masa depan dan sebelum tanggal mulai tidak bisa diubah.
2. **Info habit:** deskripsi, frekuensi, tanggal mulai, tanggal dibuat, pengingat.
3. **Statistik:** total repetisi, tingkat keberhasilan, streak saat ini, streak tertinggi.
4. **Milestones:** badge diraih, belum diraih, dan progres ke target berikutnya.

## 6. Habit Form

| Field | Wajib | Keterangan |
|---|---|---|
| Nama | Ya | |
| Ikon | Ya | Pilih dari daftar |
| Warna | Ya | Dipakai di card, heatmap, badge |
| Frekuensi | Ya | Setiap hari, hari tertentu, atau X kali seminggu |
| Tanggal mulai | Ya | Default hari ini, tidak boleh di masa depan |
| Deskripsi | Tidak | |
| Pengingat | Tidak | Jam notifikasi |

- Tanggal dibuat terisi otomatis.
- Setiap habit cukup sekali check per hari.
- Tanggal lampau tidak otomatis tercentang; user menandainya sendiri.

## 7. Aturan Perhitungan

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

### Total repetisi

| Repetisi | Badge |
|---|---|
| 1 | First Step |
| 10 | Trailblazer |
| 25 | Hill Climber |
| 50 | Ridge Walker |
| 100 | Mountaineer |
| 250 | High Peak |
| 365 | Summit |

### Streak terpanjang

| Streak | Badge |
|---|---|
| 3 | Spark |
| 7 | Kindling |
| 14 | Flame |
| 30 | Blaze |
| 100 | Wildfire |
| 365 | Eternal Flame |

- Berlaku per habit.
- Badge streak tetap tersimpan walaupun streak kemudian putus.
- **[Usulan]** Jika riwayat dikoreksi (uncheck), badge dihitung ulang.
- Badge yang belum diraih berwarna abu-abu.

## 9. Halaman Progres

| No | Bagian | Isi |
|---|---|---|
| 1 | Pilihan waktu | Minggu, Bulan, Tahun |
| 2 | Kartu ringkasan | Selesai, tingkat keberhasilan, hari sempurna |
| 3 | Grafik batang | Per hari (Minggu/Bulan), per bulan (Tahun) |
| 4 | Heatmap gabungan | Makin pekat, makin banyak jadwal selesai |
| 5 | Peringkat habit | Urut dari yang paling konsisten, dengan persentase |
| 6 | Milestone terbaru | Badge terakhir dan tombol "Lihat semua" |

- Pilihan waktu memengaruhi ringkasan, grafik, dan peringkat.
- **Hari sempurna:** semua habit terjadwal hari itu selesai.
- Data kosong: "Check habit pertamamu untuk melihat progres".
- **[Usulan]** Periode adalah minggu, bulan, atau tahun yang sedang berjalan.
- **[Usulan]** Heatmap gabungan menampilkan 12 bulan.
- **[Usulan]** Habit "X kali seminggu" tidak dihitung dalam hari sempurna dan heatmap gabungan.
- **[Usulan]** Habit yang diarsipkan tidak dihitung.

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
- **Versi aplikasi:** di bagian bawah halaman, saat ini `v1.0.0`.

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
- Tombol selesai juga menampilkan centang, tidak hanya warna.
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
| Konfirmasi | `IonAlert` | Aksi berisiko |

### 11.3 Kebiasaan

```
┌──────────────────────────────┐
│ [logo] Streakwise    ＋ ▤ ⚙  │
├──────────────────────────────┤
│ Min Sen Sel Rab Kam Jum Sab  │
│ 20  21  22  23  24  25 (26)  │
│                  Heatmap [●] │
│ ┌──────────────────────────┐ │
│ │ [ikon] Judul    ⛰ 12 [✓] │ │
│ │ ▪▪▫▪▪▪▫▫▪▪▪▪▫▪▪▫▪▪▪▫▪▪  │ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ Kebiasaan Progres Blokir Fokus│
└──────────────────────────────┘
```

- Top bar dan kalender tetap di atas; daftar card digulir.
- Card diurutkan dari yang paling lama dibuat.
- Judul satu baris, sisanya dipotong.
- Heatmap card: kolom = minggu, 7 baris, selebar card, warna habit.
- Kosong: "Belum ada habit" dengan tombol "Buat habit".

### 11.4 Overview

```
┌──────────────────────────────┐
│ [share] [⋮] [✕]              │
│ [ikon] Judul habit           │
│ [Edit tanggal]   12 repetisi │
│     Jan  Feb  Mar  Apr ...   │
│ Sen ▪▪▫▪▪▪▫▫▪▪▪▪▫▪▪▫        │
│ Rab ▪▫▪▪▫▪▪▪▫▪▪▫▪▪▪▫        │
│ Jum ▫▪▪▫▪▪▫▪▪▪▫▪▪▫▪▪        │
│ Info habit                   │
│ [Repetisi]  [Keberhasilan]   │
│ [Streak]    [Streak terbaik] │
│ Milestones  ○ ○ ○ ○ →        │
│ ███████░░░  12/25            │
└──────────────────────────────┘
```

- Heatmap detail digulir ke samping, posisi awal di bulan terbaru.
- "Edit tanggal" membuka kalender bulanan agar tanggal mudah diketuk, ditutup dengan "Selesai".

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

Satu halaman gulir: pilihan waktu (`IonSegment`), tiga kartu ringkasan, grafik batang, heatmap gabungan, peringkat dengan bar persentase, badge terbaru.

### 11.8 Layar lain

- **Arsip:** daftar dengan tombol "Pulihkan" dan "Hapus". Kosong: "Arsip masih kosong".
- **Pengaturan:** Tema (3 pilihan), notifikasi, ekspor/impor, tentang, lalu versi di paling bawah.
- **Blokir Aplikasi dan Fokus:** ikon, judul fitur, "Segera Hadir".

### 11.9 Splash dan loading screen

- Splash sistem (ikon di latar `#17100E`) tampil lebih dulu.
- Lalu loading screen aplikasi: logo, "Streakwise", dan versi `v1.0.0`, dengan latar `#17100E`.
- Tampil selama database dan tema disiapkan.
- **[Usulan]** Minimal 1 detik agar versi terbaca.
- Jika database gagal dibuka, tampilkan pesan dan tombol "Coba lagi".

## 12. Model Data [Usulan]

| Tabel | Kolom |
|---|---|
| habits | id, name, icon, color, description, start_date, reminder_time, created_at, archived_at |
| check_ins | id, habit_id, date (unik per habit) |
| pauses | id, habit_id, type (snooze/archive), start_date, end_date |
| frequency_history | id, habit_id, effective_from, frequency_type, days_of_week, times_per_week |
| settings | key, value (tema, toggle heatmap, notifikasi) |

- `pauses` menyimpan masa tunda dan arsip.
- `frequency_history` menjadi satu-satunya sumber frekuensi. Baris pertama berlaku sejak tanggal mulai.
- Tanggal disimpan sebagai teks `YYYY-MM-DD` menurut waktu lokal. Jangan dikonversi ke UTC.
- Skema diberi nomor versi dan migrasi.
- Streak, statistik, dan badge dihitung dari data, tidak disimpan.

## 13. Kriteria Selesai

- [ ] Habit bisa dibuat, diedit, diarsipkan, dipulihkan, dan dihapus.
- [ ] Check/uncheck hari ini dan hari lampau berfungsi.
- [ ] Data tetap ada setelah aplikasi ditutup dan HP dimulai ulang.
- [ ] Tombol dan gestur back sesuai bagian 3.4.
- [ ] Tunda dan arsip tidak memutus streak.
- [ ] Statistik dan badge berubah sesuai riwayat.
- [ ] Semua bagian halaman Progres tampil, termasuk saat data kosong.
- [ ] Tema Sistem, Gelap, dan Terang berfungsi di semua layar.
- [ ] Versi sama di loading screen, Pengaturan, dan info aplikasi Android.
- [ ] Build tidak memerlukan NDK.
- [ ] Build release berjalan normal di HP.
- [ ] Rilis di `main` memiliki tag `v1.0.0`.

## 14. Urutan Pengerjaan

1. Fondasi web: Vite, Ionic, navigasi, tema, Git.
2. Android, tombol back, ikon, splash, loading screen.
3. Database, Habit Form, daftar habit.
4. Check/uncheck dan kalender mingguan.
5. Logika perhitungan beserta tes.
6. Heatmap dan Overview.
7. Tunda dan arsip.
8. Milestones.
9. Halaman Progres.
10. Pengingat, Pengaturan, perapian UI.
11. Rilis v1.0.0.

## 15. Versi dan Git

- Versi rilis pertama: `1.0.0`.
- Satu sumber versi: `version` di `package.json`. Web membacanya lewat Vite, Android lewat `build.gradle` (`versionName`). `versionCode` = 1.
- `main` hanya berisi kode stabil. Pengembangan di branch `develop`.
- Commit dilakukan setelah sebuah tahap dinyatakan lolos.
- Folder `android/` ikut di-commit; hasil build, `node_modules`, `dist`, `.env`, dan keystore tidak.
- Rilis final: gabungkan `develop` ke `main`, lalu beri tag `v1.0.0`.
- **[Usulan]** ID aplikasi: `com.streakwise.app`.