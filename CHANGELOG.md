# Changelog

Semua perubahan penting pada proyek **Streakwise** dicatat di dokumen ini.

## [1.4.0] - 2027-01-01

Dukungan dua bahasa (Indonesia & Inggris), layar pilih bahasa, logo top bar membulat, dan fitur bagikan kebiasaan sebagai gambar PNG.

### Ditambahkan
- Dukungan Bahasa Indonesia (`id`) dan Bahasa Inggris (`en`) di seluruh antarmuka, format angka/tanggal/jam, pesan error, notifikasi, dan gambar share melalui kamus terpusat `src/i18n/`.
- Layar pilih bahasa (`LanguagePickerPage`) dengan ilustrasi gunung dan animasi (mendukung `prefers-reduced-motion`), tampil satu kali saat pertama dipakai atau setelah memperbarui dari versi lama.
- Pilihan **Bahasa / Language** di halaman Pengaturan yang berlaku langsung tanpa memulai ulang, termasuk pembaruan jadwal dan channel notifikasi.
- Fitur **Bagikan kebiasaan** (`ShareModal` & `ShareImage`): 8 latar SVG prosedural (termasuk `Warna habit`), 3 rasio (Story, Post, Kotak), tema card Gelap/Terang, rentang 3/6/12 bulan, toggle data, pilihan hingga 4 badge milestone, serta watermark tetap di kiri bawah.
- Unduh PNG ke galeri (`Pictures/Streakwise/` via `@capgo/capacitor-media-saver` 9) dan bagikan ke aplikasi lain lewat cache.

### Diubah
- Logo top bar (`.sw-brand-logo`) menggunakan sudut membulat `border-radius: 8px`.
- Aturan impor cadangan: mempertahankan bahasa aktif bila file cadangan tidak memuat kunci `language`.
- Versi aplikasi menjadi `1.4.0` (`versionCode 5`).

## [1.0.0] - 2026-12-28

Rilis perdana Streakwise untuk Android (offline-first).

### Ditambahkan
- Fondasi aplikasi dengan Vite, React, TypeScript, Ionic React 9 (`mode: 'md'`), React Router 6, Capacitor 9, Zustand, date-fns, Recharts, dan Vitest.
- Navigasi utama 4 tab (`Kebiasaan`, `Progres`, `Blokir`, `Fokus` — dua terakhir berstatus "Segera Hadir"), top bar dengan logo resmi `assets/logo/`, serta halaman turunan `Arsip`, `Pengaturan`, dan `Semua milestone`.
- Platform Android (`com.streakwise.app`, `minSdk 26`, `targetSdk 37`), ikon adaptif & splash screen berlatar `#17100E`, loading screen minimal 1 detik dengan versi tunggal dari `package.json`, penanganan tombol/gestur back berlapis dengan riwayat tab, serta sinkronisasi `SystemBars` dan safe area.
- Penyimpanan offline SQLite (`@capacitor-community/sqlite` 9 tanpa enkripsi, `jeep-sqlite` + `sql-wasm.wasm` 1.11.0 di browser) dengan 5 tabel (`habits`, `check_ins`, `pauses`, `frequency_history`, `settings`), nomor versi skema, dan migrasi.
- Habit Form (`IonModal`) untuk tambah dan edit dengan 24 ikon, 8 warna, 3 jenis frekuensi (`Setiap hari`, `Hari tertentu`, `X kali seminggu`), validasi, konfirmasi buang perubahan, dan penyimpanan jam pengingat.
- Kalender mingguan 7 hari (berakhir hari ini, tanggal lokal `YYYY-MM-DD`), check/uncheck harian maksimal sekali per hari dengan pembaruan repetisi langsung, tampilan redup untuk habit tidak dijadwalkan/ditunda, dan penanganan pergantian hari.
- Perhitungan murni statistik (total repetisi, streak saat ini, streak tertinggi, tingkat keberhasilan) beserta tes untuk ketiga frekuensi, check luar jadwal, tanggal mulai lampau, tunda, arsip, minggu terpotong, perubahan frekuensi, dan pergantian bulan/tahun.
- Heatmap SVG card 12 bulan (dengan toggle yang disimpan) dan Overview habit (`IonModal` sheet) lengkap dengan heatmap detail berlabel yang digulir ke samping, `Edit tanggal` kalender bulanan, info habit, statistik, dan tombol Share ("Segera Hadir").
- Fitur `Tunda` (1, 3, 7 hari, atau tanggal akhir sendiri; bisa diakhiri lebih awal) dan `Arsip` (`Pulihkan` dan `Hapus` permanen dengan konfirmasi) yang tercatat di tabel `pauses` tanpa memutus streak.
- Sistem Milestones per habit (7 badge repetisi dan 6 badge streak berbahasa Inggris) dengan tampilan diraih/belum diraih, progres ke target berikutnya, dan halaman `Semua milestone`.
- Halaman `Progres` dengan pilihan `Minggu`/`Bulan`/`Tahun`, kartu ringkasan, grafik batang Recharts, heatmap gabungan 12 bulan, peringkat habit, milestone terbaru, serta tampilan data kosong.
- Pengingat lokal (`@capacitor/local-notifications` 9) tanpa izin alarm presisi (`isExactNotification: false` dan `SCHEDULE_EXACT_ALARM` dihapus dari manifest), serta halaman `Pengaturan` dengan tema Sistem/Gelap/Terang, toggle notifikasi, ekspor/impor JSON (validasi, konfirmasi, dan transaksi atomik), informasi Tentang Streakwise, dan versi aplikasi.
- Konfigurasi tanda tangan release Android (`android/app/build.gradle`) yang membaca `android/keystore.properties` (diabaikan Git) serta aturan ProGuard/R8 untuk build release.
