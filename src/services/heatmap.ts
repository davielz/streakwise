import { addDays, addMonths, endOfMonth, startOfMonth } from 'date-fns';
import { formatLocalDate, getWeekdayNumber, parseLocalDate } from '../utils/date';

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

export type HeatmapCellState = 'checked' | 'empty' | 'future' | 'outside';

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

function getMondayOfWeek(date: Date): Date {
  const weekday = getWeekdayNumber(formatLocalDate(date)); // 1..7
  return weekday === 1 ? date : addDays(date, -(weekday - 1));
}

function getSundayOfWeek(date: Date): Date {
  const weekday = getWeekdayNumber(formatLocalDate(date)); // 1..7
  return weekday === 7 ? date : addDays(date, 7 - weekday);
}

/**
 * Menghitung rentang 12 bulan untuk card heatmap:
 * - Dimulai dari bulan tanggal mulai habit.
 * - Jika usia habit lebih dari 12 bulan (bulan `today` >= 12 bulan setelah bulan `startDate`),
 *   tampilkan 12 bulan terakhir yang berakhir pada bulan `today`.
 */
export function getCardHeatmapWindow(
  startDate: string,
  today: string,
): { rangeStart: string; rangeEnd: string } {
  const startMonth = startOfMonth(parseLocalDate(startDate));
  const todayMonth = startOfMonth(parseLocalDate(today));
  const monthDiff =
    (todayMonth.getFullYear() - startMonth.getFullYear()) * 12 +
    (todayMonth.getMonth() - startMonth.getMonth());

  const windowStartMonth =
    monthDiff >= 12 ? addMonths(todayMonth, -11) : startMonth;
  const windowEndMonth = endOfMonth(addMonths(windowStartMonth, 11));

  return {
    rangeStart: formatLocalDate(windowStartMonth),
    rangeEnd: formatLocalDate(windowEndMonth),
  };
}

/**
 * Menghitung rentang untuk heatmap detail di Overview:
 * dimulai dari bulan `startDate`, minimal 12 bulan, hingga bulan `today`.
 */
export function getDetailHeatmapWindow(
  startDate: string,
  today: string,
): { rangeStart: string; rangeEnd: string } {
  const startMonth = startOfMonth(parseLocalDate(startDate));
  const todayMonth = startOfMonth(parseLocalDate(today));
  const minEndMonth = endOfMonth(addMonths(startMonth, 11));
  const todayMonthEnd = endOfMonth(todayMonth);

  return {
    rangeStart: formatLocalDate(startMonth),
    rangeEnd: formatLocalDate(
      todayMonthEnd > minEndMonth ? todayMonthEnd : minEndMonth,
    ),
  };
}

/**
 * Membangun grid SVG mingguan (kolom = minggu Sen–Min, 7 baris) untuk rentang tanggal lokal.
 */
export function buildHeatmapGrid(params: {
  rangeStart: string;
  rangeEnd: string;
  habitStartDate: string;
  today: string;
  checkIns: readonly string[];
}): HeatmapGrid {
  const checkInSet = new Set(params.checkIns);
  const gridStart = getMondayOfWeek(parseLocalDate(params.rangeStart));
  const gridEnd = getSundayOfWeek(parseLocalDate(params.rangeEnd));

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
      } else if (checkInSet.has(dateStr)) {
        state = 'checked';
      } else if (dateStr > params.today || dateStr < params.habitStartDate) {
        state = 'future';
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
