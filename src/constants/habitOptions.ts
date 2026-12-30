import {
  barbellOutline,
  bedOutline,
  bicycleOutline,
  bookOutline,
  briefcaseOutline,
  brushOutline,
  bulbOutline,
  cafeOutline,
  codeSlashOutline,
  colorPaletteOutline,
  flameOutline,
  footstepsOutline,
  heartOutline,
  journalOutline,
  leafOutline,
  medkitOutline,
  musicalNotesOutline,
  nutritionOutline,
  peopleOutline,
  schoolOutline,
  sunnyOutline,
  walletOutline,
  waterOutline,
  alarmOutline,
} from 'ionicons/icons';
import type { HabitColorKey, WeekdayNumber } from '../types/habit';

export interface HabitIconOption {
  key: string;
  label: string;
  icon: string;
}

export const HABIT_ICONS: readonly HabitIconOption[] = [
  { key: 'water', label: 'Minum air', icon: waterOutline },
  { key: 'barbell', label: 'Olahraga', icon: barbellOutline },
  { key: 'footsteps', label: 'Jalan kaki', icon: footstepsOutline },
  { key: 'bicycle', label: 'Bersepeda', icon: bicycleOutline },
  { key: 'book', label: 'Membaca', icon: bookOutline },
  { key: 'journal', label: 'Menulis jurnal', icon: journalOutline },
  { key: 'school', label: 'Belajar', icon: schoolOutline },
  { key: 'code', label: 'Koding', icon: codeSlashOutline },
  { key: 'briefcase', label: 'Kerja', icon: briefcaseOutline },
  { key: 'bed', label: 'Tidur', icon: bedOutline },
  { key: 'alarm', label: 'Bangun pagi', icon: alarmOutline },
  { key: 'sunny', label: 'Pagi / sinar matahari', icon: sunnyOutline },
  { key: 'nutrition', label: 'Makan sehat', icon: nutritionOutline },
  { key: 'cafe', label: 'Kopi / istirahat', icon: cafeOutline },
  { key: 'leaf', label: 'Meditasi / alam', icon: leafOutline },
  { key: 'heart', label: 'Kesehatan', icon: heartOutline },
  { key: 'medkit', label: 'Vitamin / obat', icon: medkitOutline },
  { key: 'music', label: 'Musik', icon: musicalNotesOutline },
  { key: 'palette', label: 'Seni / gambar', icon: colorPaletteOutline },
  { key: 'brush', label: 'Merapikan / kreatif', icon: brushOutline },
  { key: 'bulb', label: 'Ide / refleksi', icon: bulbOutline },
  { key: 'wallet', label: 'Keuangan', icon: walletOutline },
  { key: 'people', label: 'Sosial / keluarga', icon: peopleOutline },
  { key: 'flame', label: 'Semangat', icon: flameOutline },
];

export const HABIT_ICON_MAP: Record<string, string> = Object.fromEntries(
  HABIT_ICONS.map((item) => [item.key, item.icon]),
);

export function getHabitIconSrc(key: string): string {
  return HABIT_ICON_MAP[key] ?? flameOutline;
}

export interface HabitColorOption {
  key: HabitColorKey;
  label: string;
  hex: string;
  cssVar: string;
}

export const HABIT_COLORS: readonly HabitColorOption[] = [
  { key: 'red', label: 'Merah', hex: '#EF4444', cssVar: 'var(--sw-habit-red)' },
  { key: 'orange', label: 'Oranye', hex: '#F97316', cssVar: 'var(--sw-habit-orange)' },
  { key: 'yellow', label: 'Kuning', hex: '#EAB308', cssVar: 'var(--sw-habit-yellow)' },
  { key: 'green', label: 'Hijau', hex: '#22C55E', cssVar: 'var(--sw-habit-green)' },
  { key: 'teal', label: 'Teal', hex: '#14B8A6', cssVar: 'var(--sw-habit-teal)' },
  { key: 'blue', label: 'Biru', hex: '#3B82F6', cssVar: 'var(--sw-habit-blue)' },
  { key: 'purple', label: 'Ungu', hex: '#A855F7', cssVar: 'var(--sw-habit-purple)' },
  { key: 'pink', label: 'Merah muda', hex: '#EC4899', cssVar: 'var(--sw-habit-pink)' },
];

export const HABIT_COLOR_MAP: Record<HabitColorKey, HabitColorOption> = Object.fromEntries(
  HABIT_COLORS.map((item) => [item.key, item]),
) as Record<HabitColorKey, HabitColorOption>;

function hexToRelativeLuminance(hex: string): number {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return 0.5;
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const DARK_ICON_HEX = '#17100E';
const DARK_ICON_LUM = hexToRelativeLuminance(DARK_ICON_HEX);

/**
 * Memilih warna ikon kontras tinggi (#17100E atau #FFFFFF) pada lingkaran penuh (PRD 4.5).
 */
export function getContrastIconColor(bgHex: string): '#17100E' | '#FFFFFF' {
  const bgLum = hexToRelativeLuminance(bgHex);
  const darkContrast = contrastRatio(bgLum, DARK_ICON_LUM);
  const lightContrast = contrastRatio(bgLum, 1);
  return darkContrast >= lightContrast ? '#17100E' : '#FFFFFF';
}

export interface WeekdayOption {
  value: WeekdayNumber;
  shortLabel: string;
  fullLabel: string;
}

export const WEEKDAYS: readonly WeekdayOption[] = [
  { value: 1, shortLabel: 'Sen', fullLabel: 'Senin' },
  { value: 2, shortLabel: 'Sel', fullLabel: 'Selasa' },
  { value: 3, shortLabel: 'Rab', fullLabel: 'Rabu' },
  { value: 4, shortLabel: 'Kam', fullLabel: 'Kamis' },
  { value: 5, shortLabel: 'Jum', fullLabel: 'Jumat' },
  { value: 6, shortLabel: 'Sab', fullLabel: 'Sabtu' },
  { value: 7, shortLabel: 'Min', fullLabel: 'Minggu' },
];

export const PRESET_UNITS = [
  'kali',
  'menit',
  'halaman',
  'gelas',
  'km',
] as const;

export const CUSTOM_UNIT_OPTION = '__custom__';

export const DEFAULT_HABIT_ICON = 'water';
export const DEFAULT_HABIT_COLOR: HabitColorKey = 'orange';
