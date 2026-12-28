import { addDays } from 'date-fns';
import type { Pause } from '../types/habit';
import { formatLocalDate, parseLocalDate } from '../utils/date';

/**
 * Menghitung rentang tanggal tunda (mulai hari ini) untuk durasi 1, 3, atau 7 hari.
 * Contoh: 1 hari mulai 2026-12-28 => 2026-12-28 s.d. 2026-12-28.
 */
export function calculateSnoozeEndDate(today: string, days: number): string {
  const safeDays = Math.max(1, Math.floor(days));
  return formatLocalDate(addDays(parseLocalDate(today), safeDays - 1));
}

/**
 * Mengembalikan entri tunda yang sedang aktif pada `today`, jika ada.
 */
export function getActiveSnooze(
  pauses: readonly Pause[],
  today: string,
): Pause | null {
  const active = pauses.filter(
    (p) =>
      p.type === 'snooze' &&
      p.startDate <= today &&
      (p.endDate === null || today <= p.endDate),
  );
  if (active.length === 0) return null;
  return active[active.length - 1];
}

export type PauseClosePlan =
  | { action: 'delete'; pauseId: string }
  | { action: 'truncate'; pauseId: string; endDate: string };

/**
 * Menentukan perubahan pada baris `pauses` saat tunda diakhiri lebih awal
 * atau saat habit dipulihkan dari arsip pada hari `today`.
 * - Jika pause dimulai hari ini (atau di masa depan), hapus baris agar hari ini langsung aktif.
 * - Jika pause dimulai sebelum hari ini, tutup `endDate` menjadi kemarin (today - 1)
 *   supaya hari-hari sebelumnya tetap tercatat di `pauses` dan tidak memutus streak.
 */
export function buildClosePausePlan(
  pause: Pick<Pause, 'id' | 'startDate'>,
  today: string,
): PauseClosePlan {
  if (pause.startDate >= today) {
    return { action: 'delete', pauseId: pause.id };
  }
  const yesterday = formatLocalDate(addDays(parseLocalDate(today), -1));
  return { action: 'truncate', pauseId: pause.id, endDate: yesterday };
}
