export type FrequencyType = 'daily' | 'specific_days' | 'times_per_week';

/**
 * Hari dalam minggu: 1 = Senin ... 7 = Minggu (sesuai PRD: minggu dimulai Senin).
 */
export type WeekdayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type HabitColorKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'pink';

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

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: HabitColorKey;
  description: string | null;
  startDate: string; // YYYY-MM-DD (waktu lokal)
  reminderTime: string | null; // HH:mm
  createdAt: string; // ISO lokal
  archivedAt: string | null;
}

export interface CheckIn {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD (waktu lokal)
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
  currentFrequency: FrequencyConfig;
  frequencyHistory: FrequencyHistoryEntry[];
  checkIns: string[]; // Daftar tanggal YYYY-MM-DD (unik per habit)
  pauses: Pause[];
  totalRepetitions: number;
}

export interface HabitFormInput {
  name: string;
  icon: string;
  color: HabitColorKey;
  frequencyType: FrequencyType;
  daysOfWeek: WeekdayNumber[];
  timesPerWeek: number;
  startDate: string;
  reminderTime: string; // '' jika kosong
  description: string;
}
