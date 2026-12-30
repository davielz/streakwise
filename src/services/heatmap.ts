import {
  addDays,
  endOfWeek,
  startOfWeek,
  subMonths,
} from 'date-fns';
import type { GoalHistoryEntry, HabitType } from '../types/habit';
import { formatLocalDate, parseLocalDate } from '../utils/date';
import {
  datesToCheckInValues,
  getCheckInValueOnDate,
  getEffectiveGoalOnDate,
  roundToTwoDecimals,
} from './goals';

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

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatmapCell {
  date: string;
  row: number; // 0 = Sen .. 6 = Min
  col: number; // indeks minggu
  state: HeatmapCellState;
  level: HeatmapLevel;
  value: number;
  target: number;
  unit: string | null;
  habitType: HabitType;
}

const LEVEL_EPSILON = 1e-9;

/**
 * Menghitung level kecerahan heatmap 0–4 sesuai PRD 4.7:
 * - 0: r = 0
 * - 1: 0 < r <= 1/3
 * - 2: 1/3 < r <= 2/3
 * - 3: 2/3 < r < 1
 * - 4: r >= 1
 */
export function getHeatmapLevel(value: number, target: number): HeatmapLevel {
  const safeVal = Number.isFinite(value) ? Math.max(0, roundToTwoDecimals(value)) : 0;
  const safeTarget = Number.isFinite(target) ? Math.max(0, roundToTwoDecimals(target)) : 0;

  if (safeVal <= 0 || safeTarget <= 0) return 0;
  if (safeVal + LEVEL_EPSILON >= safeTarget) return 4;
  if (safeVal * 3 <= safeTarget + LEVEL_EPSILON) return 1;
  if (safeVal * 3 <= safeTarget * 2 + LEVEL_EPSILON) return 2;
  return 3;
}

/**
 * Mengembalikan warna CSS sel heatmap berdasarkan level 0–4 (PRD 4.7).
 * Level 1–3 dicampur dengan warna sel kosong agar tetap kontras di tema Gelap dan Terang.
 */
export function getHeatmapLevelFill(
  level: HeatmapLevel,
  colorCssVar: string,
): string {
  switch (level) {
    case 4:
      return colorCssVar;
    case 3:
      return `color-mix(in oklab, ${colorCssVar} 72%, var(--sw-heatmap-empty))`;
    case 2:
      return `color-mix(in oklab, ${colorCssVar} 50%, var(--sw-heatmap-empty))`;
    case 1:
      return `color-mix(in oklab, ${colorCssVar} 30%, var(--sw-heatmap-empty))`;
    default:
      return 'var(--sw-heatmap-empty)';
  }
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
 * Selalu 6 bulan ke belakang sampai Minggu minggu berjalan (tanpa minggu masa depan),
 * sama dengan rentang heatmap card walau habit masih baru atau sudah > 6 bulan.
 */
export function getDetailHeatmapWindow(
  _startDate: string,
  today: string,
  _minWeeks: number = MIN_DETAIL_HEATMAP_WEEKS,
): HeatmapWindowRange {
  return getRollingHeatmapRange(today, 6);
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

      const goal = getEffectiveGoalOnDate(params.goalHistory ?? [], dateStr);
      const value = getCheckInValueOnDate(effectiveValues, dateStr);
      let level: HeatmapLevel = 0;

      let state: HeatmapCellState;
      if (!inRange) {
        state = 'outside';
      } else if (dateStr > params.today) {
        state = 'future';
      } else if (dateStr < params.habitStartDate) {
        state = 'pre-start';
      } else {
        level =
          goal.habitType === 'yes_no'
            ? value >= 1
              ? 4
              : 0
            : getHeatmapLevel(value, goal.target);
        state = level === 4 ? 'checked' : 'empty';
      }

      cells.push({
        date: dateStr,
        row,
        col,
        state,
        level,
        value,
        target: goal.target,
        unit: goal.unit,
        habitType: goal.habitType,
      });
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
