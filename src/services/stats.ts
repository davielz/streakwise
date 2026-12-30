import { addDays } from 'date-fns';
import type {
  FrequencyHistoryEntry,
  GoalHistoryEntry,
  Pause,
} from '../types/habit';
import { formatLocalDate, getWeekdayNumber, parseLocalDate } from '../utils/date';
import { datesToCheckInValues, getCompletedDates } from './goals';
import { getEffectiveFrequencyOnDate } from './schedule';

export interface HabitStatsInput {
  startDate: string;
  checkIns: readonly string[];
  checkInValues?: Readonly<Record<string, number>>;
  goalHistory?: readonly GoalHistoryEntry[];
  frequencyHistory: readonly FrequencyHistoryEntry[];
  pauses: readonly Pause[];
  today: string;
}

export interface HabitStats {
  totalRepetitions: number;
  currentStreak: number;
  bestStreak: number;
  successRate: number | null;
  completedScheduled: number;
  totalScheduled: number;
}

export function isPausedOnDate(pauses: readonly Pause[], dateStr: string): boolean {
  return pauses.some(
    (p) =>
      p.startDate <= dateStr &&
      (p.endDate === null || dateStr <= p.endDate),
  );
}

/**
 * Mengembalikan tanggal Senin pada minggu yang berisi `dateStr` (minggu dimulai Senin).
 */
function getMondayOfWeek(dateStr: string): string {
  const weekday = getWeekdayNumber(dateStr); // 1 = Sen .. 7 = Min
  if (weekday === 1) return dateStr;
  return formatLocalDate(addDays(parseLocalDate(dateStr), -(weekday - 1)));
}

function getSundayOfWeek(mondayStr: string): string {
  return formatLocalDate(addDays(parseLocalDate(mondayStr), 6));
}

function getActiveEntryOnDate(
  sortedHistory: readonly FrequencyHistoryEntry[],
  dateStr: string,
): FrequencyHistoryEntry | null {
  if (sortedHistory.length === 0) return null;
  let chosen: FrequencyHistoryEntry | null = null;
  for (const entry of sortedHistory) {
    if (entry.effectiveFrom <= dateStr) {
      chosen = entry;
    } else {
      break;
    }
  }
  return chosen ?? sortedHistory[0];
}

/**
 * Menghitung total repetisi, streak saat ini, streak tertinggi, dan tingkat keberhasilan
 * sesuai aturan PRD bagian 7. Fungsi murni tanpa efek samping.
 */
export function calculateHabitStats(input: HabitStatsInput): HabitStats {
  const effectiveValues =
    input.checkInValues ?? datesToCheckInValues(input.checkIns);
  const completedSet = new Set(
    getCompletedDates(input.goalHistory, effectiveValues),
  );
  const totalRepetitions = completedSet.size;

  if (input.today < input.startDate) {
    return {
      totalRepetitions,
      currentStreak: 0,
      bestStreak: 0,
      successRate: null,
      completedScheduled: 0,
      totalScheduled: 0,
    };
  }

  const sortedHistory = [...input.frequencyHistory].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );

  let runningStreak = 0;
  let bestStreak = 0;
  let completedScheduled = 0;
  let totalScheduled = 0;

  let cursorStr = input.startDate;
  while (cursorStr <= input.today) {
    const freq = getEffectiveFrequencyOnDate(sortedHistory, cursorStr);

    if (freq.frequencyType !== 'times_per_week') {
      if (!isPausedOnDate(input.pauses, cursorStr)) {
        const isScheduled =
          freq.frequencyType === 'daily' ||
          freq.daysOfWeek.includes(getWeekdayNumber(cursorStr));

        if (isScheduled) {
          if (completedSet.has(cursorStr)) {
            runningStreak += 1;
            if (runningStreak > bestStreak) bestStreak = runningStreak;
            completedScheduled += 1;
            totalScheduled += 1;
          } else if (cursorStr < input.today) {
            runningStreak = 0;
            totalScheduled += 1;
          }
        }
      }

      cursorStr = formatLocalDate(addDays(parseLocalDate(cursorStr), 1));
      continue;
    }

    // Mode 'times_per_week': kelompokkan hari yang berurutan dalam minggu Senin–Minggu yang sama
    // dan menggunakan entri frekuensi yang sama.
    const activeEntry = getActiveEntryOnDate(sortedHistory, cursorStr);
    const activeEntryId = activeEntry?.id ?? '__default';
    const weekMonday = getMondayOfWeek(cursorStr);
    const weekSunday = getSundayOfWeek(weekMonday);

    // Cari batas akhir segmen penuh dalam minggu (sampai Minggu atau sebelum perubahan frekuensi berikutnya)
    let segFullEnd = weekSunday;
    for (const entry of sortedHistory) {
      if (entry.effectiveFrom > cursorStr && entry.effectiveFrom <= weekSunday) {
        const dayBeforeNext = formatLocalDate(
          addDays(parseLocalDate(entry.effectiveFrom), -1),
        );
        if (dayBeforeNext < segFullEnd) {
          segFullEnd = dayBeforeNext;
        }
        break;
      }
    }

    // Hitung hari aktif penuh dalam segmen minggu untuk target (X * hariAktif / 7, floor)
    let activeDaysInSeg = 0;
    let validChecksSoFar = 0;
    let scanStr = cursorStr;
    while (scanStr <= segFullEnd) {
      const scanEntry = getActiveEntryOnDate(sortedHistory, scanStr);
      if ((scanEntry?.id ?? '__default') !== activeEntryId) {
        break;
      }
      if (!isPausedOnDate(input.pauses, scanStr)) {
        activeDaysInSeg += 1;
        if (scanStr <= input.today && completedSet.has(scanStr)) {
          validChecksSoFar += 1;
        }
      }
      scanStr = formatLocalDate(addDays(parseLocalDate(scanStr), 1));
    }

    const actualSegEnd = formatLocalDate(addDays(parseLocalDate(scanStr), -1));
    const target = Math.floor((freq.timesPerWeek * activeDaysInSeg) / 7);
    const isEnded = actualSegEnd < input.today;

    if (target > 0) {
      const cappedChecks = Math.min(validChecksSoFar, target);
      if (validChecksSoFar >= target) {
        runningStreak += target;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
        completedScheduled += target;
        totalScheduled += target;
      } else if (isEnded) {
        runningStreak = 0;
        completedScheduled += cappedChecks;
        totalScheduled += target;
      } else {
        // Minggu berjalan belum berakhir & target belum tercapai: tidak memutus streak & belum masuk penyebut
        runningStreak += cappedChecks;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
      }
    }

    cursorStr = scanStr;
  }

  const successRate =
    totalScheduled > 0
      ? Math.round((completedScheduled / totalScheduled) * 100)
      : null;

  return {
    totalRepetitions,
    currentStreak: runningStreak,
    bestStreak,
    successRate,
    completedScheduled,
    totalScheduled,
  };
}

export function formatSuccessRate(rate: number | null): string {
  return rate === null ? '–' : `${rate}%`;
}
