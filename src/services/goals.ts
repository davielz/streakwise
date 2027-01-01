import { formatUnitDisplay } from '../constants/habitOptions';
import { t, type Lang } from '../i18n';
import type { CheckMode, GoalConfig, GoalHistoryEntry } from '../types/habit';

export const MAX_CHECK_IN_VALUE = 999999;

export const DEFAULT_GOAL_CONFIG: GoalConfig = {
  habitType: 'yes_no',
  target: 1,
  unit: null,
};

const NUMBER_FORMATTERS: Record<Lang, Intl.NumberFormat> = {
  id: new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }),
  en: new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }),
};

/**
 * Memformat angka sesuai bahasa:
 * - `id`: 5000 -> "5.000", 2.5 -> "2,5"
 * - `en`: 5000 -> "5,000", 2.5 -> "2.5"
 */
export function formatNumber(value: number, lang: Lang = 'id'): string {
  return NUMBER_FORMATTERS[lang].format(roundToTwoDecimals(value));
}

/**
 * Memformat angka dengan pemisah ribuan titik dan desimal koma (format Indonesia).
 * Contoh: 5000 -> "5.000", 2.5 -> "2,5".
 */
export function formatIndonesianNumber(value: number): string {
  return formatNumber(value, 'id');
}

/**
 * Memformat angka target/nilai maksimal 2 desimal sesuai bahasa,
 * tanpa nol di belakang koma.
 */
export function formatGoalValue(value: number, lang: Lang = 'id'): string {
  const rounded = roundToTwoDecimals(value);
  return lang === 'en' ? String(rounded) : String(rounded).replace('.', ',');
}

/**
 * Memparsing input pada sheet "Input total" (PRD 4.6b):
 * - Kosong = 0
 * - Menerima koma atau titik, maksimal 2 desimal, non-negatif
 * - Maksimal 999.999
 */
export function parseTotalSheetInput(
  raw: string,
  lang: Lang = 'id',
): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: 0 };
  if (!/^\d+([.,]\d{1,2})?$/.test(trimmed)) {
    return {
      ok: false,
      error: t(lang).goals.errNonNegativeDecimal,
    };
  }
  const num = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, error: t(lang).goals.errNegative };
  }
  if (num > MAX_CHECK_IN_VALUE) {
    return { ok: false, error: t(lang).goals.errMaxValue };
  }
  return { ok: true, value: roundToTwoDecimals(num) };
}

export function applyQuickAddValue(currentRaw: string, delta: number): string {
  const parsed = parseTotalSheetInput(currentRaw);
  const base = parsed.ok ? parsed.value : 0;
  const next = roundToTwoDecimals(
    Math.min(MAX_CHECK_IN_VALUE, Math.max(0, base + delta)),
  );
  return formatGoalValue(next);
}

export type CheckFeedbackKind =
  | 'celebrate'
  | 'partial_up'
  | 'over_up'
  | 'down'
  | 'none';

/**
 * Mengklasifikasikan umpan balik/animasi check sesuai tabel PRD 12.
 */
export function classifyCheckFeedback(params: {
  habitType: GoalConfig['habitType'];
  target: number;
  prevValue: number;
  nextValue: number;
}): CheckFeedbackKind {
  const prev = Math.max(0, roundToTwoDecimals(params.prevValue));
  const next = Math.max(0, roundToTwoDecimals(params.nextValue));
  const target = Math.max(0, roundToTwoDecimals(params.target));

  if (next === prev) return 'none';
  if (next < prev) return 'down';

  if (params.habitType === 'yes_no') {
    return next >= 1 ? 'celebrate' : 'none';
  }

  const wasCompleted = target > 0 && prev >= target;
  const isCompleted = target > 0 && next >= target;

  if (!wasCompleted && isCompleted) return 'celebrate';
  if (!isCompleted) return 'partial_up';
  return 'over_up';
}

export function formatCheckModeLabel(
  checkMode: CheckMode,
  lang: Lang = 'id',
): string {
  const dict = t(lang).habit;
  return checkMode === 'total' ? dict.checkModeTotal : dict.checkModeAddOne;
}

export function formatGoalSummary(goal: GoalConfig, lang: Lang = 'id'): string {
  const dict = t(lang).habit;
  if (goal.habitType === 'yes_no') {
    return dict.yesNo;
  }
  const unitText = normalizeUnit(goal.unit);
  const displayUnit = unitText ? formatUnitDisplay(unitText, goal.target, lang) : null;
  const valText = formatGoalValue(goal.target, lang);
  return dict.perDay(valText, displayUnit);
}

/**
 * Membulatkan angka maksimal 2 desimal (PRD 14.1) dan menghindari -0.
 */
export function roundToTwoDecimals(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function normalizeUnit(unit: string | null | undefined): string | null {
  if (unit === null || unit === undefined) return null;
  const trimmed = unit.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeGoalConfig(goal: GoalConfig): GoalConfig {
  if (goal.habitType === 'yes_no') {
    return { habitType: 'yes_no', target: 1, unit: null };
  }
  return {
    habitType: 'count',
    target: roundToTwoDecimals(goal.target),
    unit: normalizeUnit(goal.unit),
  };
}

/**
 * Mengambil konfigurasi target yang berlaku pada tanggal tertentu dari riwayat goal_history.
 * - Jika riwayat kosong: default yes_no (target 1).
 * - Jika tanggal >= entri tertentu: pakai entri terbaru dengan effectiveFrom <= dateStr.
 * - Jika tanggal sebelum semua entri: pakai entri paling awal.
 */
export function getEffectiveGoalOnDate(
  goalHistory: readonly GoalHistoryEntry[],
  dateStr: string,
): GoalConfig {
  if (goalHistory.length === 0) {
    return DEFAULT_GOAL_CONFIG;
  }

  const sorted = [...goalHistory].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );

  let chosen = sorted[0];
  for (const entry of sorted) {
    if (entry.effectiveFrom <= dateStr) {
      chosen = entry;
    } else {
      break;
    }
  }

  return normalizeGoalConfig(chosen);
}

export function getCheckInValueOnDate(
  checkInValues: Readonly<Record<string, number>> | undefined,
  dateStr: string,
): number {
  if (!checkInValues) return 0;
  const raw = checkInValues[dateStr];
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 0;
  return roundToTwoDecimals(raw);
}

/**
 * Satu-satunya fungsi definisi "selesai" (PRD 7.1):
 * selesai(habit, tanggal) = nilai(tanggal) >= target(tanggal)
 */
export function isHabitCompletedOnDate(
  goalHistory: readonly GoalHistoryEntry[] | undefined,
  checkInValues: Readonly<Record<string, number>> | undefined,
  dateStr: string,
): boolean {
  const value = getCheckInValueOnDate(checkInValues, dateStr);
  if (value <= 0) return false;
  const goal = getEffectiveGoalOnDate(goalHistory ?? [], dateStr);
  return goal.target > 0 && value >= goal.target;
}

/**
 * Mengubah daftar tanggal legacy menjadi peta nilai bernilai 1.
 */
export function datesToCheckInValues(
  dates: readonly string[],
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const date of dates) {
    map[date] = 1;
  }
  return map;
}

/**
 * Mengembalikan daftar tanggal unik terurut naik yang memenuhi selesai(habit, tanggal).
 */
export function getCompletedDates(
  goalHistory: readonly GoalHistoryEntry[] | undefined,
  checkInValues: Readonly<Record<string, number>> | undefined,
): string[] {
  if (!checkInValues) return [];
  const dates: string[] = [];
  for (const dateStr of Object.keys(checkInValues)) {
    if (isHabitCompletedOnDate(goalHistory, checkInValues, dateStr)) {
      dates.push(dateStr);
    }
  }
  return dates.sort();
}

export function areGoalsEqual(a: GoalConfig, b: GoalConfig): boolean {
  const na = normalizeGoalConfig(a);
  const nb = normalizeGoalConfig(b);
  return (
    na.habitType === nb.habitType &&
    na.target === nb.target &&
    na.unit === nb.unit
  );
}

export type GoalChangeKind =
  | 'none'
  | 'yes_no_to_count'
  | 'count_to_yes_no'
  | 'unit_change'
  | 'target_only';

/**
 * Mengklasifikasikan jenis perubahan tipe/target/satuan sesuai tabel PRD 6.3.
 */
export function classifyGoalChange(
  prevGoal: GoalConfig,
  nextGoal: GoalConfig,
): GoalChangeKind {
  const prev = normalizeGoalConfig(prevGoal);
  const next = normalizeGoalConfig(nextGoal);

  if (areGoalsEqual(prev, next)) {
    return 'none';
  }
  if (prev.habitType === 'yes_no' && next.habitType === 'count') {
    return 'yes_no_to_count';
  }
  if (prev.habitType === 'count' && next.habitType === 'yes_no') {
    return 'count_to_yes_no';
  }
  if (prev.unit !== next.unit) {
    return 'unit_change';
  }
  return 'target_only';
}

export interface GoalChangeCheckInResolution {
  changeKind: GoalChangeKind;
  /** Nilai baru untuk hari perubahan; null berarti baris check_ins dihapus. */
  nextValue: number | null;
  /** true bila nilai > 0 hari ini akan terhapus akibat perubahan aturan. */
  willLoseTodayValue: boolean;
}

/**
 * Menentukan perubahan nilai check-in pada hari perubahan sesuai tabel PRD 6.3:
 * - Ya/Tidak -> Hitungan: sudah dicentang => nilai = target baru; belum => 0 (hapus).
 * - Hitungan -> Ya/Tidak: mencapai target lama => 1; belum => hapus.
 * - Ganti satuan: selesai => nilai = target baru; belum => hapus.
 * - Ganti target saja: nilai tetap, dinilai dengan target baru.
 * - Tidak ada perubahan goal: nilai tetap.
 */
export function resolveCheckInValueAfterGoalChange(params: {
  prevGoal: GoalConfig;
  nextGoal: GoalConfig;
  currentValue: number;
}): GoalChangeCheckInResolution {
  const prev = normalizeGoalConfig(params.prevGoal);
  const next = normalizeGoalConfig(params.nextGoal);
  const current =
    Number.isFinite(params.currentValue) && params.currentValue > 0
      ? roundToTwoDecimals(params.currentValue)
      : 0;
  const changeKind = classifyGoalChange(prev, next);

  if (changeKind === 'none' || changeKind === 'target_only') {
    return {
      changeKind,
      nextValue: current > 0 ? current : null,
      willLoseTodayValue: false,
    };
  }

  const wasCompleted = prev.target > 0 && current >= prev.target;

  if (changeKind === 'yes_no_to_count') {
    return {
      changeKind,
      nextValue: wasCompleted ? next.target : null,
      willLoseTodayValue: false,
    };
  }

  if (changeKind === 'count_to_yes_no') {
    return {
      changeKind,
      nextValue: wasCompleted ? 1 : null,
      willLoseTodayValue: !wasCompleted && current > 0,
    };
  }

  // unit_change
  return {
    changeKind,
    nextValue: wasCompleted ? next.target : null,
    willLoseTodayValue: !wasCompleted && current > 0,
  };
}

export type GoalUpdateAction =
  | { type: 'none' }
  | { type: 'update'; entryId: string; effectiveFrom: string }
  | { type: 'insert'; effectiveFrom: string };

/**
 * Menentukan perubahan tabel goal_history saat tipe/target/satuan diedit (PRD 6.3).
 * - Berlaku mulai hari perubahan (today); riwayat lampau tetap.
 * - Beberapa perubahan di hari yang sama: hanya yang terakhir disimpan.
 */
export function resolveGoalUpdateAction(
  history: readonly GoalHistoryEntry[],
  nextGoal: GoalConfig,
  today: string,
): GoalUpdateAction {
  const normalizedNext = normalizeGoalConfig(nextGoal);
  if (history.length === 0) {
    return { type: 'insert', effectiveFrom: today };
  }

  const sorted = [...history].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );
  const latest = sorted[sorted.length - 1];

  if (areGoalsEqual(latest, normalizedNext)) {
    return { type: 'none' };
  }

  if (latest.effectiveFrom === today) {
    return { type: 'update', entryId: latest.id, effectiveFrom: today };
  }

  return { type: 'insert', effectiveFrom: today };
}
