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
import { t, type Lang } from '../i18n';
import type { HabitColorKey, WeekdayNumber } from '../types/habit';

export interface HabitIconKeywords {
  id: readonly string[];
  en: readonly string[];
}

export interface HabitIconOption {
  key: string;
  label: string;
  category: string;
  icon: string;
  keywords: HabitIconKeywords;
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
      { key: 'water', label: 'Minum air', category: 'Kesehatan', icon: waterOutline, keywords: { id: ['air', 'minum', 'hidrasi'], en: ['water', 'drink', 'hydration'] } },
      { key: 'medkit', label: 'Obat', category: 'Kesehatan', icon: medkitOutline, keywords: { id: ['obat', 'p3k'], en: ['medicine', 'first aid'] } },
      { key: 'medical', label: 'Medis', category: 'Kesehatan', icon: medicalOutline, keywords: { id: ['medis', 'dokter'], en: ['medical', 'doctor'] } },
      { key: 'heart', label: 'Jantung', category: 'Kesehatan', icon: heartOutline, keywords: { id: ['jantung', 'hati'], en: ['heart', 'cardio'] } },
      { key: 'pulse', label: 'Denyut nadi', category: 'Kesehatan', icon: pulseOutline, keywords: { id: ['denyut', 'nadi'], en: ['pulse', 'heartbeat'] } },
      { key: 'thermometer', label: 'Suhu', category: 'Kesehatan', icon: thermometerOutline, keywords: { id: ['suhu', 'demam'], en: ['temperature', 'fever'] } },
      { key: 'bandage', label: 'Perawatan luka', category: 'Kesehatan', icon: bandageOutline, keywords: { id: ['luka', 'perban'], en: ['wound', 'bandage'] } },
      { key: 'eyedrop', label: 'Tetes mata', category: 'Kesehatan', icon: eyedropOutline, keywords: { id: ['tetes mata', 'mata'], en: ['eye drops', 'eye'] } },
      { key: 'body', label: 'Tubuh', category: 'Kesehatan', icon: bodyOutline, keywords: { id: ['tubuh', 'postur'], en: ['body', 'posture'] } },
      { key: 'scale', label: 'Timbang', category: 'Kesehatan', icon: scaleOutline, keywords: { id: ['timbang', 'berat badan'], en: ['scale', 'weight'] } },
    ],
  },
  {
    name: 'Olahraga',
    icons: [
      { key: 'barbell', label: 'Angkat beban', category: 'Olahraga', icon: barbellOutline, keywords: { id: ['angkat beban', 'gym', 'otot'], en: ['weightlifting', 'gym', 'muscle'] } },
      { key: 'fitness', label: 'Kebugaran', category: 'Olahraga', icon: fitnessOutline, keywords: { id: ['kebugaran', 'olahraga'], en: ['fitness', 'workout'] } },
      { key: 'walk', label: 'Jalan kaki', category: 'Olahraga', icon: walkOutline, keywords: { id: ['jalan kaki', 'jalan'], en: ['walk', 'walking'] } },
      { key: 'bicycle', label: 'Sepeda', category: 'Olahraga', icon: bicycleOutline, keywords: { id: ['sepeda', 'gowes'], en: ['bicycle', 'cycling'] } },
      { key: 'football', label: 'Sepak bola', category: 'Olahraga', icon: footballOutline, keywords: { id: ['sepak bola', 'futsal'], en: ['football', 'soccer'] } },
      { key: 'basketball', label: 'Basket', category: 'Olahraga', icon: basketballOutline, keywords: { id: ['basket', 'bola'], en: ['basketball', 'ball'] } },
      { key: 'tennisball', label: 'Tenis', category: 'Olahraga', icon: tennisballOutline, keywords: { id: ['tenis', 'raket'], en: ['tennis', 'racket'] } },
      { key: 'flame', label: 'Semangat', category: 'Olahraga', icon: flameOutline, keywords: { id: ['semangat', 'api', 'motivasi'], en: ['flame', 'fire', 'streak'] } },
      { key: 'footsteps', label: 'Langkah', category: 'Olahraga', icon: footstepsOutline, keywords: { id: ['langkah', 'jejak', 'lari'], en: ['steps', 'footprint', 'running'] } },
      { key: 'stopwatch', label: 'Stopwatch', category: 'Olahraga', icon: stopwatchOutline, keywords: { id: ['durasi', 'waktu'], en: ['stopwatch', 'duration'] } },
    ],
  },
  {
    name: 'Makanan',
    icons: [
      { key: 'restaurant', label: 'Makan', category: 'Makanan', icon: restaurantOutline, keywords: { id: ['makan', 'sarapan'], en: ['meal', 'breakfast'] } },
      { key: 'cafe', label: 'Kopi', category: 'Makanan', icon: cafeOutline, keywords: { id: ['kopi', 'teh'], en: ['coffee', 'tea'] } },
      { key: 'pint', label: 'Minuman', category: 'Makanan', icon: pintOutline, keywords: { id: ['minuman', 'jus'], en: ['beverage', 'juice'] } },
      { key: 'fast-food', label: 'Cepat saji', category: 'Makanan', icon: fastFoodOutline, keywords: { id: ['cepat saji', 'jajan'], en: ['fast food', 'snack'] } },
      { key: 'pizza', label: 'Pizza', category: 'Makanan', icon: pizzaOutline, keywords: { id: ['pizza', 'makanan'], en: ['pizza', 'food'] } },
      { key: 'ice-cream', label: 'Es krim', category: 'Makanan', icon: iceCreamOutline, keywords: { id: ['es krim', 'manis'], en: ['ice cream', 'sweet'] } },
      { key: 'fish', label: 'Ikan', category: 'Makanan', icon: fishOutline, keywords: { id: ['ikan', 'protein'], en: ['fish', 'protein'] } },
      { key: 'egg', label: 'Telur', category: 'Makanan', icon: eggOutline, keywords: { id: ['telur', 'sarapan'], en: ['egg', 'breakfast'] } },
      { key: 'nutrition', label: 'Buah dan sayur', category: 'Makanan', icon: nutritionOutline, keywords: { id: ['buah', 'sayur', 'gizi'], en: ['fruit', 'vegetable', 'nutrition'] } },
      { key: 'basket', label: 'Belanja dapur', category: 'Makanan', icon: basketOutline, keywords: { id: ['belanja dapur', 'pasar'], en: ['grocery', 'market'] } },
    ],
  },
  {
    name: 'Belajar',
    icons: [
      { key: 'book', label: 'Membaca', category: 'Belajar', icon: bookOutline, keywords: { id: ['buku', 'membaca'], en: ['book', 'reading'] } },
      { key: 'library', label: 'Perpustakaan', category: 'Belajar', icon: libraryOutline, keywords: { id: ['perpustakaan', 'koleksi'], en: ['library', 'books'] } },
      { key: 'school', label: 'Sekolah', category: 'Belajar', icon: schoolOutline, keywords: { id: ['sekolah', 'kuliah', 'belajar'], en: ['school', 'college', 'study'] } },
      { key: 'pencil', label: 'Menulis', category: 'Belajar', icon: pencilOutline, keywords: { id: ['menulis', 'catat'], en: ['writing', 'pencil'] } },
      { key: 'reader', label: 'Catatan bacaan', category: 'Belajar', icon: readerOutline, keywords: { id: ['catatan', 'ringkasan'], en: ['notes', 'summary'] } },
      { key: 'language', label: 'Bahasa', category: 'Belajar', icon: languageOutline, keywords: { id: ['bahasa', 'terjemah'], en: ['language', 'translate'] } },
      { key: 'bulb', label: 'Ide', category: 'Belajar', icon: bulbOutline, keywords: { id: ['ide', 'inspirasi'], en: ['idea', 'inspiration'] } },
      { key: 'calculator', label: 'Berhitung', category: 'Belajar', icon: calculatorOutline, keywords: { id: ['hitung', 'matematika'], en: ['calculate', 'math'] } },
      { key: 'flask', label: 'Sains', category: 'Belajar', icon: flaskOutline, keywords: { id: ['sains', 'riset'], en: ['science', 'research'] } },
      { key: 'newspaper', label: 'Berita', category: 'Belajar', icon: newspaperOutline, keywords: { id: ['berita', 'koran'], en: ['news', 'newspaper'] } },
    ],
  },
  {
    name: 'Kerja',
    icons: [
      { key: 'briefcase', label: 'Kerja', category: 'Kerja', icon: briefcaseOutline, keywords: { id: ['kerja', 'kantor'], en: ['work', 'office'] } },
      { key: 'laptop', label: 'Laptop', category: 'Kerja', icon: laptopOutline, keywords: { id: ['laptop', 'komputer'], en: ['laptop', 'computer'] } },
      { key: 'code-slash', label: 'Ngoding', category: 'Kerja', icon: codeSlashOutline, keywords: { id: ['ngoding', 'program'], en: ['coding', 'programming'] } },
      { key: 'terminal', label: 'Terminal', category: 'Kerja', icon: terminalOutline, keywords: { id: ['terminal', 'perintah'], en: ['terminal', 'command'] } },
      { key: 'mail', label: 'Email', category: 'Kerja', icon: mailOutline, keywords: { id: ['email', 'surat'], en: ['email', 'inbox'] } },
      { key: 'calendar', label: 'Jadwal', category: 'Kerja', icon: calendarOutline, keywords: { id: ['jadwal', 'kalender'], en: ['schedule', 'calendar'] } },
      { key: 'checkbox', label: 'Tugas', category: 'Kerja', icon: checkboxOutline, keywords: { id: ['tugas', 'selesai'], en: ['task', 'done'] } },
      { key: 'clipboard', label: 'Daftar kerja', category: 'Kerja', icon: clipboardOutline, keywords: { id: ['daftar', 'rencana kerja'], en: ['list', 'plan'] } },
      { key: 'time', label: 'Waktu', category: 'Kerja', icon: timeOutline, keywords: { id: ['waktu', 'disiplin'], en: ['time', 'clock'] } },
      { key: 'rocket', label: 'Proyek', category: 'Kerja', icon: rocketOutline, keywords: { id: ['proyek', 'target'], en: ['project', 'launch'] } },
    ],
  },
  {
    name: 'Pikiran',
    icons: [
      { key: 'bed', label: 'Tidur', category: 'Pikiran', icon: bedOutline, keywords: { id: ['tidur', 'istirahat'], en: ['sleep', 'rest'] } },
      { key: 'moon', label: 'Malam', category: 'Pikiran', icon: moonOutline, keywords: { id: ['malam', 'tidur awal'], en: ['night', 'bedtime'] } },
      { key: 'sunny', label: 'Bangun pagi', category: 'Pikiran', icon: sunnyOutline, keywords: { id: ['pagi', 'bangun'], en: ['morning', 'sun'] } },
      { key: 'alarm', label: 'Alarm', category: 'Pikiran', icon: alarmOutline, keywords: { id: ['alarm', 'pengingat'], en: ['alarm', 'reminder'] } },
      { key: 'happy', label: 'Suasana hati', category: 'Pikiran', icon: happyOutline, keywords: { id: ['senang', 'suasana hati'], en: ['happy', 'mood'] } },
      { key: 'flower', label: 'Meditasi', category: 'Pikiran', icon: flowerOutline, keywords: { id: ['meditasi', 'tenang'], en: ['meditation', 'calm'] } },
      { key: 'journal', label: 'Jurnal', category: 'Pikiran', icon: journalOutline, keywords: { id: ['jurnal', 'refleksi'], en: ['journal', 'reflection'] } },
      { key: 'headset', label: 'Audio tenang', category: 'Pikiran', icon: headsetOutline, keywords: { id: ['dengar', 'podcast'], en: ['listen', 'podcast'] } },
      { key: 'sparkles', label: 'Syukur', category: 'Pikiran', icon: sparklesOutline, keywords: { id: ['syukur', 'spesial'], en: ['gratitude', 'special'] } },
      { key: 'glasses', label: 'Istirahat mata', category: 'Pikiran', icon: glassesOutline, keywords: { id: ['kacamata', 'istirahat mata'], en: ['glasses', 'eye rest'] } },
    ],
  },
  {
    name: 'Keuangan',
    icons: [
      { key: 'wallet', label: 'Dompet', category: 'Keuangan', icon: walletOutline, keywords: { id: ['dompet', 'keuangan'], en: ['wallet', 'finance'] } },
      { key: 'cash', label: 'Uang tunai', category: 'Keuangan', icon: cashOutline, keywords: { id: ['uang', 'menabung'], en: ['money', 'saving'] } },
      { key: 'card', label: 'Kartu', category: 'Keuangan', icon: cardOutline, keywords: { id: ['kartu', 'bayar'], en: ['card', 'payment'] } },
      { key: 'trending-up', label: 'Investasi', category: 'Keuangan', icon: trendingUpOutline, keywords: { id: ['investasi', 'tumbuh'], en: ['investment', 'growth'] } },
      { key: 'bar-chart', label: 'Laporan', category: 'Keuangan', icon: barChartOutline, keywords: { id: ['laporan', 'grafik'], en: ['report', 'chart'] } },
      { key: 'pie-chart', label: 'Anggaran', category: 'Keuangan', icon: pieChartOutline, keywords: { id: ['anggaran', 'diagram'], en: ['budget', 'pie chart'] } },
      { key: 'cart', label: 'Belanja', category: 'Keuangan', icon: cartOutline, keywords: { id: ['belanja', 'keranjang'], en: ['shopping', 'cart'] } },
      { key: 'pricetag', label: 'Harga', category: 'Keuangan', icon: pricetagOutline, keywords: { id: ['harga', 'diskon'], en: ['price', 'discount'] } },
      { key: 'gift', label: 'Hadiah', category: 'Keuangan', icon: giftOutline, keywords: { id: ['hadiah', 'sedekah'], en: ['gift', 'giving'] } },
      { key: 'diamond', label: 'Impian', category: 'Keuangan', icon: diamondOutline, keywords: { id: ['impian', 'berharga'], en: ['dream', 'valuable'] } },
    ],
  },
  {
    name: 'Rumah',
    icons: [
      { key: 'home', label: 'Rumah', category: 'Rumah', icon: homeOutline, keywords: { id: ['rumah', 'keluarga'], en: ['home', 'house'] } },
      { key: 'trash', label: 'Buang sampah', category: 'Rumah', icon: trashOutline, keywords: { id: ['sampah', 'buang'], en: ['trash', 'garbage'] } },
      { key: 'shirt', label: 'Cucian', category: 'Rumah', icon: shirtOutline, keywords: { id: ['cucian', 'setrika'], en: ['laundry', 'ironing'] } },
      { key: 'construct', label: 'Perbaikan', category: 'Rumah', icon: constructOutline, keywords: { id: ['perbaikan', 'servis'], en: ['repair', 'tools'] } },
      { key: 'hammer', label: 'Pertukangan', category: 'Rumah', icon: hammerOutline, keywords: { id: ['pertukangan', 'palu'], en: ['carpentry', 'hammer'] } },
      { key: 'brush', label: 'Bersih-bersih', category: 'Rumah', icon: brushOutline, keywords: { id: ['bersih', 'sapu'], en: ['cleaning', 'sweep'] } },
      { key: 'key', label: 'Kunci', category: 'Rumah', icon: keyOutline, keywords: { id: ['kunci', 'keamanan'], en: ['key', 'security'] } },
      { key: 'cut', label: 'Potong rambut', category: 'Rumah', icon: cutOutline, keywords: { id: ['gunting', 'potong rambut'], en: ['scissors', 'haircut'] } },
      { key: 'paw', label: 'Hewan peliharaan', category: 'Rumah', icon: pawOutline, keywords: { id: ['hewan', 'kucing', 'anjing'], en: ['pet', 'cat', 'dog'] } },
      { key: 'rose', label: 'Tanaman', category: 'Rumah', icon: roseOutline, keywords: { id: ['tanaman', 'kebun'], en: ['plant', 'garden'] } },
    ],
  },
  {
    name: 'Sosial & Digital',
    icons: [
      { key: 'people', label: 'Keluarga', category: 'Sosial & Digital', icon: peopleOutline, keywords: { id: ['keluarga', 'teman'], en: ['family', 'friends'] } },
      { key: 'person', label: 'Diri sendiri', category: 'Sosial & Digital', icon: personOutline, keywords: { id: ['diri sendiri', 'pribadi'], en: ['self', 'personal'] } },
      { key: 'call', label: 'Telepon', category: 'Sosial & Digital', icon: callOutline, keywords: { id: ['telepon', 'hubungi'], en: ['call', 'phone'] } },
      { key: 'chatbubbles', label: 'Obrolan', category: 'Sosial & Digital', icon: chatbubblesOutline, keywords: { id: ['obrolan', 'diskusi'], en: ['chat', 'discussion'] } },
      { key: 'hand-left', label: 'Menahan diri', category: 'Sosial & Digital', icon: handLeftOutline, keywords: { id: ['menahan diri', 'berhenti'], en: ['restraint', 'quit'] } },
      { key: 'thumbs-up', label: 'Apresiasi', category: 'Sosial & Digital', icon: thumbsUpOutline, keywords: { id: ['apresiasi', 'pujian'], en: ['appreciation', 'praise'] } },
      { key: 'phone-portrait', label: 'Ponsel', category: 'Sosial & Digital', icon: phonePortraitOutline, keywords: { id: ['hp', 'ponsel'], en: ['phone', 'mobile'] } },
      { key: 'notifications-off', label: 'Tanpa notifikasi', category: 'Sosial & Digital', icon: notificationsOffOutline, keywords: { id: ['senyap', 'tanpa notifikasi'], en: ['mute', 'silent'] } },
      { key: 'power', label: 'Matikan layar', category: 'Sosial & Digital', icon: powerOutline, keywords: { id: ['matikan layar', 'detoks'], en: ['power off', 'detox'] } },
      { key: 'shield-checkmark', label: 'Komitmen', category: 'Sosial & Digital', icon: shieldCheckmarkOutline, keywords: { id: ['komitmen', 'janji'], en: ['commitment', 'promise'] } },
    ],
  },
  {
    name: 'Hobi & Alam',
    icons: [
      { key: 'musical-notes', label: 'Musik', category: 'Hobi & Alam', icon: musicalNotesOutline, keywords: { id: ['musik', 'lagu'], en: ['music', 'song'] } },
      { key: 'mic', label: 'Latihan bicara', category: 'Hobi & Alam', icon: micOutline, keywords: { id: ['pidato', 'latihan bicara'], en: ['speech', 'speaking'] } },
      { key: 'camera', label: 'Foto', category: 'Hobi & Alam', icon: cameraOutline, keywords: { id: ['foto', 'kamera'], en: ['photo', 'camera'] } },
      { key: 'color-palette', label: 'Menggambar', category: 'Hobi & Alam', icon: colorPaletteOutline, keywords: { id: ['menggambar', 'melukis'], en: ['drawing', 'painting'] } },
      { key: 'game-controller', label: 'Game', category: 'Hobi & Alam', icon: gameControllerOutline, keywords: { id: ['game', 'bermain'], en: ['game', 'gaming'] } },
      { key: 'film', label: 'Film', category: 'Hobi & Alam', icon: filmOutline, keywords: { id: ['film', 'nonton'], en: ['movie', 'watch'] } },
      { key: 'leaf', label: 'Alam', category: 'Hobi & Alam', icon: leafOutline, keywords: { id: ['alam', 'daun'], en: ['nature', 'leaf'] } },
      { key: 'earth', label: 'Lingkungan', category: 'Hobi & Alam', icon: earthOutline, keywords: { id: ['bumi', 'lingkungan'], en: ['earth', 'environment'] } },
      { key: 'airplane', label: 'Perjalanan', category: 'Hobi & Alam', icon: airplaneOutline, keywords: { id: ['perjalanan', 'liburan'], en: ['travel', 'holiday'] } },
      { key: 'compass', label: 'Petualangan', category: 'Hobi & Alam', icon: compassOutline, keywords: { id: ['petualangan', 'arah'], en: ['adventure', 'direction'] } },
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

export function getHabitIconLabel(key: string, lang: Lang = 'id'): string {
  const normalized = normalizeHabitIconKey(key);
  const found = HABIT_ICONS.find((item) => item.key === normalized);
  if (!found) return t(lang).iconPicker.fallbackLabel;
  if (lang === 'en') {
    const firstKw = found.keywords.en[0];
    if (firstKw) {
      return firstKw.charAt(0).toUpperCase() + firstKw.slice(1);
    }
  }
  return found.label;
}

export function getHabitIconCategoryLabel(
  categoryName: string,
  lang: Lang = 'id',
): string {
  return t(lang).iconPicker.categories[categoryName] ?? categoryName;
}

export function getHabitColorLabel(key: HabitColorKey, lang: Lang = 'id'): string {
  return t(lang).colors[key] ?? HABIT_COLOR_MAP[key]?.label ?? key;
}

export function formatUnitDisplay(
  unit: string | null | undefined,
  target = 2,
  lang: Lang = 'id',
): string {
  if (!unit) return '';
  if (lang === 'id') return unit;
  const formatter = t(lang).presetUnits[unit];
  return formatter ? formatter(target) : unit;
}

/**
 * Mencari ikon berdasarkan keywords.id, keywords.en, label, dan nama kategori (PRD v1.3.0 bagian 3.5).
 * Cocok sebagian, tidak membedakan huruf besar/kecil, spasi awal/akhir diabaikan.
 * Untuk banyak kata, semua kata harus cocok.
 */
export function filterHabitIconCategories(query: string): readonly HabitIconCategory[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return HABIT_ICON_CATEGORIES;

  return HABIT_ICON_CATEGORIES.map((category) => {
    const categoryLower = category.name.toLowerCase();
    const icons = category.icons.filter((item) => {
      const fields = [
        categoryLower,
        item.label.toLowerCase(),
        ...item.keywords.id.map((kw) => kw.toLowerCase()),
        ...item.keywords.en.map((kw) => kw.toLowerCase()),
      ];
      return tokens.every((token) => fields.some((field) => field.includes(token)));
    });
    return { name: category.name, icons };
  }).filter((cat) => cat.icons.length > 0);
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

export function formatReminderOffsetLabel(
  offsetMin: number,
  lang: Lang = 'id',
): string {
  const dict = t(lang).reminderOffsets;
  if (offsetMin === 60) return dict.oneHourBefore;
  if (offsetMin > 0) return dict.minutesBefore(offsetMin);
  return dict.atTime;
}

export function formatTimeDisplayId(hhmm: string): string {
  return hhmm.trim().replace(':', '.');
}

export const DEFAULT_HABIT_ICON = 'water';
export const DEFAULT_HABIT_COLOR: HabitColorKey = 'orange';
