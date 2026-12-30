import {
  addDays,
  endOfMonth,
  endOfYear,
  getDaysInMonth,
  startOfMonth,
  startOfYear,
} from 'date-fns';
import type { HabitWithMeta } from '../types/habit';
import {
  formatLocalDate,
  formatReadableLocalDate,
  getShortDayLabel,
  getWeekdayNumber,
  parseLocalDate,
} from '../utils/date';
import {
  REPETITION_MILESTONES,
  STREAK_MILESTONES,
  type MilestoneCategory,
} from './milestones';
import { getCompletedDates, isHabitCompletedOnDate } from './goals';
import { getRollingHeatmapRange } from './heatmap';
import { getEffectiveFrequencyOnDate } from './schedule';
import { calculateHabitStats, isPausedOnDate } from './stats';

export type ProgressPeriod = 'week' | 'month' | 'year';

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

export interface PeriodBounds {
  start: string;
  end: string;
  evalEnd: string;
}

export function getPeriodBounds(period: ProgressPeriod, today: string): PeriodBounds {
  const todayDate = parseLocalDate(today);
  let startDate: Date;
  let endDate: Date;

  if (period === 'week') {
    const weekday = getWeekdayNumber(today); // 1 = Sen .. 7 = Min
    startDate = addDays(todayDate, -(weekday - 1));
    endDate = addDays(startDate, 6);
  } else if (period === 'month') {
    startDate = startOfMonth(todayDate);
    endDate = endOfMonth(todayDate);
  } else {
    startDate = startOfYear(todayDate);
    endDate = endOfYear(todayDate);
  }

  const start = formatLocalDate(startDate);
  const end = formatLocalDate(endDate);
  const evalEnd = end < today ? end : today;
  return { start, end, evalEnd };
}

function getMondayOfWeek(date: Date): Date {
  const weekday = getWeekdayNumber(formatLocalDate(date));
  return weekday === 1 ? date : addDays(date, -(weekday - 1));
}

function getSundayOfWeek(date: Date): Date {
  const weekday = getWeekdayNumber(formatLocalDate(date));
  return weekday === 7 ? date : addDays(date, 7 - weekday);
}

function getHabitPeriodMetrics(
  habit: HabitWithMeta,
  start: string,
  evalEnd: string,
  today: string,
): { completed: number; completedScheduled: number; totalScheduled: number } {
  const completedDates = getCompletedDates(
    habit.goalHistory,
    habit.checkInValues,
  );
  const completedSet = new Set(completedDates);
  let completed = 0;

  for (const dateStr of completedSet) {
    if (dateStr >= start && dateStr <= evalEnd) {
      completed += 1;
    }
  }

  const effectiveStart = habit.startDate > start ? habit.startDate : start;
  if (effectiveStart > evalEnd) {
    return { completed, completedScheduled: 0, totalScheduled: 0 };
  }

  let completedScheduled = 0;
  let totalScheduled = 0;
  let cursorStr = effectiveStart;

  const sortedHistory = [...habit.frequencyHistory].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );

  while (cursorStr <= evalEnd) {
    const freq = getEffectiveFrequencyOnDate(sortedHistory, cursorStr);

    if (freq.frequencyType !== 'times_per_week') {
      if (!isPausedOnDate(habit.pauses, cursorStr)) {
        const isScheduled =
          freq.frequencyType === 'daily' ||
          freq.daysOfWeek.includes(getWeekdayNumber(cursorStr));
        if (isScheduled) {
          if (completedSet.has(cursorStr)) {
            completedScheduled += 1;
            totalScheduled += 1;
          } else if (cursorStr < today) {
            totalScheduled += 1;
          }
        }
      }
      cursorStr = formatLocalDate(addDays(parseLocalDate(cursorStr), 1));
      continue;
    }

    // Untuk times_per_week dalam periode: evaluasi per segmen minggu Senin–Minggu yang berakhir <= evalEnd
    const weekMonday = getMondayOfWeek(parseLocalDate(cursorStr));
    const weekSundayStr = formatLocalDate(getSundayOfWeek(weekMonday));
    const segEnd = weekSundayStr < evalEnd ? weekSundayStr : evalEnd;

    let activeDaysInSeg = 0;
    let validChecks = 0;
    let scanStr = cursorStr;
    while (scanStr <= segEnd) {
      const scanFreq = getEffectiveFrequencyOnDate(sortedHistory, scanStr);
      if (
        scanFreq.frequencyType !== 'times_per_week' ||
        scanFreq.timesPerWeek !== freq.timesPerWeek
      ) {
        break;
      }
      if (!isPausedOnDate(habit.pauses, scanStr)) {
        activeDaysInSeg += 1;
        if (completedSet.has(scanStr)) {
          validChecks += 1;
        }
      }
      scanStr = formatLocalDate(addDays(parseLocalDate(scanStr), 1));
    }

    const actualSegEnd = formatLocalDate(addDays(parseLocalDate(scanStr), -1));
    const target = Math.floor((freq.timesPerWeek * activeDaysInSeg) / 7);
    const isEnded = actualSegEnd < today;

    if (target > 0) {
      const capped = Math.min(validChecks, target);
      if (validChecks >= target) {
        completedScheduled += target;
        totalScheduled += target;
      } else if (isEnded) {
        completedScheduled += capped;
        totalScheduled += target;
      }
    }

    cursorStr = scanStr;
  }

  return { completed, completedScheduled, totalScheduled };
}

export interface ProgressBarDatum {
  key: string;
  label: string;
  value: number;
}

export interface HabitRankingItem {
  habitId: string;
  name: string;
  icon: string;
  color: HabitWithMeta['color'];
  completed: number;
  completedScheduled: number;
  totalScheduled: number;
  successRate: number | null;
}

export interface ProgressSummary {
  completed: number;
  successRate: number | null;
  perfectDays: number;
  barData: ProgressBarDatum[];
  rankings: HabitRankingItem[];
  hasAnyCheckIn: boolean;
}

function getDailyPerfectInfo(
  activeHabits: readonly HabitWithMeta[],
  dateStr: string,
): { scheduled: number; completed: number } {
  let scheduled = 0;
  let completed = 0;

  for (const habit of activeHabits) {
    if (dateStr < habit.startDate) continue;
    if (isPausedOnDate(habit.pauses, dateStr)) continue;

    const freq = getEffectiveFrequencyOnDate(habit.frequencyHistory, dateStr);
    // PRD 9: Habit "X kali seminggu" tidak dihitung dalam hari sempurna & heatmap gabungan.
    if (freq.frequencyType === 'times_per_week') continue;

    const isScheduled =
      freq.frequencyType === 'daily' ||
      freq.daysOfWeek.includes(getWeekdayNumber(dateStr));
    if (!isScheduled) continue;

    scheduled += 1;
    if (isHabitCompletedOnDate(habit.goalHistory, habit.checkInValues, dateStr)) {
      completed += 1;
    }
  }

  return { scheduled, completed };
}

export interface DailySummary {
  completed: number;
  total: number;
  ratio: number;
  isAllDone: boolean;
  isToday: boolean;
  title: string | null;
  subtitle: string;
}

/**
 * Menghitung ringkasan gunung harian (X dari Y selesai) untuk tanggal terpilih (PRD 4.3).
 * Aturan Y sama dengan hari sempurna: habit aktif yang sudah mulai, tidak ditunda/diarsipkan,
 * dan bukan bertipe "X kali seminggu".
 */
export function calculateDailySummary(
  habits: readonly HabitWithMeta[],
  selectedDate: string,
  today: string,
): DailySummary {
  const activeHabits = habits.filter((h) => h.archivedAt === null);
  const { scheduled: total, completed } = getDailyPerfectInfo(
    activeHabits,
    selectedDate,
  );
  const isToday = selectedDate === today;
  const isAllDone = total > 0 && completed === total;
  const ratio = total > 0 ? Math.min(1, completed / total) : 0;
  const shortDate = formatReadableLocalDate(selectedDate).replace(/ \d{4}$/, '');

  if (total === 0) {
    return {
      completed: 0,
      total: 0,
      ratio: 0,
      isAllDone: false,
      isToday,
      title: null,
      subtitle: isToday
        ? 'Tidak ada jadwal hari ini.'
        : `Tidak ada jadwal · ${shortDate}`,
    };
  }

  let subtitle: string;
  if (!isToday) {
    subtitle = shortDate;
  } else if (completed === 0) {
    subtitle = 'Mulai dari satu langkah kecil.';
  } else if (isAllDone) {
    subtitle = 'Puncak hari ini tercapai.';
  } else {
    subtitle = 'Tinggal sedikit lagi.';
  }

  return {
    completed,
    total,
    ratio,
    isAllDone,
    isToday,
    title: `${completed} dari ${total} selesai`,
    subtitle,
  };
}

export function calculateProgressSummary(
  habits: readonly HabitWithMeta[],
  period: ProgressPeriod,
  today: string,
): ProgressSummary {
  const activeHabits = habits.filter((h) => h.archivedAt === null);
  const hasAnyCheckIn = activeHabits.some((h) =>
    Object.values(h.checkInValues).some((v) => v > 0),
  );
  const { start, end, evalEnd } = getPeriodBounds(period, today);

  let totalCompleted = 0;
  let totalCompletedScheduled = 0;
  let totalScheduled = 0;

  const rankings: HabitRankingItem[] = activeHabits.map((habit) => {
    const metrics = getHabitPeriodMetrics(habit, start, evalEnd, today);
    totalCompleted += metrics.completed;
    totalCompletedScheduled += metrics.completedScheduled;
    totalScheduled += metrics.totalScheduled;
    const successRate =
      metrics.totalScheduled > 0
        ? Math.round((metrics.completedScheduled / metrics.totalScheduled) * 100)
        : null;
    return {
      habitId: habit.id,
      name: habit.name,
      icon: habit.icon,
      color: habit.color,
      completed: metrics.completed,
      completedScheduled: metrics.completedScheduled,
      totalScheduled: metrics.totalScheduled,
      successRate,
    };
  });

  rankings.sort((a, b) => {
    if (a.successRate === null && b.successRate !== null) return 1;
    if (a.successRate !== null && b.successRate === null) return -1;
    if (a.successRate !== null && b.successRate !== null && b.successRate !== a.successRate) {
      return b.successRate - a.successRate;
    }
    if (b.completed !== a.completed) return b.completed - a.completed;
    return a.name.localeCompare(b.name, 'id');
  });

  const successRate =
    totalScheduled > 0
      ? Math.round((totalCompletedScheduled / totalScheduled) * 100)
      : null;

  // Hari sempurna
  let perfectDays = 0;
  if (activeHabits.length > 0 && start <= evalEnd) {
    let cursor = parseLocalDate(start);
    const endD = parseLocalDate(evalEnd);
    while (cursor <= endD) {
      const dStr = formatLocalDate(cursor);
      const info = getDailyPerfectInfo(activeHabits, dStr);
      if (info.scheduled > 0 && info.completed === info.scheduled) {
        perfectDays += 1;
      }
      cursor = addDays(cursor, 1);
    }
  }

  // Grafik batang
  const completedByHabitId = new Map<string, Set<string>>();
  for (const h of activeHabits) {
    completedByHabitId.set(
      h.id,
      new Set(getCompletedDates(h.goalHistory, h.checkInValues)),
    );
  }
  const barData: ProgressBarDatum[] = [];
  if (period === 'week') {
    let cursor = parseLocalDate(start);
    const endD = parseLocalDate(end);
    while (cursor <= endD) {
      const dStr = formatLocalDate(cursor);
      const value = activeHabits.reduce(
        (acc, h) => acc + (completedByHabitId.get(h.id)?.has(dStr) ? 1 : 0),
        0,
      );
      barData.push({ key: dStr, label: getShortDayLabel(dStr), value });
      cursor = addDays(cursor, 1);
    }
  } else if (period === 'month') {
    const startD = parseLocalDate(start);
    const totalDays = getDaysInMonth(startD);
    for (let day = 1; day <= totalDays; day += 1) {
      const dStr = formatLocalDate(
        new Date(startD.getFullYear(), startD.getMonth(), day),
      );
      const value = activeHabits.reduce(
        (acc, h) => acc + (completedByHabitId.get(h.id)?.has(dStr) ? 1 : 0),
        0,
      );
      barData.push({ key: dStr, label: String(day), value });
    }
  } else {
    const year = parseLocalDate(start).getFullYear();
    for (let month = 0; month < 12; month += 1) {
      const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
      const value = activeHabits.reduce((acc, h) => {
        const set = completedByHabitId.get(h.id);
        if (!set) return acc;
        let count = 0;
        for (const d of set) {
          if (d.startsWith(prefix)) count += 1;
        }
        return acc + count;
      }, 0);
      barData.push({ key: prefix, label: MONTH_SHORT_ID[month], value });
    }
  }

  return {
    completed: totalCompleted,
    successRate,
    perfectDays,
    barData,
    rankings,
    hasAnyCheckIn,
  };
}

export interface CombinedHeatmapCell {
  date: string;
  row: number;
  col: number;
  level: -1 | 0 | 1 | 2 | 3 | 4; // -1 = masa depan, 0 = kosong, 1..4 = makin pekat
  completed: number;
  scheduled: number;
  inRange: boolean;
}

export interface CombinedHeatmapGrid {
  columns: number;
  cells: CombinedHeatmapCell[];
  monthLabels: { label: string; col: number }[];
}

export function buildCombinedHeatmap(
  habits: readonly HabitWithMeta[],
  today: string,
): CombinedHeatmapGrid {
  const activeHabits = habits.filter((h) => h.archivedAt === null);
  const { rangeStart, rangeEnd } = getRollingHeatmapRange(today, 12);
  const gridStart = parseLocalDate(rangeStart);
  const gridEnd = parseLocalDate(rangeEnd);

  const cells: CombinedHeatmapCell[] = [];
  const monthLabels: { label: string; col: number }[] = [];
  let lastLabeledMonth = '';

  let cursor = gridStart;
  let col = 0;

  while (cursor <= gridEnd) {
    const weekFirstDate = formatLocalDate(cursor);
    for (let row = 0; row < 7; row += 1) {
      const dateStr = formatLocalDate(cursor);

      if (dateStr > today) {
        cells.push({
          date: dateStr,
          row,
          col,
          level: -1,
          completed: 0,
          scheduled: 0,
          inRange: true,
        });
      } else {
        const { scheduled, completed } = getDailyPerfectInfo(activeHabits, dateStr);
        let level: CombinedHeatmapCell['level'] = 0;
        if (scheduled > 0 && completed > 0) {
          const pct = Math.round((completed / scheduled) * 100);
          if (pct >= 100) level = 4;
          else if (pct >= 67) level = 3;
          else if (pct >= 34) level = 2;
          else level = 1;
        }
        cells.push({
          date: dateStr,
          row,
          col,
          level,
          completed,
          scheduled,
          inRange: true,
        });
      }

      cursor = addDays(cursor, 1);
    }

    const monthKey = weekFirstDate.slice(0, 7);
    if (monthKey !== lastLabeledMonth) {
      const monthIdx = Number(weekFirstDate.slice(5, 7)) - 1;
      monthLabels.push({
        label: MONTH_SHORT_ID[monthIdx] ?? '',
        col,
      });
      lastLabeledMonth = monthKey;
    }

    col += 1;
  }

  return { columns: col, cells, monthLabels };
}

export interface AchievedMilestoneItem {
  key: string;
  habitId: string;
  habitName: string;
  habitColor: HabitWithMeta['color'];
  category: MilestoneCategory;
  badgeId: string;
  badgeName: string;
  target: number;
  achievedDate: string | null;
}

function findStreakAchievementDate(
  habit: HabitWithMeta,
  completedDates: readonly string[],
  target: number,
  today: string,
): string | null {
  if (completedDates.length === 0) return null;

  for (const d of completedDates) {
    if (d > today) continue;
    const partialValues: Record<string, number> = {};
    for (const [dateStr, val] of Object.entries(habit.checkInValues)) {
      if (dateStr <= d) partialValues[dateStr] = val;
    }
    const partialStats = calculateHabitStats({
      startDate: habit.startDate,
      checkIns: completedDates.filter((x) => x <= d),
      checkInValues: partialValues,
      goalHistory: habit.goalHistory,
      frequencyHistory: habit.frequencyHistory,
      pauses: habit.pauses,
      today: d,
    });
    if (partialStats.bestStreak >= target) {
      return d;
    }
  }
  return null;
}

/**
 * Mengumpulkan semua badge milestone yang telah diraih dari habit aktif,
 * diurutkan dari yang paling baru diraih.
 */
export function getAchievedMilestones(
  habits: readonly HabitWithMeta[],
  today: string,
): AchievedMilestoneItem[] {
  const activeHabits = habits.filter((h) => h.archivedAt === null);
  const items: AchievedMilestoneItem[] = [];

  for (const habit of activeHabits) {
    const sortedCompleted = getCompletedDates(
      habit.goalHistory,
      habit.checkInValues,
    );
    const stats = calculateHabitStats({
      startDate: habit.startDate,
      checkIns: sortedCompleted,
      checkInValues: habit.checkInValues,
      goalHistory: habit.goalHistory,
      frequencyHistory: habit.frequencyHistory,
      pauses: habit.pauses,
      today,
    });

    for (const def of REPETITION_MILESTONES) {
      if (stats.totalRepetitions >= def.target) {
        items.push({
          key: `${habit.id}-${def.id}`,
          habitId: habit.id,
          habitName: habit.name,
          habitColor: habit.color,
          category: def.category,
          badgeId: def.id,
          badgeName: def.name,
          target: def.target,
          achievedDate: sortedCompleted[def.target - 1] ?? null,
        });
      }
    }

    for (const def of STREAK_MILESTONES) {
      if (stats.bestStreak >= def.target) {
        items.push({
          key: `${habit.id}-${def.id}`,
          habitId: habit.id,
          habitName: habit.name,
          habitColor: habit.color,
          category: def.category,
          badgeId: def.id,
          badgeName: def.name,
          target: def.target,
          achievedDate: findStreakAchievementDate(
            habit,
            sortedCompleted,
            def.target,
            today,
          ),
        });
      }
    }
  }

  items.sort((a, b) => {
    const da = a.achievedDate ?? '';
    const db = b.achievedDate ?? '';
    if (db !== da) return db.localeCompare(da);
    if (b.target !== a.target) return b.target - a.target;
    return a.habitName.localeCompare(b.habitName, 'id');
  });

  return items;
}
