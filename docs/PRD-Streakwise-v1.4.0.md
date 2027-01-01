# PRD Streakwise (v1.4.0)

Pembaruan dari v1.3.0, yang **sudah dirilis**. Jangan membangun ulang aplikasi: baca kode yang ada, lalu kerjakan hanya perubahan di dokumen ini. Perilaku yang tidak disebut di sini **mengikuti kode v1.3.0**.

| Tanda | Arti |
|---|---|
| **[Baru]** | Belum ada di v1.3.0 |
| **[Diubah]** | Sudah ada, tampilan atau perilakunya berubah |
| **[Usulan]** | Rincian yang belum diputuskan secara eksplisit. Ubah atau hapus bila tidak cocok |

**Daftar isi:** 1 Ringkasan · 2 Lingkungan · 3 Logo · 4 Bahasa · 5 Share · 6 Tombol back · 7 Data · 8 Struktur file · 9 Pengujian · 10 Kriteria selesai · 11 Urutan pengerjaan · 12 Versi dan rilis

---

## 1. Ringkasan

### 1.1 Daftar perubahan

| Kode | Jenis | Perubahan | Bagian |
|---|---|---|---|
| L1 | Diubah | Logo di kiri atas bersudut membulat | 3 |
| I1 | Baru | Bahasa Inggris di seluruh aplikasi | 4 |
| I2 | Baru | Layar pilih bahasa saat pertama dipakai | 4.4 |
| I3 | Baru | Ganti bahasa di Pengaturan | 4.5 |
| S1 | Baru | Bagikan kebiasaan sebagai gambar (unduh dan bagikan) | 5 |

### 1.2 Acuan visual

| File | Isi |
|---|---|
| `docs/mockup/streakwise-share.html` | Halaman share, gambar hasil, dan 8 latar |
| `docs/mockup/streakwise-language.html` | Layar pilih bahasa dan animasinya |

- **Jika mockup berbeda dengan PRD, PRD yang berlaku.**
- Fungsi latar di mockup share (`rng`, `ridge`, `lin`, `rad`, `full`, `blob`, `BG`) **boleh disalin** ke TypeScript. Kode lain hanya acuan.
- Data di mockup (nama, angka, badge) hanya contoh. Gambar badge memakai `MILESTONE_BADGE_MAP` yang sudah ada, bukan gambar sederhana di mockup.

### 1.3 Di luar cakupan

- Bahasa selain Indonesia dan Inggris.
- Share dari halaman Progres, share video atau gambar bergerak, latar dari foto pengguna, dan kirim langsung ke aplikasi tertentu.
- Menyimpan pilihan share terakhir. Pilihan kembali ke nilai awal setiap halaman dibuka.
- App block, widget, timer fokus.
- Perubahan aturan perhitungan, skema database, dan format cadangan.

---

## 2. Lingkungan

### 2.1 Tech stack

Tidak berubah: TypeScript 5.9, React 19, Vite 8, Ionic React 9 (mode `md`), React Router 6, Capacitor 9, SQLite, Zustand, date-fns, Recharts, Ionicons, `fflate`, Vitest. Styling memakai CSS dan variabel tema Ionic, tanpa Tailwind.

**Satu dependensi baru:** `@capgo/capacitor-media-saver` versi 9 (simpan gambar ke galeri).

- Plugin ditulis dalam Kotlin. Tidak memerlukan NDK. Build pertama setelah dipasang lebih lama.
- Lisensinya MPL-2.0. Pakai apa adanya; jangan mengubah kodenya.
- **Tidak menambah** library i18n, canvas, atau konversi gambar.

### 2.2 Build

- Ubuntu spesifikasi rendah, Node 24+, JDK 21, compileSdk/targetSdk 37, minSdk 26.
- `./gradlew`, tanpa Android Studio, uji di HP asli lewat USB.
- **Dilarang memasang NDK atau CMake.** Jika ada yang memintanya, berhenti dan tanyakan.
- `org.gradle.jvmargs=-Xmx2048m`, `org.gradle.workers.max=2`, `org.gradle.parallel=false`.

---

## 3. Logo kiri atas **[Diubah]** (L1)

- `.sw-brand-logo` di top bar mendapat `border-radius: 8px`. Ukuran tetap 28 px.
- File logo, ikon aplikasi, splash, dan loading screen **tidak diubah**.

---

## 4. Bahasa **[Baru]** (I1–I3)

### 4.1 Cakupan

- Kode bahasa: `id` (Indonesia) dan `en` (Inggris).
- Di v1.4.0 **tidak boleh ada teks antarmuka yang ditulis langsung** di komponen, halaman, atau service. Semua lewat kamus.
- Teks mencakup label, tombol, judul, toast, dialog, pesan error, keadaan kosong, `aria-label`, notifikasi, dan gambar share.

### 4.2 Struktur kamus

```
src/i18n/
├── id.ts      // sumber acuan
├── en.ts      // bertipe sama dengan id.ts
└── index.ts   // tipe Lang, t(lang), hook useT()
```

- `en` bertipe `typeof id`, sehingga kunci yang terlewat gagal saat `npm run typecheck`.
- Teks dengan angka atau variabel berupa fungsi, misalnya `days: (n) => ...`. Bahasa Inggris membedakan tunggal dan jamak ("1 day", "2 days").
- Bahasa aktif disimpan di Zustand. Komponen berlangganan lewat `useT()`, sehingga halaman yang sudah ada di DOM ikut berganti.
- Fungsi murni di `services/` dan `utils/` menerima parameter `lang: Lang = 'id'`. Nilai awal ini menjaga tes lama tetap lolos.

### 4.3 Penyimpanan bahasa

- Sumber utama: tabel `settings`, kunci `language`, nilai `id` atau `en`.
- Salinan: `localStorage` kunci `language`, dibaca sebelum database siap (loading screen dan pesan gagal database).
- Bila salinan belum ada, loading screen mengikuti bahasa perangkat: `navigator.language` berawalan `id` atau `in` berarti `id`, selain itu `en`.
- `document.documentElement.lang` mengikuti bahasa aktif.

**Setelah impor cadangan:**

| Isi cadangan | Hasil |
|---|---|
| Ada `language` | Bahasa mengikuti cadangan |
| Tidak ada `language` (cadangan lama) | Bahasa saat ini dipertahankan dan ditulis ulang ke `settings` |

Impor mengganti seluruh tabel `settings`, jadi aturan kedua wajib ditangani.

### 4.4 Layar pilih bahasa (I2)

**Kapan tampil:** setelah loading screen, bila `settings` belum memiliki `language`. Ini berlaku untuk pasang baru **dan** pengguna lama yang memperbarui (satu kali).

**Tata letak** (layar penuh, di luar router, mengikuti tema aplikasi):

1. Ilustrasi gunung (dua lapis dengan puncak bersalju) dan matahari.
2. Sapaan besar (34 px, tebal).
3. Subjudul "Pilih bahasamu" / "Choose your language".
4. Dua kartu pilihan setinggi 64 px: "Bahasa Indonesia" dan "English". Terpilih: garis warna utama 2 px dan centang.
5. Tombol utama "Lanjut" / "Continue".

- **[Usulan]** Pilihan awal mengikuti bahasa perangkat.
- Memilih kartu langsung mengganti semua teks di layar ini.
- Kartu memakai `role="radio"` dalam `role="radiogroup"`. Konten aman dari status bar dan bilah navigasi, dan bisa digulir pada layar pendek.
- "Lanjut": simpan bahasa, jadwalkan ulang notifikasi, masuk ke aplikasi. Tombol nonaktif selama menyimpan. Bila gagal, tampilkan pesan dan tetap di layar ini.
- Back di layar ini menutup aplikasi. Layar tampil lagi saat dibuka.

**Animasi** (hanya `transform` dan `opacity`):

| Elemen | Gerakan | Waktu |
|---|---|---|
| Gunung depan | Naik dari bawah, `cubic-bezier(.2,.8,.2,1)` | 0,8 dtk |
| Gunung belakang | Sama | 0,8 dtk, tunda 0,15 dtk |
| Matahari | Terbit dan memudar masuk, `cubic-bezier(.2,.9,.3,1.3)` | 0,9 dtk, tunda 0,6 dtk |
| Sapaan | "Halo" dan "Hello" bergantian tiap 2 dtk, berhenti setelah pengguna memilih | transisi 0,25 dtk |

Jika `prefers-reduced-motion` aktif: tanpa animasi dan tanpa pergantian sapaan.

### 4.5 Pengaturan (I3)

- Bagian baru **"Bahasa" / "Language"** di bawah "Tema".
- Radio: "Bahasa Indonesia", "English" (nama bahasa tidak diterjemahkan).
- Berlaku langsung tanpa memulai ulang, termasuk notifikasi.

### 4.6 Yang diterjemahkan

| Diterjemahkan | Tidak diterjemahkan |
|---|---|
| Semua teks antarmuka | Nama, deskripsi, dan satuan custom buatan pengguna |
| Satuan bawaan (hanya tampilannya) | Nama milestone (tetap Inggris) dan "Streakwise" |
| Nama warna dan kategori ikon | Nama file cadangan dan isi `.streakwise` |
| `aria-label` ikon | Pemilih tanggal dan jam bawaan Android (ikut bahasa HP) |

- Satuan tersimpan **tidak berubah** (`kali`, `menit`, `jam`, `langkah`, `meter`, `km`). Tampilan Inggris: times, minutes, hours, steps, meters, km. **[Usulan]** Bentuk tunggal dipakai bila target = 1.
- "gelas", "halaman", dan satuan custom lain tampil apa adanya.
- `aria-label` ikon berbahasa Inggris memakai kata kunci Inggris pertama dengan huruf awal kapital. Metadata ikon tidak perlu ditambah.
- Pencarian ikon tetap mencocokkan kedua bahasa, termasuk nama kategori dalam dua bahasa.

### 4.7 Format

| Hal | `id` | `en` |
|---|---|---|
| Angka | `5.000` · `2,5` | `5,000` · `2.5` |
| Hari singkat | Sen Sel Rab Kam Jum Sab Min | Mon Tue Wed Thu Fri Sat Sun |
| Bulan singkat | Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des | Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec |
| Tanggal | Senin, 28 Des 2026 | Monday, Dec 28, 2026 |
| Rentang (share) | 5 Okt – 31 Des 2026 | Oct 5 – Dec 31, 2026 |
| Jam | 09.00 | 09:00 |

- Minggu tetap dimulai hari Senin.
- Aturan mengetik angka tidak berubah di kedua bahasa: koma atau titik berarti desimal, tanpa pemisah ribuan.

### 4.8 Glosarium

Pakai istilah ini secara konsisten. Istilah lain diterjemahkan mengikuti gaya yang sama: singkat dan wajar.

| Indonesia | Inggris |
|---|---|
| Kebiasaan · Progres · Blokir · Fokus | Habits · Progress · Block · Focus |
| Blokir Aplikasi · Segera Hadir | App Block · Coming soon |
| Arsip / Arsipkan · Pulihkan · Hapus | Archive · Restore · Delete |
| Tunda · Akhiri penundaan · Sedang ditunda | Snooze · End snooze · Snoozed |
| Pengaturan · Tema (Sistem, Gelap, Terang) | Settings · Theme (System, Dark, Light) |
| Simpan · Batal · Selesai · Lanjut | Save · Cancel · Done · Continue |
| Ya/Tidak · Hitungan · Target harian · Satuan | Yes/No · Count · Daily target · Unit |
| Cara check · Tambah 1 · Input total | Check method · Add 1 · Enter total |
| Setiap hari · Hari tertentu · X kali seminggu | Every day · Specific days · X times a week |
| Waktu kebiasaan · Pengingat · Ingatkan | Habit time · Reminder · Remind me |
| Total repetisi · Tingkat keberhasilan | Total repetitions · Success rate |
| Streak saat ini · Streak tertinggi · Hari sempurna | Current streak · Best streak · Perfect days |
| Lihat semua · Milestone diraih! | See all · Milestone unlocked! |
| Ekspor data · Impor data | Export data · Import data |
| X dari Y selesai | X of Y done |
| Mulai dari satu langkah kecil. | Start with one small step. |
| Tinggal sedikit lagi. | Almost there. |
| Puncak hari ini tercapai. | You reached today's summit. |
| Tidak ada jadwal hari ini. | Nothing scheduled today. |

### 4.9 Notifikasi

- Isi mengikuti bahasa aktif: "Saatnya pukul 09.00" / "It's time: 09:00", "5 menit lagi, pukul 09.00" / "In 5 minutes, at 09:00".
- Judul tetap nama kebiasaan.
- Saat bahasa berganti: batalkan dan jadwalkan ulang semua pengingat, lalu perbarui nama dan deskripsi channel (ID channel tetap).

---

## 5. Share kebiasaan **[Baru]** (S1)

### 5.1 Alur

- Tombol share di Overview membuka halaman share (`IonModal` layar penuh di atas Overview). Toast "Segera Hadir" dihapus.
- Menutup halaman share kembali ke Overview.
- Hanya ada **satu jenis gambar**: card berisi heatmap.

### 5.2 Tata letak halaman

```
┌────────────────────────────┐
│ ✕          Bagikan         │
│      ┌──────────────┐      │
│      │  pratinjau   │      │
│      │   gambar     │      │
│      └──────────────┘      │
│ ( Latar Card Data Milestone)│
│  panel sesuai tab (166 px) │
│ [ Unduh ]      [ Bagikan ] │
└────────────────────────────┘
```

- Pratinjau mengisi sisa tinggi dan menjaga rasio. Perubahan pilihan langsung terlihat, tanpa tombol "Terapkan".
- Panel bawah bersudut 28 px. Tinggi panel tetap agar pratinjau tidak melompat.
- Tombol aksi setinggi 52 px, berbentuk pil. "Bagikan" memakai warna utama, "Unduh" bergaris.
- Halaman mengikuti tema aplikasi. Aman dari status bar dan bilah navigasi, dan tidak bergulir ke samping pada lebar 360 dp.
- Area sentuh minimal 48 × 48. Pilihan aktif memakai `aria-pressed` atau `aria-selected`.

### 5.3 Kontrol

| Tab | Isi |
|---|---|
| **Latar** | 8 thumbnail 58 × 82 (radius 14) dengan nama, digulir ke samping. Terpilih bercincin warna utama |
| **Card** | Tema: Gelap / Terang · Rasio: Story / Post / Kotak (dengan gambar bentuk) · Rentang: 3 / 6 / 12 bln |
| **Data** | 8 tombol nyala/mati dalam grid 3 kolom |
| **Milestone** | Penghitung "n dari 4 dipilih" dan daftar badge yang sudah diraih |

Label Inggris: Background, Card, Data, Milestone · Theme, Ratio, Range · Dark, Light · Story, Post, Square · 3 mo, 6 mo, 12 mo · Download, Share.

### 5.4 Nilai awal

| Pilihan | Nilai awal |
|---|---|
| Latar | Fajar |
| Tema card | **[Usulan]** Mengikuti tema aplikasi saat ini |
| Rasio | Story (9:16) |
| Rentang | 3 bulan |
| Data aktif | Nama, Tanggal, Repetisi, Streak, Terbaik, Keberhasilan |
| Data mati | Bulan ini, Hari berjalan |
| Milestone | Tidak ada yang dipilih |

**Tema card hanya mengubah card.** Latar tidak ikut berubah.

### 5.5 Kanvas dan penempatan

- Lebar 1080 px. Tinggi: Story 1920, Post 1350, Kotak 1080. Hasil PNG.
- Urutan lapisan: latar → butiran halus (`feTurbulence`, opacity 0,07) → card → watermark.
- Card lebar 900 px. Semua isi berada **di dalam satu card**.

Penempatan (`cardH` = tinggi asli card, `H` = tinggi kanvas):

```
k    = min(1, (H − 72 − 200) / cardH)    // skala
free = H − cardH × k
y    = max(72, min(free / 2.618, free − 200))
x    = 540 − 450 × k
```

- `free / 2.618` membagi ruang atas : bawah = 1 : 1,618 bila ruangnya cukup.
- Bila `k < 0,75`, tampilkan petunjuk di atas pratinjau: "Isi padat. Rasio Story lebih mudah dibaca." / "This is a lot for this ratio. Story reads better."

### 5.6 Card

Radius 56, padding 64 (lebar isi 772), bayangan (dy 26, blur 30, opacity 0,34), garis tepi 2 px opacity 0,08.

| Warna | Gelap | Terang |
|---|---|---|
| Latar card | `#1A1210` | `#FFFFFF` |
| Teks | `#F8F1EC` | `#17100E` |
| Teks kedua | `#AE9F97` | `#77695F` |
| Kotak kosong | `#352924` | `#EAE3DF` |
| Garis pemisah | `#33271F` | `#EDE7E3` |

**Urutan isi:** header → heatmap → statistik → milestone. Tidak ada angka besar di atas heatmap. Semua bagian rata pada satu garis kiri.

**Header**

- Kotak ikon 104 × 104, radius 30, warna kebiasaan. Warna ikon dari `getContrastIconColor`.
- Nama 52 px tebal; di bawahnya rentang tanggal 30 px.
- Nama yang terlalu panjang dipotong dengan "…" (maksimal lebar 640 px, diukur dengan `measureText`).
- Nama mati: tanggal tetap tampil di samping ikon. Nama dan Tanggal mati: seluruh header disembunyikan.
- Rentang tanggal: dari yang paling akhir antara awal rentang dan tanggal mulai, sampai hari ini.
- Jarak ke heatmap 56 px. Garis pemisah: 52 px di atas, 46 px di bawah.

### 5.7 Heatmap

- Rentang tetap **13, 26, atau 52 minggu** (3, 6, 12 bulan), berakhir di minggu berjalan. Minggu mulai Senin.
- Pakai `buildHeatmapGrid` yang sudah ada. Jangan menulis logika heatmap baru.
- 12 bulan: dua baris berisi 26 minggu, yang lebih lama di atas, jarak 32 px.
- Label hari (Sen, Rab, Jum, Min) di kolom kiri selebar 72 px. Label bulan 26 px di atas.
- Lewati label bulan pertama bila label berikutnya kurang dari 3 kolom, dan label yang jatuh di kolom terakhir.
- Ukuran: `P = 700 / (kolom − 0,17)`, sisi kotak `0,83 P`, radius `0,24 × sisi`. Tepi kanan kotak sejajar dengan tepi isi.
- Hari mendatang tidak digambar. Hari sebelum tanggal mulai: warna kosong dengan opacity 0,45.
- Kebiasaan hitungan memakai level 0–4 dari `getHeatmapLevel`. Campuran warna dengan warna kosong: 30%, 50%, 72%, 100%.
- **[Usulan]** Pada card Terang, bila kontras warna kebiasaan terhadap putih di bawah 2 : 1, campur warnanya dengan 20% `#17100E` agar kotak terisi tetap terbaca.

### 5.8 Statistik

| Tombol | Label di card (`id` / `en`) | Nilai | Satuan |
|---|---|---|---|
| Repetisi | Total repetisi / Total repetitions | `totalRepetitions` | – |
| Streak | Streak saat ini / Current streak | `currentStreak` | hari / days |
| Terbaik | Streak tertinggi / Best streak | `bestStreak` | hari / days |
| Keberhasilan | Keberhasilan / Success rate | `formatSuccessRate` | – |
| Bulan ini | Bulan ini / This month | Jumlah hari selesai bulan kalender berjalan | hari / days |
| Hari berjalan | Hari berjalan / Days active | Tanggal mulai sampai hari ini, inklusif | – |

- Angka harus sama dengan yang ditampilkan Overview (`calculateHabitStats`).
- Urutan tetap seperti tabel. Kolom: 1–3 item = sejumlah item; 4 item = 2; 5–6 item = 3.
- Angka 76 px tebal, satuan 30 px, label 30 px warna teks kedua. Tinggi baris 156 px.
- Semua mati: bagian statistik dan garisnya disembunyikan.

### 5.9 Milestone

- Opsional. Hanya badge yang **sudah diraih** kebiasaan itu yang bisa dipilih (`evaluateHabitMilestones`).
- Maksimal 4. Memilih yang kelima menampilkan toast "Maksimal 4 milestone." / "Up to 4 milestones."
- Di card: 4 kolom sama lebar, badge 128 × 144 rata kiri kolom, nama 28 px tebal di bawahnya. Urutan mengikuti `ALL_MILESTONES`.
- Gambar badge dari `MILESTONE_BADGE_MAP` dan `HEX_PATH` (ekspor dari `MilestoneBadge.tsx`).
- Belum ada badge: panel menampilkan "Belum ada milestone yang diraih." / "No milestones yet."

### 5.10 Latar

| Kunci | Nama `id` / `en` | Gaya | Warna watermark |
|---|---|---|---|
| `fajar` | Fajar / Dawn | Langit pagi, matahari, punggung gunung | `#FFFFFF` |
| `malam` | Malam / Night | Bintang dan aurora | `#FFFFFF` |
| `kontur` | Kontur / Contour | Garis topografi | `#F1F5E4` |
| `sutra` | Sutra / Silk | Garis emas bergelombang | `#FFE7C7` |
| `prisma` | Prisma / Prism | Gradien mesh | `#FFFFFF` |
| `bara` | Bara / Ember | Cahaya hangat dan percikan | `#FFE9D6` |
| `kabut` | Kabut / Mist | Gunung pucat berkabut | `#FFFFFF` |
| `warna` | Warna habit / Habit color | Gradien dari warna kebiasaan | `#FFFFFF` |

- Digambar dengan SVG di kode; tanpa file gambar. Hasilnya selalu sama untuk pilihan yang sama (pengacak ber-seed).
- `warna` di mockup memakai biru. Di aplikasi: gradien `campur(warna, #FFFFFF 25%)` → `warna` → `campur(warna, #17100E 65%)`.
- Thumbnail memakai fungsi yang sama dengan `viewBox` 1080 × 1530. Garis `kontur` dan `sutra` dipertebal pada thumbnail saja.
- ID gradien harus unik per SVG. Bersihkan karakter khusus dari `useId()` sebelum dipakai di `url(#...)`.

### 5.11 Watermark

- **Di luar card**, kiri bawah: logo resmi 76 × 76 (radius 19) dan "Streakwise" 44 px tebal.
- `x = max(72, min(xCard, 200))`, `y = H − 132`.
- Teks berbayang tipis. Selalu tampil; tidak bisa dimatikan.

### 5.12 Merender gambar

Pratinjau dan hasil ekspor berasal dari **SVG yang sama**.

- `ShareImage` adalah komponen React yang menghasilkan `<svg viewBox="0 0 1080 H">`.
- Perhitungan tata letak berupa fungsi murni agar bisa dites.
- Ekspor: salin node SVG → set `width`/`height` → `XMLSerializer` → `Image` (data URL, tunggu `onload`) → canvas 1080 × H → `toDataURL('image/png')`.

SVG yang diekspor tidak bisa membaca apa pun dari halaman. Karena itu:

| Aturan | Alasan |
|---|---|
| Tanpa class CSS, variabel CSS, atau `color-mix`; semua warna berupa hex | Gaya halaman tidak ikut terbawa |
| Logo diimpor dengan `streakwise.svg?inline` | File eksternal tidak dimuat |
| Ikon Ionicons dikonversi: ganti class `ionicon-fill-none` menjadi `fill="none"` dan `ionicon-stroke-width` menjadi `stroke-width="32"`, dengan `fill`/`stroke` berwarna eksplisit | Tanpa ini ikon outline tampil sebagai blok hitam |
| Font sistem (`Roboto, system-ui, sans-serif`) | Web font tidak ikut |
| Nama kebiasaan dirender sebagai teks React, bukan string HTML | Karakter `<` atau `&` tidak merusak gambar |

### 5.13 Unduh

1. Render PNG.
2. `MediaSaver.checkPermissions()`, lalu `requestPermissions()` bila perlu.
3. `MediaSaver.savePhoto({ path: dataUrl, albumIdentifier: 'Streakwise', fileName })`.
4. Toast "Gambar tersimpan di galeri." / "Image saved to your gallery."

- File berada di `Pictures/Streakwise/`.
- Nama: `streakwise-{nama}-YYYYMMDD-HHmm.png`. `{nama}` huruf kecil, selain huruf dan angka menjadi `-`, maksimal 30 karakter, kosong menjadi `habit`.
- Manifest ditambah, hanya untuk Android 8–9:

```xml
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />
```

Android 10 ke atas tidak memerlukan izin.

### 5.14 Bagikan

1. Render PNG.
2. Tulis ke `Directory.Cache` (`share/<nama file>`, base64 tanpa awalan data URL) dengan `@capacitor/filesystem`.
3. `Share.share({ files: [uri] })`.

- Membatalkan lembar bagikan tidak menampilkan error (pakai `isShareCanceledError`).
- Selama proses, kedua tombol nonaktif dan tombol yang ditekan menampilkan spinner.

| Gagal | Pesan `id` / `en` |
|---|---|
| Render | Gagal membuat gambar. / Couldn't create the image. |
| Simpan | Gagal menyimpan gambar. / Couldn't save the image. |
| Izin ditolak | Izin penyimpanan ditolak. Aktifkan di Pengaturan Android. / Storage permission denied. Turn it on in Android Settings. |
| Bagikan | Gagal membagikan gambar. / Couldn't share the image. |

---

## 6. Tombol back

Urutan v1.3.0 tetap berlaku. Tambahan:

- Halaman share adalah satu lapisan di atas Overview. Back menutupnya saja. Ikuti pola modal anak di `HabitOverviewModal.tsx` (misalnya Edit tanggal).
- Back di layar pilih bahasa menutup aplikasi (4.4).
- Tetap pakai `ionBackButton` / `useBackButton`. Jangan menambah `App.addListener('backButton')`.

---

## 7. Data dan kompatibilitas

- Skema tetap versi 3 dan cadangan tetap `formatVersion` 1. Jika perubahan skema ternyata diperlukan, berhenti dan tanyakan.
- Satu-satunya data baru: `settings.language`.
- Cadangan v1.3.0 dan JSON lama tetap bisa diimpor.
- Memasang v1.4.0 di atas v1.3.0 tidak mengubah kebiasaan, riwayat, badge, atau pengaturan lama.

---

## 8. Struktur file **[Usulan]**

```
src/
├── i18n/{id.ts, en.ts, index.ts}
├── pages/LanguagePickerPage.tsx
├── components/share/
│   ├── ShareModal.tsx        // halaman dan kontrol
│   └── ShareImage.tsx        // SVG card, watermark
└── services/
    ├── shareLayout.ts        // fit, kolom statistik, heatmap, warna, ikon, nama file
    ├── shareBackgrounds.ts   // 8 latar (dari mockup)
    └── shareExport.ts        // PNG, unduh, bagikan
```

---

## 9. Pengujian

**Vitest baru:**

- Kunci dan jenis nilai `id` dan `en` sama.
- Format angka, tanggal, dan tunggal/jamak per bahasa.
- Isi notifikasi per bahasa.
- Impor tanpa `language` mempertahankan bahasa saat ini.
- Penempatan card untuk 3 rasio; kolom statistik 1–6 item.
- Rentang heatmap 13/26/52 minggu (pergantian tahun) dan aturan label bulan.
- Campuran warna, konversi ikon, dan nama file.

Semua tes lama tetap lolos.

**Uji di HP:**

- Semua layar dalam dua bahasa: tidak ada teks tertinggal atau terpotong pada lebar 360 dp.
- PNG hasil unduh: ikon, logo, latar, dan butiran tampil sama dengan pratinjau.
- Nama panjang, nama dengan `&` dan `<`, kebiasaan baru tanpa data, kebiasaan hitungan, dan 18 warna pada card Gelap dan Terang.
- Card penuh (6 statistik, 4 badge, 12 bulan) pada rasio Kotak tidak terpotong.

---

## 10. Kriteria selesai

- [ ] Logo top bar bersudut 8 px.
- [ ] Layar pilih bahasa tampil sekali, pada pasang baru dan pembaruan.
- [ ] Bahasa bisa diganti di Pengaturan dan langsung berlaku, termasuk notifikasi.
- [ ] Tidak ada teks Indonesia saat bahasa Inggris aktif (kecuali data pengguna dan pemilih tanggal/jam Android).
- [ ] Tombol share membuka halaman share; 4 tab berfungsi.
- [ ] 8 latar, 3 rasio, 3 rentang, dan tema card berfungsi.
- [ ] Unduh menyimpan PNG ke galeri; Bagikan membuka lembar bagikan.
- [ ] Hasil PNG sama dengan pratinjau.
- [ ] Back sesuai bagian 6.
- [ ] `npm run typecheck` dan `npm test` lolos.
- [ ] Dipasang di atas v1.3.0 tanpa kehilangan data; pasang baru berjalan normal.
- [ ] Versi `1.4.0` sama di loading screen, Pengaturan, dan info aplikasi.
- [ ] Build release tanpa NDK berjalan di HP.
- [ ] `main` memiliki tag `v1.4.0`.

---

## 11. Urutan pengerjaan

| Tahap | Pekerjaan | Lolos bila |
|---|---|---|
| 0 | Branch, tes dan typecheck dasar | Semua lolos sebelum ada perubahan |
| 1 | Logo, fondasi i18n, format | Tes i18n lolos |
| 2 | Layar pilih bahasa, Pengaturan, aturan impor | Pilihan tersimpan dan berlaku |
| 3 | Terjemahan: halaman Kebiasaan, form, sheet | Area itu bersih dalam bahasa Inggris |
| 4 | Terjemahan: sisanya | Seluruh aplikasi bersih dalam bahasa Inggris |
| 5 | Layout share, latar, `ShareImage`, tes | Tes lolos |
| 6 | Halaman share dan kontrol | Pratinjau benar di HP |
| 7 | Unduh dan bagikan | PNG benar di galeri |
| 8 | Regresi, versi, README, CHANGELOG, rilis | Semua kriteria bagian 10 |

---

## 12. Versi dan rilis

- `version` di `package.json`: `1.4.0`. **`versionCode` = 5** di `android/app/build.gradle`.
- ID aplikasi dan keystore harus sama dengan v1.3.0. Jangan menghapus aplikasi lama untuk mengatasi gagal pasang, karena data akan hilang.
- Kerjakan di `feature/v1.4.0` (dari `develop`), gabungkan ke `develop`, lalu ke `main`, lalu tag `v1.4.0`.
- APK rilis: `Streakwise-1.4.0.apk`, dilampirkan pada GitHub Release `v1.4.0` agar tombol unduh di README mengarah ke versi terbaru.