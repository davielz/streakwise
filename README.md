<div align="center">
  <img src="assets/logo/streakwise.svg" width="112" style="border-radius: 10px;" alt="Streakwise Logo">
  <h1>Streakwise</h1>
  <p>
    <a href="https://github.com/davielz/streakwise/releases/latest"><img src="https://img.shields.io/github/v/release/davielz/streakwise?label=version&color=F97316" alt="Latest release"></a>
    <img src="https://img.shields.io/badge/Android-8.0%2B-3DDC84?logo=android&logoColor=white" alt="Android 8.0+">
    <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License">
    <br>
    <img src="https://img.shields.io/badge/Ionic-9-3880FF?logo=ionic&logoColor=white" alt="Ionic 9">
    <img src="https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white" alt="Capacitor 9">
    <img src="https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  </p>
  <p>
    <a href="https://github.com/davielz/streakwise/releases/latest">
      <img src="https://img.shields.io/badge/Download_APK-F97316?style=for-the-badge&logo=android&logoColor=white" height="44" alt="Unduh APK terbaru / Download the latest APK">
    </a>
  </p>
</div>

## Daftar Isi / Table of Contents

- [Bahasa Indonesia](#bahasa-indonesia)
  - [Fitur](#fitur)
  - [Unduh dan Pasang](#unduh-dan-pasang)
  - [Data dan Privasi](#data-dan-privasi)
  - [Build dari Source](#build-dari-source)
  - [Lisensi](#lisensi)
- [English](#english)
  - [Features](#features)
  - [Download and Install](#download-and-install)
  - [Data and Privacy](#data-and-privacy)
  - [Build from Source](#build-from-source)
  - [License](#license)

---

## Bahasa Indonesia

Streakwise adalah aplikasi pelacak kebiasaan (*habit tracker*) untuk Android yang terinspirasi dari konsep *Atomic Habits*. Aplikasi ini membantu Anda mencatat kebiasaan harian, melihat konsistensi, dan merayakan setiap kemajuan. Semuanya berjalan tanpa internet, dalam bahasa Indonesia atau Inggris.

### Fitur

- **Dua tipe kebiasaan:** Ya/Tidak, atau Hitungan dengan target harian (kali, menit, jam, langkah, meter, km, atau satuan sendiri).
- **Jadwal fleksibel:** setiap hari, hari tertentu, atau beberapa kali seminggu.
- **Pengingat:** satu kebiasaan dapat memiliki lebih dari satu waktu.
- **Pantau konsistensi:** heatmap, streak, tingkat keberhasilan, dan total repetisi.
- **Milestones:** badge yang terbuka seiring bertambahnya repetisi dan streak.
- **Progres:** ringkasan mingguan, bulanan, dan tahunan.
- **Tunda dan arsip:** beristirahat tanpa memutus streak.
- **Personalisasi:** 18 warna, 100 ikon dengan pencarian dua bahasa, serta tema Sistem, Terang, dan Gelap.
- **Bagikan progres:** buat gambar berisi heatmap, statistik, dan milestone pilihan Anda, lalu unduh atau bagikan.
- **Dua bahasa:** Indonesia dan Inggris, bisa diganti kapan saja di Pengaturan.
- **Cadangan data:** ekspor dan impor dalam satu file `.streakwise`.

Menu Blokir Aplikasi dan Fokus saat ini masih berstatus "Segera Hadir".

### Unduh dan Pasang

Streakwise membutuhkan **Android 8.0 atau lebih baru**.

1. Buka halaman [Releases](../../releases/latest) dan unduh file APK terbaru.
2. Buka file tersebut di ponsel Anda.
3. Jika diminta, izinkan pemasangan dari sumber yang tidak dikenal.
4. Ikuti petunjuk hingga selesai.

Untuk memperbarui, pasang APK baru **tanpa menghapus aplikasi lama**. Sebaiknya ekspor cadangan terlebih dahulu.

#### Mulai memakai

1. Pilih bahasa saat aplikasi pertama kali dibuka.
2. Ketuk tombol tambah di kanan atas, lalu isi data kebiasaan.
3. Tandai kebiasaan yang sudah dikerjakan dari halaman utama.
4. Ketuk kartu kebiasaan untuk melihat detail dan statistiknya.

#### Membagikan progres

1. Buka detail kebiasaan, lalu ketuk tombol bagikan.
2. Pilih latar, tema kartu, rasio (Story, Post, atau Kotak), rentang heatmap, data, dan hingga 4 milestone.
3. Ketuk **Unduh** untuk menyimpan ke galeri (`Pictures/Streakwise`) atau **Bagikan** untuk mengirimnya.

### Data dan Privasi

- Data disimpan di ponsel Anda. Tidak ada akun maupun sinkronisasi cloud.
- Menghapus aplikasi dapat menghilangkan seluruh data.
- Cadangan dibuat lewat **Pengaturan > Ekspor data** dan dipulihkan lewat **Impor data**. Impor akan mengganti data yang ada.
- File cadangan tidak dienkripsi, jadi simpan di tempat yang aman.
- Gambar progres hanya keluar dari aplikasi jika Anda mengunduh atau membagikannya. Izin penyimpanan hanya diminta di Android 8 dan 9.
- Waktu pengingat dapat meleset sedikit karena aplikasi tidak memakai alarm presisi.

### Build dari Source

Aplikasi ini dibuat dengan TypeScript, React, Ionic, Capacitor, dan SQLite.

#### Prasyarat

- Node.js 24 atau lebih baru
- JDK 21
- Android SDK (platform 37, build-tools 36.0.0, platform-tools), dengan variabel `ANDROID_HOME` sudah diatur
- Ponsel Android dengan *USB debugging* aktif

Android Studio, NDK, dan CMake tidak diperlukan.

#### Menjalankan di browser

```bash
git clone https://github.com/davielz/streakwise.git
cd streakwise
npm install
npm run dev
```

Beberapa fitur, seperti notifikasi dan getar, hanya berfungsi di perangkat Android.

#### Membuat APK debug

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

APK debug memakai tanda tangan yang berbeda dari APK rilis, sehingga tidak bisa dipasang menimpa versi rilis. Ekspor cadangan sebelum menghapus aplikasi.

#### Menjalankan tes

```bash
npm run typecheck
npm test
```

### Lisensi

Streakwise dirilis di bawah [Lisensi MIT](LICENSE). Hak cipta © 2026 Davi Firdaus.

---

## English

Streakwise is a habit tracker for Android, inspired by the ideas in *Atomic Habits*. It helps you record daily habits, see how consistent you are, and celebrate your progress. Everything works offline, in Indonesian or English.

### Features

- **Two habit types:** Yes/No, or Count with a daily target (times, minutes, hours, steps, meters, km, or your own unit).
- **Flexible schedules:** every day, specific days, or a number of times per week.
- **Reminders:** a habit can have more than one time.
- **Consistency tracking:** heatmaps, streaks, success rate, and total repetitions.
- **Milestones:** badges unlocked as your repetitions and streaks grow.
- **Progress:** weekly, monthly, and yearly summaries.
- **Snooze and archive:** take a break without breaking your streak.
- **Personalization:** 18 colors, 100 icons with search in Indonesian and English, and System, Light, and Dark themes.
- **Share your progress:** create an image with your heatmap, stats, and chosen milestones, then download or share it.
- **Two languages:** Indonesian and English, switchable anytime in Settings.
- **Backup:** export and import everything as a single `.streakwise` file.

App Block and Focus are marked as coming soon.

### Download and Install

Streakwise requires **Android 8.0 or later**.

1. Open the [Releases](../../releases/latest) page and download the latest APK.
2. Open the file on your phone.
3. If asked, allow installation from unknown sources.
4. Follow the prompts to finish.

To update, install the new APK **without uninstalling the old app**. It is a good idea to export a backup first.

#### Getting started

1. Choose your language when the app first opens.
2. Tap the add button at the top right and fill in your habit.
3. Check off habits from the main page.
4. Tap a habit card to see its details and statistics.

#### Sharing your progress

1. Open a habit's details, then tap the share button.
2. Pick a background, card theme, ratio (Story, Post, or Square), heatmap range, stats, and up to 4 milestones.
3. Tap **Download** to save to your gallery (`Pictures/Streakwise`) or **Share** to send it.

### Data and Privacy

- Your data is stored on your phone. There are no accounts and no cloud sync.
- Uninstalling the app may remove all of your data.
- Create a backup from **Settings > Export data** and restore it with **Import data**. Importing replaces your current data.
- Backup files are not encrypted, so keep them somewhere safe.
- Progress images leave the app only when you download or share them. Storage permission is requested only on Android 8 and 9.
- Reminders may arrive slightly late or early because the app does not use exact alarms.

### Build from Source

Built with TypeScript, React, Ionic, Capacitor, and SQLite.

#### Prerequisites

- Node.js 24 or later
- JDK 21
- Android SDK (platform 37, build-tools 36.0.0, platform-tools), with `ANDROID_HOME` set
- An Android phone with USB debugging enabled

Android Studio, the NDK, and CMake are not required.

#### Run in the browser

```bash
git clone https://github.com/davielz/streakwise.git
cd streakwise
npm install
npm run dev
```

Some features, such as notifications and haptics, only work on an Android device.

#### Build a debug APK

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

The debug APK is signed differently from the release APK, so it cannot be installed over a release version. Export a backup before uninstalling the app.

#### Run tests

```bash
npm run typecheck
npm test
```

### License

Streakwise is released under the [MIT License](LICENSE). Copyright © 2026 Davi Firdaus.