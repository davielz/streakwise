import {
  addDays,
  addWeeks,
  endOfWeek,
  startOfWeek,
  subMonths,
} from 'date-fns';
import type { GoalHistoryEntry } from '../types/habit';
import { formatLocalDate, parseLocalDate } from '../utils/date';
import { datesToCheckInValues, isHabitCompletedOnDate } from './goals';

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export const MIN_DETAIL_HEATMAP_WEEKS = 12;

export type HeatmapCellState =
  | 'checked'
  | 'empty'
  | 'pre-start'
  | 'future'
  | 'outside';

export interface HeatmapCell {
  date: string;
  row: number; // 0 = Sen .. 6 = Min
  col: number; // indeks minggu
  state: HeatmapCellState;
}

export interface HeatmapMonthLabel {
  label: string;
  col: number;
}

export interface HeatmapGrid {
  columns: number;
  cells: HeatmapCell[];
  monthLabels: HeatmapMonthLabel[];
}

export interface HeatmapWindowRange {
  rangeStart: string;
  rangeEnd: string;
}

/**
 * Fungsi murni rentang heatmap bergulir (minggu mulai Senin, berakhir Minggu minggu berjalan).
 * PRD 4.5 (6 bulan) dan PRD 9.1 (12 bulan).
 */
export function getRollingHeatmapRange(
  today: string,
  monthsBack: 6 | 12,
): HeatmapWindowRange {
  const todayDate = parseLocalDate(today);
  const anchor = subMonths(todayDate, monthsBack);
  const start = startOfWeek(anchor, { weekStartsOn: 1 });
  const end = endOfWeek(todayDate, { weekStartsOn: 1 });

  return {
    rangeStart: formatLocalDate(start),
    rangeEnd: formatLocalDate(end),
  };
}

/**
 * Rentang heatmap card: 6 bulan terakhir sampai Minggu minggu berjalan (PRD 4.5).
 */
export function getCardHeatmapWindow(today: string): HeatmapWindowRange {
  return getRollingHeatmapRange(today, 6);
}

/**
 * Rentang heatmap detail di Overview (PRD 5.2):
 * - Mulai dari minggu tanggal mulai habit.
 * - Jika belum mencapai `minWeeks`, tambah minggu sebelumnya (kotak pudar).
 * - Dibatasi maksimal 12 bulan terakhir.
 * - Berakhir di Minggu minggu berjalan (tanpa minggu masa depan).
 */
export function getDetailHeatmapWindow(
  startDate: string,
  today: string,
  minWeeks: number = MIN_DETAIL_HEATMAP_WEEKS,
): HeatmapWindowRange {
  const todayDate = parseLocalDate(today);
  const rolling12 = getRollingHeatmapRange(today, 12);
  const rolling12Start = parseLocalDate(rolling12.rangeStart);
  const currentWeekMonday = startOfWeek(todayDate, { weekStartsOn: 1 });
  const habitStartMonday = startOfWeek(parseLocalDate(startDate), {
    weekStartsOn: 1,
  });
  const paddedStartMonday = addWeeks(currentWeekMonday, -(minWeeks - 1));

  let startMonday: Date;
  if (habitStartMonday < rolling12Start) {
    startMonday = rolling12Start;
  } else if (habitStartMonday > paddedStartMonday) {
    startMonday =
      paddedStartMonday < rolling12Start ? rolling12Start : paddedStartMonday;
  } else {
    startMonday = habitStartMonday;
  }

  return {
    rangeStart: formatLocalDate(startMonday),
    rangeEnd: rolling12.rangeEnd,
  };
}

/**
 * Membangun grid mingguan (kolom = minggu Sen–Min, 7 baris) untuk rentang tanggal lokal.
 */
export function buildHeatmapGrid(params: {
  rangeStart: string;
  rangeEnd: string;
  habitStartDate: string;
  today: string;
  checkIns: readonly string[];
  checkInValues?: Readonly<Record<string, number>>;
  goalHistory?: readonly GoalHistoryEntry[];
}): HeatmapGrid {
  const effectiveValues =
    params.checkInValues ?? datesToCheckInValues(params.checkIns);
  const gridStart = startOfWeek(parseLocalDate(params.rangeStart), {
    weekStartsOn: 1,
  });
  const gridEnd = endOfWeek(parseLocalDate(params.rangeEnd), {
    weekStartsOn: 1,
  });

  const cells: HeatmapCell[] = [];
  const monthLabels: HeatmapMonthLabel[] = [];
  let lastLabeledMonth = '';

  let cursor = gridStart;
  let col = 0;

  while (cursor <= gridEnd) {
    let weekFirstInRangeDate: string | null = null;

    for (let row = 0; row < 7; row += 1) {
      const dateStr = formatLocalDate(cursor);
      const inRange =
        dateStr >= params.rangeStart && dateStr <= params.rangeEnd;

      if (inRange && weekFirstInRangeDate === null) {
        weekFirstInRangeDate = dateStr;
      }

      let state: HeatmapCellState;
      if (!inRange) {
        state = 'outside';
      } else if (dateStr > params.today) {
        state = 'future';
      } else if (dateStr < params.habitStartDate) {
        state = 'pre-start';
      } else if (
        isHabitCompletedOnDate(params.goalHistory, effectiveValues, dateStr)
      ) {
        state = 'checked';
      } else {
        state = 'empty';
      }

      cells.push({ date: dateStr, row, col, state });
      cursor = addDays(cursor, 1);
    }

    if (weekFirstInRangeDate) {
      const monthKey = weekFirstInRangeDate.slice(0, 7);
      if (monthKey !== lastLabeledMonth) {
        const monthIdx = Number(weekFirstInRangeDate.slice(5, 7)) - 1;
        monthLabels.push({
          label: MONTH_SHORT_ID[monthIdx] ?? '',
          col,
        });
        lastLabeledMonth = monthKey;
      }
    }

    col += 1;
  }

  return {
    columns: col,
    cells,
    monthLabels,
  };
}
