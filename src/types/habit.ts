export type FrequencyType = 'daily' | 'specific_days' | 'times_per_week';

export type HabitType = 'yes_no' | 'count';

export type CheckMode = 'add_one' | 'total';

/**
 * Hari dalam minggu: 1 = Senin ... 7 = Minggu (sesuai PRD: minggu dimulai Senin).
 */
export type WeekdayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type HabitColorKey =
  | 'red'
  | 'orange'
  | 'peach'
  | 'yellow'
  | 'olive'
  | 'lime'
  | 'green'
  | 'forest'
  | 'teal'
  | 'cyan'
  | 'blue'
  | 'indigo'
  | 'lavender'
  | 'purple'
  | 'fuchsia'
  | 'pink'
  | 'brown'
  | 'slate';

export interface FrequencyConfig {
  frequencyType: FrequencyType;
  daysOfWeek: WeekdayNumber[]; // Hanya dipakai jika frequencyType === 'specific_days'
  timesPerWeek: number; // 1..6, hanya dipakai jika frequencyType === 'times_per_week'
}

export interface FrequencyHistoryEntry extends FrequencyConfig {
  id: string;
  habitId: string;
  effectiveFrom: string; // YYYY-MM-DD (waktu lokal)
}

export interface GoalConfig {
  habitType: HabitType;
  target: number; // 1 untuk yes_no, > 0 untuk count (maks 2 desimal)
  unit: string | null; // null untuk yes_no
}

export interface GoalHistoryEntry extends GoalConfig {
  id: string;
  habitId: string;
  effectiveFrom: string; // YYYY-MM-DD (waktu lokal)
}

export interface HabitTime {
  id: string;
  habitId: string;
  time: string; // HH:mm
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: HabitColorKey;
  description: string | null;
  startDate: string; // YYYY-MM-DD (waktu lokal)
  reminderTime: string | null; // Kolom lama v1.1.0, dipertahankan hingga Tahap 6
  checkMode: CheckMode;
  reminderEnabled: boolean;
  reminderOffsetMin: number;
  createdAt: string; // ISO lokal
  archivedAt: string | null;
}

export interface CheckIn {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD (waktu lokal)
  value: number;
}

export type PauseType = 'snooze' | 'archive';

export interface Pause {
  id: string;
  habitId: string;
  type: PauseType;
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // YYYY-MM-DD atau null jika masih berlangsung
}

export interface HabitWithMeta extends Habit {
  currentGoal: GoalConfig;
  goalHistory: GoalHistoryEntry[];
  habitTimes: HabitTime[];
  currentFrequency: FrequencyConfig;
  frequencyHistory: FrequencyHistoryEntry[];
  checkIns: string[]; // Daftar tanggal selesai (nilai >= target pada tanggal itu)
  checkInValues: Record<string, number>; // Peta tanggal YYYY-MM-DD -> nilai check-in (> 0)
  pauses: Pause[];
  totalRepetitions: number;
}

export interface HabitFormInput {
  name: string;
  icon: string;
  color: HabitColorKey;
  habitType: HabitType;
  targetInput: string; // Input angka (boleh pakai ',' atau '.'), dipakai jika count
  unitOption: string; // Preset, unit custom tersimpan, atau CUSTOM_UNIT_OPTION
  customUnit: string; // Teks satuan custom 1..12 karakter
  checkMode: CheckMode;
  frequencyType: FrequencyType;
  daysOfWeek: WeekdayNumber[];
  timesPerWeek: number;
  startDate: string;
  habitTimes: string[]; // Daftar HH:mm unik terurut, minimal 1 maks 10
  reminderEnabled: boolean;
  reminderOffsetMin: number; // 0 | 5 | 10 | 15 | 30 | 60
  reminderTime: string; // Dipertahankan untuk kompatibilitas kolom lama
  description: string;
}
