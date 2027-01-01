import { addDays, differenceInCalendarDays, endOfWeek } from 'date-fns';
import { format } from 'date-fns';
import type { HabitWithMeta } from '../types/habit';
import { formatLocalDate, parseLocalDate } from '../utils/date';
import { getCompletedDates } from './goals';
import type { HeatmapLevel, HeatmapMonthLabel } from './heatmap';
import { ALL_MILESTONES } from './milestones';

export type ShareRatioKey = '9:16' | '4:5' | '1:1';
export type ShareCardTheme = 'dark' | 'light';
export type ShareRangeWeeks = 13 | 26 | 52;
export type ShareStatKey = 'total' | 'cur' | 'best' | 'rate' | 'month' | 'age';
export type ShareDataToggleKey = 'name' | 'date' | ShareStatKey;

export const SHARE_CANVAS_WIDTH = 1080;
export const SHARE_CARD_WIDTH = 900;
export const SHARE_CARD_PADDING = 64;
export const SHARE_CARD_INNER_WIDTH = 772;
export const SHARE_CARD_RADIUS = 56;
export const SHARE_HEADER_ICON_SIZE = 104;
export const SHARE_HEADER_ICON_RADIUS = 30;
export const SHARE_HEADER_NAME_MAX_WIDTH = 640;
export const SHARE_HEADER_GAP_BOTTOM = 56;
export const SHARE_HEATMAP_DAY_COL_WIDTH = 72;
export const SHARE_HEATMAP_WIDTH = 700;
export const SHARE_HEATMAP_STRIP_GAP = 32;
export const SHARE_HEATMAP_MONTH_ROW_HEIGHT = 44;
export const SHARE_RULE_TOP_GAP = 52;
export const SHARE_RULE_HEIGHT = 2;
export const SHARE_RULE_BOTTOM_GAP = 46;
export const SHARE_STAT_ROW_HEIGHT = 156;
export const SHARE_BADGE_ROW_HEIGHT = 190;
export const SHARE_MIN_TOP_MARGIN = 72;
export const SHARE_MIN_BOTTOM_MARGIN = 200;
export const SHARE_WATERMARK_SIZE = 76;
export const SHARE_WATERMARK_RADIUS = 19;
export const SHARE_FONT_FAMILY = 'Roboto, system-ui, sans-serif';

export const SHARE_RATIO_HEIGHTS: Record<ShareRatioKey, number> = {
  '9:16': 1920,
  '4:5': 1350,
  '1:1': 1080,
};

export const SHARE_STATS_ORDER: readonly ShareStatKey[] = [
  'total',
  'cur',
  'best',
  'rate',
  'month',
  'age',
];

export interface ShareCardPalette {
  cardBg: string;
  ink: string;
  mute: string;
  empty: string;
  line: string;
  borderStroke: string;
}

export const SHARE_CARD_PALETTES: Record<ShareCardTheme, ShareCardPalette> = {
  dark: {
    cardBg: '#1A1210',
    ink: '#F8F1EC',
    mute: '#AE9F97',
    empty: '#352924',
    line: '#33271F',
    borderStroke: '#FFFFFF',
  },
  light: {
    cardBg: '#FFFFFF',
    ink: '#17100E',
    mute: '#77695F',
    empty: '#EAE3DF',
    line: '#EDE7E3',
    borderStroke: '#000000',
  },
};

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{6})$/;

export function sanitizeSvgId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || 'sw';
}

function parseHexRgb(hex: string): [number, number, number] {
  const match = HEX_COLOR_REGEX.exec(hex.trim());
  if (!match) return [249, 115, 22]; // #F97316 fallback
  const value = match[1];
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function toHexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

/**
 * Mencampur dua warna hex secara linear: `weightB` = 0 -> hexA, 1 -> hexB.
 */
export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const w = Math.max(0, Math.min(1, weightB));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = r1 + (r2 - r1) * w;
  const g = g1 + (g2 - g1) * w;
  const b = b1 + (b2 - b1) * w;
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Pada card Terang, bila kontras warna kebiasaan terhadap putih di bawah 2:1,
 * campur dengan 20% #17100E agar kotak terisi tetap terbaca (PRD 5.7).
 */
export function getReadableHeatmapAccent(
  habitHex: string,
  theme: ShareCardTheme,
): string {
  if (theme === 'light' && getContrastRatio(habitHex, '#FFFFFF') < 2) {
    return mixHex(habitHex, '#17100E', 0.2);
  }
  return HEX_COLOR_REGEX.test(habitHex.trim()) ? habitHex.toUpperCase() : '#F97316';
}

/**
 * Warna hex sel heatmap level 0–4 tanpa CSS color-mix (PRD 5.7 & 5.12).
 */
export function getShareHeatmapLevelFill(
  level: HeatmapLevel,
  accentHex: string,
  emptyHex: string,
): string {
  switch (level) {
    case 4:
      return accentHex;
    case 3:
      return mixHex(emptyHex, accentHex, 0.72);
    case 2:
      return mixHex(emptyHex, accentHex, 0.5);
    case 1:
      return mixHex(emptyHex, accentHex, 0.3);
    default:
      return emptyHex;
  }
}

export interface ShareCardPlacement {
  scale: number;
  x: number;
  y: number;
  watermarkX: number;
  watermarkY: number;
  isDense: boolean;
}

/**
 * Menempatkan card lebar 900 px pada kanvas 1080 × canvasH (PRD 5.5 & 5.11).
 */
export function computeShareCardPlacement(
  cardH: number,
  canvasH: number,
): ShareCardPlacement {
  const safeCardH = Math.max(1, cardH);
  const scale = Math.min(
    1,
    (canvasH - SHARE_MIN_TOP_MARGIN - SHARE_MIN_BOTTOM_MARGIN) / safeCardH,
  );
  const free = canvasH - safeCardH * scale;
  const y = Math.max(
    SHARE_MIN_TOP_MARGIN,
    Math.min(free / 2.618, free - SHARE_MIN_BOTTOM_MARGIN),
  );
  const x = SHARE_CANVAS_WIDTH / 2 - (SHARE_CARD_WIDTH / 2) * scale;
  const watermarkX = SHARE_MIN_TOP_MARGIN; // 72 px tetap di kiri bawah, tidak mengikuti x card
  const watermarkY = canvasH - 132;
  return {
    scale,
    x,
    y,
    watermarkX,
    watermarkY,
    isDense: scale < 0.75,
  };
}

/**
 * Jumlah kolom statistik untuk 1–6 item (PRD 5.8).
 */
export function getShareStatsColumns(count: number): number {
  if (count <= 0) return 0;
  if (count <= 3) return count;
  if (count === 4) return 2;
  return 3;
}

export interface ShareHeatmapWindow {
  rangeStart: string;
  rangeEnd: string;
}

/**
 * Rentang heatmap tetap 13, 26, atau 52 minggu, berakhir Minggu minggu berjalan (PRD 5.7).
 */
export function getShareHeatmapWindow(
  today: string,
  weeks: ShareRangeWeeks,
): ShareHeatmapWindow {
  const end = endOfWeek(parseLocalDate(today), { weekStartsOn: 1 });
  const start = addDays(end, -(weeks * 7 - 1));
  return {
    rangeStart: formatLocalDate(start),
    rangeEnd: formatLocalDate(end),
  };
}

export interface ShareHeatmapStripSpec {
  rangeStart: string;
  rangeEnd: string;
  cols: number;
}

export function getShareHeatmapStrips(
  today: string,
  weeks: ShareRangeWeeks,
): ShareHeatmapStripSpec[] {
  const full = getShareHeatmapWindow(today, weeks);
  if (weeks !== 52) {
    return [{ rangeStart: full.rangeStart, rangeEnd: full.rangeEnd, cols: weeks }];
  }
  const firstStart = parseLocalDate(full.rangeStart);
  const firstEnd = addDays(firstStart, 26 * 7 - 1);
  const secondStart = addDays(firstEnd, 1);
  return [
    { rangeStart: full.rangeStart, rangeEnd: formatLocalDate(firstEnd), cols: 26 },
    { rangeStart: formatLocalDate(secondStart), rangeEnd: full.rangeEnd, cols: 26 },
  ];
}

export interface HeatmapCellMetrics {
  pitch: number;
  size: number;
  radius: number;
  gridHeight: number;
}

export function computeHeatmapCellMetrics(cols: number): HeatmapCellMetrics {
  const safeCols = Math.max(1, cols);
  const pitch = SHARE_HEATMAP_WIDTH / (safeCols - 0.17);
  const size = pitch * 0.83;
  const radius = size * 0.24;
  const gridHeight = 6 * pitch + size;
  return { pitch, size, radius, gridHeight };
}

/**
 * Menyaring label bulan (PRD 5.7):
 * - Lewati label bulan pertama bila label berikutnya kurang dari 3 kolom.
 * - Lewati label yang jatuh di kolom terakhir.
 */
export function filterShareMonthLabels(
  labels: readonly HeatmapMonthLabel[],
  totalCols: number,
): HeatmapMonthLabel[] {
  const result: HeatmapMonthLabel[] = [];
  for (let i = 0; i < labels.length; i += 1) {
    const label = labels[i];
    if (i === 0 && labels.length > 1 && labels[1].col - label.col < 3) {
      continue;
    }
    if (label.col >= totalCols - 1) {
      continue;
    }
    result.push(label);
  }
  return result;
}

export function computeShareDateRangeStart(
  rangeStart: string,
  habitStartDate: string,
  today: string,
): string {
  const later = rangeStart > habitStartDate ? rangeStart : habitStartDate;
  return later > today ? today : later;
}

export function computeDaysActive(startDate: string, today: string): number {
  if (today < startDate) return 0;
  return differenceInCalendarDays(parseLocalDate(today), parseLocalDate(startDate)) + 1;
}

export function computeCurrentMonthCompletedDays(
  habit: Pick<HabitWithMeta, 'goalHistory' | 'checkInValues'>,
  today: string,
): number {
  const monthPrefix = today.slice(0, 7);
  const completed = getCompletedDates(habit.goalHistory, habit.checkInValues);
  return completed.filter((d) => d.startsWith(monthPrefix) && d <= today).length;
}

export function sortShareBadgeIds(badgeIds: readonly string[]): string[] {
  const unique = new Set(badgeIds);
  return ALL_MILESTONES.filter((m) => unique.has(m.id))
    .slice(0, 4)
    .map((m) => m.id);
}

export interface ConvertedIoniconSvg {
  viewBox: string;
  innerMarkup: string;
  wrapperFill: string;
  wrapperStroke: string;
}

/**
 * Mengonversi data URL SVG Ionicons menjadi markup mandiri tanpa class CSS
 * agar tetap berwarna benar saat diekspor ke PNG (PRD 5.12).
 */
export function convertIoniconToExportSvg(
  dataUrl: string,
  colorHex: string,
): ConvertedIoniconSvg {
  const commaIdx = dataUrl.indexOf(',');
  const rawSvg = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const decoded = dataUrl.includes(';base64,')
    ? typeof atob === 'function'
      ? atob(rawSvg)
      : rawSvg
    : decodeURIComponent(rawSvg);

  const openMatch = /<svg\b([^>]*)>/i.exec(decoded);
  const openAttrs = openMatch?.[1] ?? '';
  const viewBoxMatch = /viewBox=['"]([^'"]+)['"]/i.exec(openAttrs);
  const viewBox = viewBoxMatch?.[1] ?? '0 0 512 512';
  const rootClassMatch = /class=['"]([^'"]+)['"]/i.exec(openAttrs);
  const rootFillNone = Boolean(rootClassMatch?.[1]?.includes('ionicon-fill-none'));

  const innerRaw = decoded
    .replace(/^[\s\S]*?<svg\b[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  const innerMarkup = innerRaw.replace(
    /class=['"]([^'"]+)['"]/gi,
    (_full, classList: string) => {
      const tokens = classList.split(/\s+/);
      const attrs: string[] = [];
      if (tokens.includes('ionicon-fill-none')) {
        attrs.push('fill="none"');
      }
      if (tokens.includes('ionicon-stroke-width')) {
        attrs.push('stroke-width="32"');
      }
      return attrs.join(' ');
    },
  );

  return {
    viewBox,
    innerMarkup,
    wrapperFill: rootFillNone ? 'none' : colorHex,
    wrapperStroke: colorHex,
  };
}

let cachedMeasureCanvas: HTMLCanvasElement | null = null;

function defaultMeasureText(text: string, font: string): number {
  if (typeof document !== 'undefined') {
    if (!cachedMeasureCanvas) {
      cachedMeasureCanvas = document.createElement('canvas');
    }
    const ctx = cachedMeasureCanvas.getContext('2d');
    if (ctx) {
      ctx.font = font;
      return ctx.measureText(text).width;
    }
  }
  return text.length * 30;
}

/**
 * Memotong teks agar tidak melebihi `maxWidth` dengan elipsis `…` (PRD 5.6).
 */
export function truncateTextToWidth(
  text: string,
  maxWidth: number,
  font: string = `800 52px ${SHARE_FONT_FAMILY}`,
  measure?: (value: string) => number,
): string {
  const measureFn = measure ?? ((value: string) => defaultMeasureText(value, font));
  if (measureFn(text) <= maxWidth) return text;

  const ellipsis = '…';
  let trimmed = text;
  while (trimmed.length > 0 && measureFn(trimmed + ellipsis) > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed.trimEnd() + ellipsis;
}

export function buildShareFileName(
  habitName: string,
  now: Date = new Date(),
): string {
  const slug = habitName
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/g, '');
  const safeSlug = slug || 'habit';
  return `streakwise-${safeSlug}-${format(now, 'yyyyMMdd-HHmm')}.png`;
}

export interface ShareCardDimensions {
  height: number;
  headerY: number;
  heatmapY: number;
  statsRuleY: number | null;
  statsY: number | null;
  badgesRuleY: number | null;
  badgesY: number | null;
  stripHeight: number;
  stripCount: number;
}

export function computeShareCardDimensions(params: {
  showHeader: boolean;
  rangeWeeks: ShareRangeWeeks;
  statsCount: number;
  badgesCount: number;
}): ShareCardDimensions {
  const stripCols = Math.min(params.rangeWeeks, 26);
  const stripCount = params.rangeWeeks === 52 ? 2 : 1;
  const metrics = computeHeatmapCellMetrics(stripCols);
  const stripHeight = SHARE_HEATMAP_MONTH_ROW_HEIGHT + metrics.gridHeight;

  let y = SHARE_CARD_PADDING;
  const headerY = y;
  if (params.showHeader) {
    y += SHARE_HEADER_ICON_SIZE + SHARE_HEADER_GAP_BOTTOM;
  }

  const heatmapY = y;
  y +=
    stripCount * stripHeight +
    (stripCount > 1 ? (stripCount - 1) * SHARE_HEATMAP_STRIP_GAP : 0);

  let statsRuleY: number | null = null;
  let statsY: number | null = null;
  if (params.statsCount > 0) {
    y += SHARE_RULE_TOP_GAP;
    statsRuleY = y;
    y += SHARE_RULE_BOTTOM_GAP;
    statsY = y;
    const cols = getShareStatsColumns(params.statsCount);
    const rows = Math.ceil(params.statsCount / cols);
    y += rows * SHARE_STAT_ROW_HEIGHT - 50;
  }

  let badgesRuleY: number | null = null;
  let badgesY: number | null = null;
  if (params.badgesCount > 0) {
    y += SHARE_RULE_TOP_GAP;
    badgesRuleY = y;
    y += SHARE_RULE_BOTTOM_GAP;
    badgesY = y;
    y += SHARE_BADGE_ROW_HEIGHT;
  }

  return {
    height: y + SHARE_CARD_PADDING,
    headerY,
    heatmapY,
    statsRuleY,
    statsY,
    badgesRuleY,
    badgesY,
    stripHeight,
    stripCount,
  };
}
