# AGENTS.md

## Aturan kerja
- Ubah seperlunya. Jangan tulis ulang atau refactor di luar tugas.
- Hemat token: cari dengan grep, baca hanya bagian PRD dan file yang dibutuhkan. Jangan menampilkan isi file, diff, atau log panjang. Edit bertarget, jangan menulis ulang file utuh.
- Lapor 1-3 kalimat setelah tiap tahap. Uji manual hanya bila perlu, to the point.
- Kerjakan satu tahap, lalu berhenti.
- Commit hanya saat saya mengirim prompt tahap berikutnya.
- PRD aktif: `docs/PRD-Streakwise-v1.4.0.md`. PRD menang atas mockup (`docs/mockup/`). Jika ada yang tidak jelas atau bertentangan dengan kode, tanya singkat.
- Dependensi baru hanya `@capgo/capacitor-media-saver` 9. Jangan tambah fitur di luar PRD (lihat 1.3).
- Setelah `src/i18n/` ada, semua teks antarmuka lewat kamus; jangan tulis langsung di komponen atau service.
- Dilarang memasang NDK/CMake. Pakai ./gradlew, bukan gradle global. Jika JAVA_HOME kosong, arahkan ke JDK 21.
- Laptop spesifikasi rendah: build Android hanya bila perlu. Jangan menjalankan server dev yang tidak berhenti.
- Uji HP: bila yang terpasang versi rilis, pakai assembleRelease. Jangan uninstall aplikasi atau hapus data di HP. Jika pemasangan gagal karena tanda tangan berbeda, berhenti dan tanya.

## Perintah
`npm run typecheck` · `npm test` · `npm run build` · `npx cap sync android` · `cd android && ./gradlew assembleRelease`

## Peta File
- **Kebiasaan**: `src/pages/HabitsPage.tsx`, `src/pages/ArchivePage.tsx`, `src/components/HabitFormModal.tsx`, `src/components/WeeklyCalendar.tsx`, `src/components/EditDatesModal.tsx`, `src/components/SnoozeModal.tsx`, `src/constants/habitOptions.ts`, `src/services/habitForm.ts`
- **Card**: `src/components/HabitCard.tsx`
- **Overview**: `src/components/HabitOverviewModal.tsx`, `src/components/HabitHeatmap.tsx`
- **Milestones**: `src/pages/MilestonesPage.tsx`, `src/services/milestones.ts`, `src/components/MountainIcon.tsx`
- **Progres**: `src/pages/ProgressPage.tsx`, `src/components/CombinedHeatmap.tsx`, `src/services/progress.ts`
- **Perhitungan**: `src/services/stats.ts`, `src/services/schedule.ts`, `src/services/pauses.ts`, `src/services/heatmap.ts`, `src/utils/date.ts`
- **Database**: `src/db/schema.ts`, `src/db/sqlite.ts`, `src/db/habitRepository.ts`, `src/services/backup.ts`, `src/store/useHabitStore.ts`, `src/types/habit.ts`
- **Tes**: `src/services/*.test.ts`
- **Terkait**: `src/App.tsx`, `src/pages/SettingsPage.tsx`, `src/components/AppHeader.tsx`, `src/components/AppTabs.tsx`, `src/services/notifications.ts`, `src/services/theme.ts`, `src/theme/variables.css`
- **Bahasa (v1.4.0)**: `src/i18n/`, `src/pages/LanguagePickerPage.tsx`, `src/components/LoadingScreen.tsx`
- **Share (v1.4.0)**: `src/components/share/`, `src/services/share{Layout,Backgrounds,Export}.ts`, `src/components/MilestoneBadge.tsx`