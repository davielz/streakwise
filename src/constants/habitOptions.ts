import {
  airplaneOutline,
  alarmOutline,
  bandageOutline,
  barChartOutline,
  barbellOutline,
  basketOutline,
  basketballOutline,
  bedOutline,
  bicycleOutline,
  bodyOutline,
  bookOutline,
  briefcaseOutline,
  brushOutline,
  bulbOutline,
  cafeOutline,
  calculatorOutline,
  calendarOutline,
  callOutline,
  cameraOutline,
  cardOutline,
  cartOutline,
  cashOutline,
  chatbubblesOutline,
  checkboxOutline,
  clipboardOutline,
  codeSlashOutline,
  colorPaletteOutline,
  compassOutline,
  constructOutline,
  cutOutline,
  diamondOutline,
  earthOutline,
  eggOutline,
  eyedropOutline,
  fastFoodOutline,
  filmOutline,
  fishOutline,
  fitnessOutline,
  flameOutline,
  flaskOutline,
  flowerOutline,
  footballOutline,
  footstepsOutline,
  gameControllerOutline,
  giftOutline,
  glassesOutline,
  hammerOutline,
  handLeftOutline,
  happyOutline,
  headsetOutline,
  heartOutline,
  homeOutline,
  iceCreamOutline,
  journalOutline,
  keyOutline,
  languageOutline,
  laptopOutline,
  leafOutline,
  libraryOutline,
  mailOutline,
  medicalOutline,
  medkitOutline,
  micOutline,
  moonOutline,
  musicalNotesOutline,
  newspaperOutline,
  notificationsOffOutline,
  nutritionOutline,
  pawOutline,
  pencilOutline,
  peopleOutline,
  personOutline,
  phonePortraitOutline,
  pieChartOutline,
  pintOutline,
  pizzaOutline,
  powerOutline,
  pricetagOutline,
  pulseOutline,
  readerOutline,
  restaurantOutline,
  rocketOutline,
  roseOutline,
  scaleOutline,
  schoolOutline,
  shieldCheckmarkOutline,
  shirtOutline,
  sparklesOutline,
  stopwatchOutline,
  sunnyOutline,
  tennisballOutline,
  terminalOutline,
  thermometerOutline,
  thumbsUpOutline,
  timeOutline,
  trashOutline,
  trendingUpOutline,
  walkOutline,
  walletOutline,
  waterOutline,
} from 'ionicons/icons';
import type { HabitColorKey, WeekdayNumber } from '../types/habit';

export interface HabitIconOption {
  key: string;
  label: string;
  category: string;
  icon: string;
}

export interface HabitIconCategory {
  name: string;
  icons: readonly HabitIconOption[];
}

/**
 * 100 ikon Ionicons (impor statis) dalam 10 kategori sesuai Lampiran A PRD v1.2.0.
 * Catatan: `golf` diganti `flame` (Semangat) agar seluruh 24 ikon v1.1.0 tetap tersedia
 * dengan total tepat 100 ikon.
 */
export const HABIT_ICON_CATEGORIES: readonly HabitIconCategory[] = [
  {
    name: 'Kesehatan',
    icons: [
      { key: 'water', label: 'Minum air', category: 'Kesehatan', icon: waterOutline },
      { key: 'medkit', label: 'Obat', category: 'Kesehatan', icon: medkitOutline },
      { key: 'medical', label: 'Medis', category: 'Kesehatan', icon: medicalOutline },
      { key: 'heart', label: 'Jantung', category: 'Kesehatan', icon: heartOutline },
      { key: 'pulse', label: 'Denyut nadi', category: 'Kesehatan', icon: pulseOutline },
      { key: 'thermometer', label: 'Suhu', category: 'Kesehatan', icon: thermometerOutline },
      { key: 'bandage', label: 'Perawatan luka', category: 'Kesehatan', icon: bandageOutline },
      { key: 'eyedrop', label: 'Tetes mata', category: 'Kesehatan', icon: eyedropOutline },
      { key: 'body', label: 'Tubuh', category: 'Kesehatan', icon: bodyOutline },
      { key: 'scale', label: 'Timbang', category: 'Kesehatan', icon: scaleOutline },
    ],
  },
  {
    name: 'Olahraga',
    icons: [
      { key: 'barbell', label: 'Angkat beban', category: 'Olahraga', icon: barbellOutline },
      { key: 'fitness', label: 'Kebugaran', category: 'Olahraga', icon: fitnessOutline },
      { key: 'walk', label: 'Jalan kaki', category: 'Olahraga', icon: walkOutline },
      { key: 'bicycle', label: 'Sepeda', category: 'Olahraga', icon: bicycleOutline },
      { key: 'football', label: 'Sepak bola', category: 'Olahraga', icon: footballOutline },
      { key: 'basketball', label: 'Basket', category: 'Olahraga', icon: basketballOutline },
      { key: 'tennisball', label: 'Tenis', category: 'Olahraga', icon: tennisballOutline },
      { key: 'flame', label: 'Semangat', category: 'Olahraga', icon: flameOutline },
      { key: 'footsteps', label: 'Langkah', category: 'Olahraga', icon: footstepsOutline },
      { key: 'stopwatch', label: 'Stopwatch', category: 'Olahraga', icon: stopwatchOutline },
    ],
  },
  {
    name: 'Makanan',
    icons: [
      { key: 'restaurant', label: 'Makan', category: 'Makanan', icon: restaurantOutline },
      { key: 'cafe', label: 'Kopi', category: 'Makanan', icon: cafeOutline },
      { key: 'pint', label: 'Minuman', category: 'Makanan', icon: pintOutline },
      { key: 'fast-food', label: 'Cepat saji', category: 'Makanan', icon: fastFoodOutline },
      { key: 'pizza', label: 'Pizza', category: 'Makanan', icon: pizzaOutline },
      { key: 'ice-cream', label: 'Es krim', category: 'Makanan', icon: iceCreamOutline },
      { key: 'fish', label: 'Ikan', category: 'Makanan', icon: fishOutline },
      { key: 'egg', label: 'Telur', category: 'Makanan', icon: eggOutline },
      { key: 'nutrition', label: 'Buah dan sayur', category: 'Makanan', icon: nutritionOutline },
      { key: 'basket', label: 'Belanja dapur', category: 'Makanan', icon: basketOutline },
    ],
  },
  {
    name: 'Belajar',
    icons: [
      { key: 'book', label: 'Membaca', category: 'Belajar', icon: bookOutline },
      { key: 'library', label: 'Perpustakaan', category: 'Belajar', icon: libraryOutline },
      { key: 'school', label: 'Sekolah', category: 'Belajar', icon: schoolOutline },
      { key: 'pencil', label: 'Menulis', category: 'Belajar', icon: pencilOutline },
      { key: 'reader', label: 'Catatan bacaan', category: 'Belajar', icon: readerOutline },
      { key: 'language', label: 'Bahasa', category: 'Belajar', icon: languageOutline },
      { key: 'bulb', label: 'Ide', category: 'Belajar', icon: bulbOutline },
      { key: 'calculator', label: 'Berhitung', category: 'Belajar', icon: calculatorOutline },
      { key: 'flask', label: 'Sains', category: 'Belajar', icon: flaskOutline },
      { key: 'newspaper', label: 'Berita', category: 'Belajar', icon: newspaperOutline },
    ],
  },
  {
    name: 'Kerja',
    icons: [
      { key: 'briefcase', label: 'Kerja', category: 'Kerja', icon: briefcaseOutline },
      { key: 'laptop', label: 'Laptop', category: 'Kerja', icon: laptopOutline },
      { key: 'code-slash', label: 'Ngoding', category: 'Kerja', icon: codeSlashOutline },
      { key: 'terminal', label: 'Terminal', category: 'Kerja', icon: terminalOutline },
      { key: 'mail', label: 'Email', category: 'Kerja', icon: mailOutline },
      { key: 'calendar', label: 'Jadwal', category: 'Kerja', icon: calendarOutline },
      { key: 'checkbox', label: 'Tugas', category: 'Kerja', icon: checkboxOutline },
      { key: 'clipboard', label: 'Daftar kerja', category: 'Kerja', icon: clipboardOutline },
      { key: 'time', label: 'Waktu', category: 'Kerja', icon: timeOutline },
      { key: 'rocket', label: 'Proyek', category: 'Kerja', icon: rocketOutline },
    ],
  },
  {
    name: 'Pikiran',
    icons: [
      { key: 'bed', label: 'Tidur', category: 'Pikiran', icon: bedOutline },
      { key: 'moon', label: 'Malam', category: 'Pikiran', icon: moonOutline },
      { key: 'sunny', label: 'Bangun pagi', category: 'Pikiran', icon: sunnyOutline },
      { key: 'alarm', label: 'Alarm', category: 'Pikiran', icon: alarmOutline },
      { key: 'happy', label: 'Suasana hati', category: 'Pikiran', icon: happyOutline },
      { key: 'flower', label: 'Meditasi', category: 'Pikiran', icon: flowerOutline },
      { key: 'journal', label: 'Jurnal', category: 'Pikiran', icon: journalOutline },
      { key: 'headset', label: 'Audio tenang', category: 'Pikiran', icon: headsetOutline },
      { key: 'sparkles', label: 'Syukur', category: 'Pikiran', icon: sparklesOutline },
      { key: 'glasses', label: 'Istirahat mata', category: 'Pikiran', icon: glassesOutline },
    ],
  },
  {
    name: 'Keuangan',
    icons: [
      { key: 'wallet', label: 'Dompet', category: 'Keuangan', icon: walletOutline },
      { key: 'cash', label: 'Uang tunai', category: 'Keuangan', icon: cashOutline },
      { key: 'card', label: 'Kartu', category: 'Keuangan', icon: cardOutline },
      { key: 'trending-up', label: 'Investasi', category: 'Keuangan', icon: trendingUpOutline },
      { key: 'bar-chart', label: 'Laporan', category: 'Keuangan', icon: barChartOutline },
      { key: 'pie-chart', label: 'Anggaran', category: 'Keuangan', icon: pieChartOutline },
      { key: 'cart', label: 'Belanja', category: 'Keuangan', icon: cartOutline },
      { key: 'pricetag', label: 'Harga', category: 'Keuangan', icon: pricetagOutline },
      { key: 'gift', label: 'Hadiah', category: 'Keuangan', icon: giftOutline },
      { key: 'diamond', label: 'Impian', category: 'Keuangan', icon: diamondOutline },
    ],
  },
  {
    name: 'Rumah',
    icons: [
      { key: 'home', label: 'Rumah', category: 'Rumah', icon: homeOutline },
      { key: 'trash', label: 'Buang sampah', category: 'Rumah', icon: trashOutline },
      { key: 'shirt', label: 'Cucian', category: 'Rumah', icon: shirtOutline },
      { key: 'construct', label: 'Perbaikan', category: 'Rumah', icon: constructOutline },
      { key: 'hammer', label: 'Pertukangan', category: 'Rumah', icon: hammerOutline },
      { key: 'brush', label: 'Bersih-bersih', category: 'Rumah', icon: brushOutline },
      { key: 'key', label: 'Kunci', category: 'Rumah', icon: keyOutline },
      { key: 'cut', label: 'Potong rambut', category: 'Rumah', icon: cutOutline },
      { key: 'paw', label: 'Hewan peliharaan', category: 'Rumah', icon: pawOutline },
      { key: 'rose', label: 'Tanaman', category: 'Rumah', icon: roseOutline },
    ],
  },
  {
    name: 'Sosial & Digital',
    icons: [
      { key: 'people', label: 'Keluarga', category: 'Sosial & Digital', icon: peopleOutline },
      { key: 'person', label: 'Diri sendiri', category: 'Sosial & Digital', icon: personOutline },
      { key: 'call', label: 'Telepon', category: 'Sosial & Digital', icon: callOutline },
      { key: 'chatbubbles', label: 'Obrolan', category: 'Sosial & Digital', icon: chatbubblesOutline },
      { key: 'hand-left', label: 'Menahan diri', category: 'Sosial & Digital', icon: handLeftOutline },
      { key: 'thumbs-up', label: 'Apresiasi', category: 'Sosial & Digital', icon: thumbsUpOutline },
      { key: 'phone-portrait', label: 'Ponsel', category: 'Sosial & Digital', icon: phonePortraitOutline },
      { key: 'notifications-off', label: 'Tanpa notifikasi', category: 'Sosial & Digital', icon: notificationsOffOutline },
      { key: 'power', label: 'Matikan layar', category: 'Sosial & Digital', icon: powerOutline },
      { key: 'shield-checkmark', label: 'Komitmen', category: 'Sosial & Digital', icon: shieldCheckmarkOutline },
    ],
  },
  {
    name: 'Hobi & Alam',
    icons: [
      { key: 'musical-notes', label: 'Musik', category: 'Hobi & Alam', icon: musicalNotesOutline },
      { key: 'mic', label: 'Latihan bicara', category: 'Hobi & Alam', icon: micOutline },
      { key: 'camera', label: 'Foto', category: 'Hobi & Alam', icon: cameraOutline },
      { key: 'color-palette', label: 'Menggambar', category: 'Hobi & Alam', icon: colorPaletteOutline },
      { key: 'game-controller', label: 'Game', category: 'Hobi & Alam', icon: gameControllerOutline },
      { key: 'film', label: 'Film', category: 'Hobi & Alam', icon: filmOutline },
      { key: 'leaf', label: 'Alam', category: 'Hobi & Alam', icon: leafOutline },
      { key: 'earth', label: 'Lingkungan', category: 'Hobi & Alam', icon: earthOutline },
      { key: 'airplane', label: 'Perjalanan', category: 'Hobi & Alam', icon: airplaneOutline },
      { key: 'compass', label: 'Petualangan', category: 'Hobi & Alam', icon: compassOutline },
    ],
  },
];

export const HABIT_ICONS: readonly HabitIconOption[] = HABIT_ICON_CATEGORIES.flatMap(
  (category) => category.icons,
);

/**
 * Alias kunci ikon v1.1.0 agar data lama tetap tampil dan terpetakan ke kunci Lampiran A.
 */
export const LEGACY_ICON_KEY_MAP: Readonly<Record<string, string>> = {
  code: 'code-slash',
  music: 'musical-notes',
  palette: 'color-palette',
};

export function normalizeHabitIconKey(key: string): string {
  return LEGACY_ICON_KEY_MAP[key] ?? key;
}

export const HABIT_ICON_MAP: Record<string, string> = {
  ...Object.fromEntries(HABIT_ICONS.map((item) => [item.key, item.icon])),
  code: codeSlashOutline,
  music: musicalNotesOutline,
  palette: colorPaletteOutline,
};

export function getHabitIconSrc(key: string): string {
  return HABIT_ICON_MAP[key] ?? HABIT_ICON_MAP[normalizeHabitIconKey(key)] ?? flameOutline;
}

export function getHabitIconLabel(key: string): string {
  const normalized = normalizeHabitIconKey(key);
  return HABIT_ICONS.find((item) => item.key === normalized)?.label ?? 'Ikon';
}

export interface HabitColorOption {
  key: HabitColorKey;
  label: string;
  hex: string;
  cssVar: string;
}

/**
 * 18 warna habit dalam grid 3×6 sesuai urutan & hex PRD v1.2.0 bagian 6.4.
 * Delapan kunci lama (red, orange, yellow, green, teal, blue, purple, pink) dipertahankan.
 */
export const HABIT_COLORS: readonly HabitColorOption[] = [
  // Baris A
  { key: 'red', label: 'Merah', hex: '#EF4444', cssVar: 'var(--sw-habit-red)' },
  { key: 'orange', label: 'Oranye', hex: '#F97316', cssVar: 'var(--sw-habit-orange)' },
  { key: 'peach', label: 'Persik', hex: '#FDA77F', cssVar: 'var(--sw-habit-peach)' },
  { key: 'yellow', label: 'Kuning', hex: '#FACC15', cssVar: 'var(--sw-habit-yellow)' },
  { key: 'olive', label: 'Zaitun', hex: '#A3A33A', cssVar: 'var(--sw-habit-olive)' },
  { key: 'lime', label: 'Limau', hex: '#84CC16', cssVar: 'var(--sw-habit-lime)' },
  // Baris B
  { key: 'green', label: 'Hijau', hex: '#22C55E', cssVar: 'var(--sw-habit-green)' },
  { key: 'forest', label: 'Hutan', hex: '#15803D', cssVar: 'var(--sw-habit-forest)' },
  { key: 'teal', label: 'Teal', hex: '#14B8A6', cssVar: 'var(--sw-habit-teal)' },
  { key: 'cyan', label: 'Sian', hex: '#22D3EE', cssVar: 'var(--sw-habit-cyan)' },
  { key: 'blue', label: 'Biru', hex: '#3B82F6', cssVar: 'var(--sw-habit-blue)' },
  { key: 'indigo', label: 'Indigo', hex: '#6366F1', cssVar: 'var(--sw-habit-indigo)' },
  // Baris C
  { key: 'lavender', label: 'Lavender', hex: '#B4A0FF', cssVar: 'var(--sw-habit-lavender)' },
  { key: 'purple', label: 'Ungu', hex: '#9333EA', cssVar: 'var(--sw-habit-purple)' },
  { key: 'fuchsia', label: 'Fuchsia', hex: '#D946EF', cssVar: 'var(--sw-habit-fuchsia)' },
  { key: 'pink', label: 'Merah Muda', hex: '#F472B6', cssVar: 'var(--sw-habit-pink)' },
  { key: 'brown', label: 'Cokelat', hex: '#A8713A', cssVar: 'var(--sw-habit-brown)' },
  { key: 'slate', label: 'Abu Biru', hex: '#64748B', cssVar: 'var(--sw-habit-slate)' },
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
  'jam',
  'langkah',
  'meter',
  'km',
] as const;

export const CUSTOM_UNIT_OPTION = '__custom__';

export const DEFAULT_HABIT_TIME = '09:00';
export const MAX_HABIT_TIMES = 10;

export interface ReminderOffsetOption {
  value: number;
  label: string;
}

export const REMINDER_OFFSET_OPTIONS: readonly ReminderOffsetOption[] = [
  { value: 0, label: 'Tepat waktu' },
  { value: 5, label: '5 menit sebelumnya' },
  { value: 10, label: '10 menit sebelumnya' },
  { value: 15, label: '15 menit sebelumnya' },
  { value: 30, label: '30 menit sebelumnya' },
  { value: 60, label: '1 jam sebelumnya' },
];

export function formatReminderOffsetLabel(offsetMin: number): string {
  return (
    REMINDER_OFFSET_OPTIONS.find((o) => o.value === offsetMin)?.label ??
    'Tepat waktu'
  );
}

export function formatTimeDisplayId(hhmm: string): string {
  return hhmm.trim().replace(':', '.');
}

export const DEFAULT_HABIT_ICON = 'water';
export const DEFAULT_HABIT_COLOR: HabitColorKey = 'orange';
