# PRD Streakwise (v1.3.0)

Dokumen ini adalah pembaruan dari v1.2.0, yang **sudah dibangun**. Jangan membangun ulang aplikasi: baca kode yang ada lebih dulu, lalu kerjakan hanya perubahan v1.3.0.

| Tanda | Arti |
|---|---|
| **[Baru]** | Belum ada di v1.2.0 |
| **[Diubah]** | Sudah ada, tampilan atau perilakunya berubah |
| **[Usulan]** | Rincian yang belum diputuskan secara eksplisit. Ubah atau hapus bila tidak cocok |

Bagian tanpa tanda, serta semua hal yang tidak disebut di sini, tetap mengikuti PRD v1.2.0.

**Daftar isi:** 1 Ringkasan · 2 Lingkungan · 3 Habit Form · 4 Heatmap Overview · 5 Lisensi dan README · 6 Tombol back · 7 Data · 8 Kriteria selesai · 9 Urutan pengerjaan · 10 Versi dan Git · Lampiran A

---

## 1. Ringkasan

Streakwise adalah aplikasi habit tracker Android yang terinspirasi dari Atoms (Atomic Habits).

### 1.1 Tujuan v1.3.0

- Habit Form terlihat rapi, ringkas, dan mudah dipakai.
- Ikon lebih mudah dicari dalam bahasa Indonesia maupun Inggris.
- Satuan habit hitungan lebih sesuai dan mudah dipilih.
- Heatmap Overview lebih proporsional.
- Project memiliki lisensi yang jelas.

### 1.2 Daftar perubahan

| Kode | Jenis | Perubahan | Bagian |
|---|---|---|---|
| F1 | Diubah | Pilihan di Habit Form menjadi tab tersambung | 3.3 |
| F2 | Diubah | Pemilih warna berbentuk kotak dan lebih ringkas | 3.4 |
| F3 | Diubah | Nama ikon disembunyikan, pencarian memakai metadata | 3.5 |
| F4 | Diubah | Daftar satuan baru dengan pop up bawah | 3.6 |
| O1 | Diubah | Sel heatmap Overview diperkecil | 4 |
| L1 | Baru | Lisensi MIT | 5 |

### 1.3 Di luar cakupan

- Perubahan aturan perhitungan, skema database, dan format cadangan.
- Format tampilan tanggal dan jam di form.
- App block, widget, timer fokus, dan share habit.
- Dependensi baru.

---

## 2. Lingkungan

### 2.1 Tech stack

Tidak berubah: TypeScript, React, Vite, Ionic React 9 (mode `md`), Capacitor 9, `@capacitor-community/sqlite`, Zustand, date-fns, Recharts, Ionicons, `fflate`, Vitest. Styling memakai CSS dan variabel tema Ionic, tanpa Tailwind.

### 2.2 Build

- Ubuntu spesifikasi rendah, Node 24 atau lebih baru, JDK 21, compileSdk/targetSdk 37, minSdk 26.
- Gradle wrapper proyek (`./gradlew`), tanpa Android Studio, uji di HP asli lewat USB.
- **Dilarang memasang NDK atau CMake.** Jika ada yang memintanya, berhenti dan tanyakan.
- `org.gradle.jvmargs=-Xmx2048m`, `org.gradle.workers.max=2`, `org.gradle.parallel=false`.

### 2.3 Bahasa dan gaya

- Antarmuka berbahasa Indonesia.
- Label baru: **Pilih satuan**, **Custom**, **Nama satuan**, **Gunakan**, **Cari ikon**, **Lisensi MIT**.
- Warna tema mengikuti v1.2.0: utama `#F97316`, teks di atas warna utama `#17100E`.

---

## 3. Habit Form

### 3.1 Susunan field

| Urutan | Field | Wajib | Bentuk kontrol |
|---|---|---|---|
| 1 | Nama | Ya | Kolom teks |
| 2 | Ikon | Ya | Ikon terpilih + "Pilih ikon" |
| 3 | Warna | Ya | Grid kotak 3 × 6 **[Diubah]** |
| 4 | Tipe | Ya | Tab tersambung **[Diubah]** |
| 4a | Target harian | Hitungan | Kolom angka |
| 4b | Satuan | Hitungan | Tombol drop-down + sheet **[Diubah]** |
| 4c | Cara check | Hitungan | Tab tersambung **[Diubah]** |
| 5 | Frekuensi | Ya | Tab tersambung **[Diubah]** |
| 6 | Tanggal mulai | Ya | Sama seperti v1.2.0 |
| 7 | Waktu kebiasaan | Ya | Sama seperti v1.2.0 |
| 8 | Pengingat | Tidak | Sama seperti v1.2.0 |
| 9 | Deskripsi | Tidak | Kolom teks |

```
┌────────────────────────────────┐
│ BATAL   Habit baru      SIMPAN │
│ Nama *                         │
│ [______________________________]│
│ [💧]  Pilih ikon               │
│ Warna *                        │
│  ■    ■    ■    ■    ■    ■    │
│  ■    ■    ■    ■    ■    ■    │
│  ■    ■    ■    ■    ■    ■    │
│ Tipe *                         │
│ ┌──────────────┬──────────────┐│
│ │   Ya/Tidak   │   Hitungan   ││
│ └──────────────┴──────────────┘│
│ Satuan                         │
│ [ km                        ⌄ ]│
│ Frekuensi *                    │
│ ┌─────────┬─────────┬─────────┐│
│ │ Setiap  │  Hari   │ X kali  ││
│ │  hari   │tertentu │seminggu ││
│ └─────────┴─────────┴─────────┘│
└────────────────────────────────┘
```

Wireframe hanya menunjukkan bentuk; urutan field mengikuti tabel.

### 3.2 Tata letak

- Jarak label ke kontrol: **8 px**.
- Jarak antar field: **16 px**.
- Margin halaman: 16 px. Semua kontrol sejajar dengan tepi label.
- Area sentuh minimal 48 × 48.
- Tidak boleh ada gulir ke samping pada layar 360 dp.

### 3.3 Tab tersambung **[Diubah]** (F1)

| Field | Pilihan | Jenis pilihan |
|---|---|---|
| Tipe | Ya/Tidak, Hitungan | Tunggal |
| Cara check | Tambah 1, Input total | Tunggal |
| Frekuensi | Setiap hari, Hari tertentu, X kali seminggu | Tunggal |
| **[Usulan]** Hari (untuk "Hari tertentu") | Sen sampai Min | Boleh lebih dari satu |

- Satu wadah persegi panjang, lebar 100% dari elemen induk.
- Segmen sama lebar dan saling menempel, dipisahkan garis 1 px, tanpa celah.
- Sudut membulat hanya di sisi luar wadah. **[Usulan]** Radius 8 px.
- Tinggi minimal 48 px; semua segmen dalam satu wadah sama tinggi.
- Aktif: isian warna utama, teks `#17100E`. Tidak aktif: latar card, warna teks biasa.
- Teks di tengah, boleh dua baris, tidak boleh terpotong.
- Satu komponen `SegmentedField` dipakai ulang. Boleh memakai `IonSegment` bila hasilnya sesuai spesifikasi.
- Aksesibilitas: pilihan tunggal memakai `role="radiogroup"` dan `aria-checked`; pilihan hari memakai `aria-pressed`.

### 3.4 Pemilih warna **[Diubah]** (F2)

- Tetap 18 warna, urutan dan kode warna sama seperti v1.2.0 bagian 6.4.
- Grid 6 kolom × 3 baris selebar form, bentuk kotak.
- **[Usulan]** Ukuran visual 32 × 32 px, radius 8 px.
- Area sentuh 48 × 48, tidak tumpang tindih, tanpa jarak tambahan antar baris.
- Terpilih: cincin luar berbentuk kotak dan centang di tengah. Warna centang kontras minimal 3 : 1.
- Label teks tiap warna untuk aksesibilitas tetap ada.
- Nilai warna yang tersimpan tidak berubah.

### 3.5 Ikon dan metadata **[Diubah]** (F3)

**Tampilan**

- Nama ikon tidak ditampilkan, baik di pemilih maupun di form.
- Judul kategori, kolom "Cari ikon", grid 5 kolom, dan penanda ikon terpilih tetap ada.
- Tiap ikon tetap punya `aria-label` berbahasa Indonesia (tidak terlihat).

**Data**

```ts
interface HabitIcon {
  name: string;       // nama Ionicons, sama dengan yang tersimpan
  label: string;      // hanya untuk aria-label
  category: string;
  keywords: {
    id: string[];     // minimal 2
    en: string[];     // minimal 2
  };
}
```

- Metadata disimpan di kode, bukan di database. Daftarnya ada di Lampiran A.
- Ikon pengganti yang ada di kode tetapi tidak ada di lampiran diberi metadata dengan pola yang sama.

**Pencarian**

- Mencocokkan `keywords.id`, `keywords.en`, `label`, dan nama kategori.
- Cocok sebagian, tidak membedakan huruf besar dan kecil, spasi awal dan akhir diabaikan.
- Lebih dari satu kata: semua kata harus cocok.
- Kolom kosong menampilkan semua ikon. Tanpa hasil: "Ikon tidak ditemukan".

### 3.6 Satuan habit hitungan **[Diubah]** (F4)

**Pilihan:** kali, menit, jam, langkah, meter, km, dan Custom. Awal: kali.

**Tombol satuan**

- Bentuk drop-down: lebar 100%, tinggi minimal 48 px, satuan terpilih di kiri, `chevron-down` di kanan.

**Pop up bawah**

```
┌──────────────────────────────┐
│             ▬▬▬              │
│ Pilih satuan                 │
│ kali                       ✓ │
│ menit                        │
│ jam                          │
│ langkah                      │
│ meter                        │
│ km                           │
│ Custom                     › │
└──────────────────────────────┘
```

- `IonModal` bentuk sheet; tiap baris minimal 48 px, tanpa radio button.
- Mengetuk satuan memilihnya dan langsung menutup sheet.
- "Custom" membuka kolom "Nama satuan" (1–12 karakter) dan tombol "Gunakan". Spasi awal dan akhir dibuang; kosong tidak diterima.
- Keyboard HP tidak boleh menutupi kolom dan tombol "Gunakan".
- **[Usulan]** Satuan custom yang sudah dipakai habit lain tampil di atas baris "Custom".
- **[Usulan]** Teks custom yang sama dengan satuan bawaan (tanpa membedakan huruf besar/kecil) dianggap satuan bawaan.
- Back, geser ke bawah, atau ketuk luar menutup tanpa mengubah pilihan.

**Data lama**

- "gelas" dan "halaman" tidak lagi menjadi satuan bawaan.
- Habit yang memakainya **tidak diubah** dan diperlakukan sebagai custom.
- Membuka lalu menyimpan habit tanpa mengganti satuan tidak boleh memunculkan konfirmasi ubah satuan.
- Aturan ubah satuan tetap mengikuti v1.2.0 bagian 6.3, tanpa konversi antar satuan.

---

## 4. Heatmap Overview **[Diubah]** (O1)

Di v1.2.0 sel berukuran 18 px dan masih terlalu besar di HP.

| Bagian | v1.2.0 | v1.3.0 **[Usulan]** |
|---|---|---|
| Ukuran sel | 18 px | **12 px** |
| Jarak antar sel | 4 px | **3 px** |
| Radius sel | 4 px | **3 px** |
| Teks label | mengikuti kode | **11 px** |

- Berlaku hanya untuk heatmap di Overview. Heatmap card dan heatmap gabungan tidak berubah.
- Label hari tetap di kiri dan sejajar dengan barisnya.
- Label bulan tidak boleh bertumpuk; bulan yang hanya punya satu kolom di tepi awal boleh tanpa label.
- Tetap: rentang 6 bulan, posisi gulir awal paling kanan, hari ini berbingkai, level kecerahan habit hitungan.
- Ketukan dipetakan ke sel terdekat dari posisi sentuh pada SVG, lalu tanggal dan status tampil seperti v1.2.0.
- Jika semua kolom muat, tidak perlu gulir. Tinggi card mengikuti isi.

---

## 5. Lisensi dan README

### 5.1 Lisensi MIT **[Baru]** (L1)

- File `LICENSE` di root repo, berisi teks MIT standar (file disediakan).
- `Copyright (c) 2026 Davi Firdaus`.
- `package.json`: `"license": "MIT"`.
- **[Usulan]** Pengaturan bagian "Tentang" menampilkan "Lisensi MIT".

### 5.2 README

`README.md` (Indonesia) dan `README.en.md` (Inggris) disusun terpisah dari PRD ini. AI Agent tidak menulis atau mengubahnya kecuali diminta.

---

## 6. Tombol back

Urutan v1.2.0 bagian 3.3 tetap berlaku. Tambahan: sheet "Pilih satuan" adalah satu lapisan. Jika kolom Custom sedang terbuka, satu kali back kembali ke daftar satuan.

---

## 7. Data dan kompatibilitas

- Tidak ada perubahan skema atau migrasi. Jika ternyata diperlukan, berhenti dan tanyakan.
- Nama ikon, kode warna, dan satuan yang tersimpan tidak diubah.
- Cadangan `.streakwise` tetap `formatVersion` 1. Cadangan v1.2.0 harus bisa diimpor, termasuk satuan "gelas" dan "halaman".

---

## 8. Kriteria Selesai

**Habit Form**

- [ ] Tipe, Cara check, dan Frekuensi berupa tab tersambung selebar 100% dengan segmen sama rata.
- [ ] Label tidak mepet; teks tidak terpotong pada layar 360 dp.
- [ ] 18 warna tampil sebagai kotak 6 × 3; warna habit lama tetap.
- [ ] Nama ikon tidak terlihat; pencarian bekerja dalam bahasa Indonesia dan Inggris.
- [ ] Tujuh pilihan satuan tersedia lewat pop up bawah; habit "gelas" dan "halaman" tetap utuh.

**Overview**

- [ ] Sel heatmap lebih kecil, label sejajar, sel tetap bisa diketuk.

**Regresi dan rilis**

- [ ] `LICENSE` ada di repo dan `package.json` memuat lisensi.
- [ ] Back sesuai bagian 6.
- [ ] Tema Sistem, Gelap, dan Terang benar.
- [ ] Memasang v1.3.0 di atas v1.2.0 berhasil dan data tetap ada.
- [ ] Pasang baru berjalan normal.
- [ ] Semua tes Vitest lolos; build release tanpa NDK berjalan di HP.
- [ ] Versi `1.3.0` sama di loading screen, Pengaturan, dan info aplikasi.
- [ ] `main` memiliki tag `v1.3.0`.

---

## 9. Urutan Pengerjaan

| Tahap | Pekerjaan | Lolos bila |
|---|---|---|
| 0 | Baca kode, buat branch dari `develop`, cadangkan data uji | Tes lama lolos, build berjalan |
| 1 | F1, F2 | Tampilan form benar di HP |
| 2 | F4 + tes | Satuan bisa dipilih, data lama aman |
| 3 | F3 + tes | Pencarian ID dan EN bekerja |
| 4 | O1 | Heatmap lebih kecil dan bisa diketuk |
| 5 | L1, versi, regresi, rilis | Semua kriteria bagian 8 |

**Tes Vitest baru:** pencarian ikon (ID, EN, banyak kata, tanpa hasil); 100 nama ikon unik dengan minimal 2 kata kunci per bahasa; satuan lama terbaca sebagai custom; validasi satuan custom.

---

## 10. Versi dan Git

- Versi `1.3.0`, satu sumber di `package.json`. **`versionCode` = 4.**
- ID aplikasi dan keystore harus sama dengan v1.2.0. Jangan menghapus aplikasi lama untuk mengatasi gagal pasang, karena data akan hilang.
- Pengembangan di `develop`; `main` hanya kode stabil. Commit setelah tahap dinyatakan lolos.
- Rilis: gabungkan `develop` ke `main`, lalu tag `v1.3.0`.

---

## Lampiran A: Kata Kunci Ikon

Format: `key` | Indonesia | Inggris. Ikon pengganti di luar daftar ini diberi kata kunci dengan pola yang sama.

### Kesehatan

- `water` | air, minum, hidrasi | water, drink, hydration
- `medkit` | obat, p3k | medicine, first aid
- `medical` | medis, dokter | medical, doctor
- `heart` | jantung, hati | heart, cardio
- `pulse` | denyut, nadi | pulse, heartbeat
- `thermometer` | suhu, demam | temperature, fever
- `bandage` | luka, perban | wound, bandage
- `eyedrop` | tetes mata, mata | eye drops, eye
- `body` | tubuh, postur | body, posture
- `scale` | timbang, berat badan | scale, weight

### Olahraga

- `barbell` | angkat beban, gym, otot | weightlifting, gym, muscle
- `fitness` | kebugaran, olahraga | fitness, workout
- `walk` | jalan kaki, jalan | walk, walking
- `bicycle` | sepeda, gowes | bicycle, cycling
- `football` | sepak bola, futsal | football, soccer
- `basketball` | basket, bola | basketball, ball
- `tennisball` | tenis, raket | tennis, racket
- `golf` | golf, lapangan | golf, course
- `footsteps` | langkah, jejak, lari | steps, footprint, running
- `stopwatch` | durasi, waktu | stopwatch, duration

### Makanan

- `restaurant` | makan, sarapan | meal, breakfast
- `cafe` | kopi, teh | coffee, tea
- `pint` | minuman, jus | beverage, juice
- `fast-food` | cepat saji, jajan | fast food, snack
- `pizza` | pizza, makanan | pizza, food
- `ice-cream` | es krim, manis | ice cream, sweet
- `fish` | ikan, protein | fish, protein
- `egg` | telur, sarapan | egg, breakfast
- `nutrition` | buah, sayur, gizi | fruit, vegetable, nutrition
- `basket` | belanja dapur, pasar | grocery, market

### Belajar

- `book` | buku, membaca | book, reading
- `library` | perpustakaan, koleksi | library, books
- `school` | sekolah, kuliah, belajar | school, college, study
- `pencil` | menulis, catat | writing, pencil
- `reader` | catatan, ringkasan | notes, summary
- `language` | bahasa, terjemah | language, translate
- `bulb` | ide, inspirasi | idea, inspiration
- `calculator` | hitung, matematika | calculate, math
- `flask` | sains, riset | science, research
- `newspaper` | berita, koran | news, newspaper

### Kerja

- `briefcase` | kerja, kantor | work, office
- `laptop` | laptop, komputer | laptop, computer
- `code-slash` | ngoding, program | coding, programming
- `terminal` | terminal, perintah | terminal, command
- `mail` | email, surat | email, inbox
- `calendar` | jadwal, kalender | schedule, calendar
- `checkbox` | tugas, selesai | task, done
- `clipboard` | daftar, rencana kerja | list, plan
- `time` | waktu, disiplin | time, clock
- `rocket` | proyek, target | project, launch

### Pikiran

- `bed` | tidur, istirahat | sleep, rest
- `moon` | malam, tidur awal | night, bedtime
- `sunny` | pagi, bangun | morning, sun
- `alarm` | alarm, pengingat | alarm, reminder
- `happy` | senang, suasana hati | happy, mood
- `flower` | meditasi, tenang | meditation, calm
- `journal` | jurnal, refleksi | journal, reflection
- `headset` | dengar, podcast | listen, podcast
- `sparkles` | syukur, spesial | gratitude, special
- `glasses` | kacamata, istirahat mata | glasses, eye rest

### Keuangan

- `wallet` | dompet, keuangan | wallet, finance
- `cash` | uang, menabung | money, saving
- `card` | kartu, bayar | card, payment
- `trending-up` | investasi, tumbuh | investment, growth
- `bar-chart` | laporan, grafik | report, chart
- `pie-chart` | anggaran, diagram | budget, pie chart
- `cart` | belanja, keranjang | shopping, cart
- `pricetag` | harga, diskon | price, discount
- `gift` | hadiah, sedekah | gift, giving
- `diamond` | impian, berharga | dream, valuable

### Rumah

- `home` | rumah, keluarga | home, house
- `trash` | sampah, buang | trash, garbage
- `shirt` | cucian, setrika | laundry, ironing
- `construct` | perbaikan, servis | repair, tools
- `hammer` | pertukangan, palu | carpentry, hammer
- `brush` | bersih, sapu | cleaning, sweep
- `key` | kunci, keamanan | key, security
- `cut` | gunting, potong rambut | scissors, haircut
- `paw` | hewan, kucing, anjing | pet, cat, dog
- `rose` | tanaman, kebun | plant, garden

### Sosial & Digital

- `people` | keluarga, teman | family, friends
- `person` | diri sendiri, pribadi | self, personal
- `call` | telepon, hubungi | call, phone
- `chatbubbles` | obrolan, diskusi | chat, discussion
- `hand-left` | menahan diri, berhenti | restraint, quit
- `thumbs-up` | apresiasi, pujian | appreciation, praise
- `phone-portrait` | hp, ponsel | phone, mobile
- `notifications-off` | senyap, tanpa notifikasi | mute, silent
- `power` | matikan layar, detoks | power off, detox
- `shield-checkmark` | komitmen, janji | commitment, promise

### Hobi & Alam

- `musical-notes` | musik, lagu | music, song
- `mic` | pidato, latihan bicara | speech, speaking
- `camera` | foto, kamera | photo, camera
- `color-palette` | menggambar, melukis | drawing, painting
- `game-controller` | game, bermain | game, gaming
- `film` | film, nonton | movie, watch
- `leaf` | alam, daun | nature, leaf
- `earth` | bumi, lingkungan | earth, environment
- `airplane` | perjalanan, liburan | travel, holiday
- `compass` | petualangan, arah | adventure, direction