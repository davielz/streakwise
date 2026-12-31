import { describe, expect, it } from 'vitest';
import {
  HABIT_COLORS,
  HABIT_COLOR_MAP,
  HABIT_ICONS,
  HABIT_ICON_CATEGORIES,
  filterHabitIconCategories,
  getHabitIconSrc,
  normalizeHabitIconKey,
} from '../constants/habitOptions';

const EXPECTED_COLORS: readonly { key: string; hex: string }[] = [
  { key: 'red', hex: '#EF4444' },
  { key: 'orange', hex: '#F97316' },
  { key: 'peach', hex: '#FDA77F' },
  { key: 'yellow', hex: '#FACC15' },
  { key: 'olive', hex: '#A3A33A' },
  { key: 'lime', hex: '#84CC16' },
  { key: 'green', hex: '#22C55E' },
  { key: 'forest', hex: '#15803D' },
  { key: 'teal', hex: '#14B8A6' },
  { key: 'cyan', hex: '#22D3EE' },
  { key: 'blue', hex: '#3B82F6' },
  { key: 'indigo', hex: '#6366F1' },
  { key: 'lavender', hex: '#B4A0FF' },
  { key: 'purple', hex: '#9333EA' },
  { key: 'fuchsia', hex: '#D946EF' },
  { key: 'pink', hex: '#F472B6' },
  { key: 'brown', hex: '#A8713A' },
  { key: 'slate', hex: '#64748B' },
];

const LEGACY_ICON_KEYS = [
  'water',
  'barbell',
  'footsteps',
  'bicycle',
  'book',
  'journal',
  'school',
  'code',
  'briefcase',
  'bed',
  'alarm',
  'sunny',
  'nutrition',
  'cafe',
  'leaf',
  'heart',
  'medkit',
  'music',
  'palette',
  'brush',
  'bulb',
  'wallet',
  'people',
  'flame',
] as const;

describe('habitOptions (PRD 6.4, 6.5, Lampiran A)', () => {
  it('defines exactly 18 colors in PRD 6.4 order and hex values', () => {
    expect(HABIT_COLORS).toHaveLength(18);
    expect(HABIT_COLORS.map((c) => ({ key: c.key, hex: c.hex }))).toEqual(
      EXPECTED_COLORS,
    );
    expect(new Set(HABIT_COLORS.map((c) => c.key)).size).toBe(18);
  });

  it('preserves all 8 legacy color keys with valid map entries', () => {
    for (const key of [
      'red',
      'orange',
      'yellow',
      'green',
      'teal',
      'blue',
      'purple',
      'pink',
    ] as const) {
      expect(HABIT_COLOR_MAP[key]).toBeDefined();
      expect(HABIT_COLOR_MAP[key].key).toBe(key);
    }
  });

  it('defines exactly 100 unique icons across 10 categories', () => {
    expect(HABIT_ICON_CATEGORIES).toHaveLength(10);
    for (const cat of HABIT_ICON_CATEGORIES) {
      expect(cat.icons).toHaveLength(10);
    }
    expect(HABIT_ICONS).toHaveLength(100);
    expect(new Set(HABIT_ICONS.map((i) => i.key)).size).toBe(100);
    for (const item of HABIT_ICONS) {
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(item.icon).toBeTruthy();
    }
  });

  it('maps every v1.1.0 legacy icon key to a valid icon src', () => {
    for (const key of LEGACY_ICON_KEYS) {
      expect(getHabitIconSrc(key)).toBeTruthy();
    }
    expect(normalizeHabitIconKey('code')).toBe('code-slash');
    expect(normalizeHabitIconKey('music')).toBe('musical-notes');
    expect(normalizeHabitIconKey('palette')).toBe('color-palette');
    expect(getHabitIconSrc('code')).toBe(getHabitIconSrc('code-slash'));
    expect(getHabitIconSrc('music')).toBe(getHabitIconSrc('musical-notes'));
    expect(getHabitIconSrc('palette')).toBe(getHabitIconSrc('color-palette'));
  });

  it('provides at least 2 non-empty id and en keywords for all 100 unique icons (PRD v1.3.0 3.5)', () => {
    expect(HABIT_ICONS).toHaveLength(100);
    expect(new Set(HABIT_ICONS.map((i) => i.key)).size).toBe(100);

    for (const item of HABIT_ICONS) {
      expect(item.keywords.id.length).toBeGreaterThanOrEqual(2);
      expect(item.keywords.en.length).toBeGreaterThanOrEqual(2);
      for (const kw of [...item.keywords.id, ...item.keywords.en]) {
        expect(kw.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('searches icons by id/en keywords, label, category, multi-word, case-insensitive, and empty result', () => {
    const collectKeys = (q: string) =>
      filterHabitIconCategories(q).flatMap((c) => c.icons.map((i) => i.key));

    // Empty / whitespace returns all 100 icons
    expect(collectKeys('')).toHaveLength(100);
    expect(collectKeys('   ')).toHaveLength(100);

    // Indonesian keyword (partial, case-insensitive, trimmed)
    expect(collectKeys('  GOWES  ')).toContain('bicycle');
    expect(collectKeys('hidr')).toContain('water');
    expect(collectKeys('ngoding')).toContain('code-slash');

    // English keyword
    expect(collectKeys('hydration')).toContain('water');
    expect(collectKeys('weightlifting')).toContain('barbell');
    expect(collectKeys('budget')).toContain('pie-chart');

    // Category match
    const finance = filterHabitIconCategories('keuangan');
    expect(finance).toHaveLength(1);
    expect(finance[0].icons).toHaveLength(10);

    // Multi-word: all words must match
    expect(collectKeys('olahraga sepeda')).toEqual(['bicycle']);
    expect(collectKeys('tetes mata')).toEqual(['eyedrop']);
    expect(collectKeys('air gym')).toEqual([]);

    // No match
    expect(filterHabitIconCategories('zzz-tidak-ada')).toEqual([]);
  });
});
