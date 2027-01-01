import { describe, expect, it } from 'vitest';
import { waterOutline, arrowBackOutline } from 'ionicons/icons';
import { buildHeatmapGrid } from './heatmap';
import { SHARE_BACKGROUNDS, SHARE_BG_KEYS } from './shareBackgrounds';
import {
  SHARE_RATIO_HEIGHTS,
  buildShareFileName,
  computeDaysActive,
  computeHeatmapCellMetrics,
  computeShareCardDimensions,
  computeShareCardPlacement,
  computeShareDateRangeStart,
  convertIoniconToExportSvg,
  filterShareMonthLabels,
  getContrastRatio,
  getReadableHeatmapAccent,
  getShareHeatmapLevelFill,
  getShareHeatmapStrips,
  getShareHeatmapWindow,
  getShareStatsColumns,
  mixHex,
  sanitizeSvgId,
  sortShareBadgeIds,
  truncateTextToWidth,
} from './shareLayout';

describe('shareLayout placement & stats columns (PRD 5.5, 5.8)', () => {
  it('places card cleanly across all 3 aspect ratios and flags dense scaling', () => {
    // Small card fits at scale 1 on Story
    const story = computeShareCardPlacement(1000, SHARE_RATIO_HEIGHTS['9:16']);
    expect(story.scale).toBe(1);
    expect(story.x).toBe(90); // 540 - 450
    expect(story.y).toBeGreaterThanOrEqual(72);
    expect(story.y).toBeLessThanOrEqual(1920 - 1000 - 200);
    expect(story.watermarkX).toBe(72);
    expect(story.watermarkY).toBe(1920 - 132);
    expect(story.isDense).toBe(false);

    // Tall card scales down on Square (1:1) and triggers dense hint when k < 0.75
    const square = computeShareCardPlacement(1200, SHARE_RATIO_HEIGHTS['1:1']);
    expect(square.scale).toBeCloseTo((1080 - 72 - 200) / 1200, 5);
    expect(square.scale).toBeLessThan(0.75);
    expect(square.isDense).toBe(true);
    expect(square.watermarkX).toBe(72);
    expect(square.watermarkY).toBe(1080 - 132);

    // Post ratio (4:5)
    const post = computeShareCardPlacement(1000, SHARE_RATIO_HEIGHTS['4:5']);
    expect(post.scale).toBe(1);
    expect(post.y).toBeGreaterThanOrEqual(72);
    expect(post.y).toBeLessThanOrEqual(1350 - 1000 - 200);
  });

  it('computes stats column count for 0 to 6 items', () => {
    expect(getShareStatsColumns(0)).toBe(0);
    expect(getShareStatsColumns(1)).toBe(1);
    expect(getShareStatsColumns(2)).toBe(2);
    expect(getShareStatsColumns(3)).toBe(3);
    expect(getShareStatsColumns(4)).toBe(2);
    expect(getShareStatsColumns(5)).toBe(3);
    expect(getShareStatsColumns(6)).toBe(3);
  });

  it('computes card dimensions cleanly when header, stats, or badges are hidden', () => {
    const empty = computeShareCardDimensions({
      showHeader: false,
      rangeWeeks: 13,
      statsCount: 0,
      badgesCount: 0,
    });
    expect(empty.statsRuleY).toBeNull();
    expect(empty.badgesRuleY).toBeNull();

    const full = computeShareCardDimensions({
      showHeader: true,
      rangeWeeks: 52,
      statsCount: 6,
      badgesCount: 4,
    });
    expect(full.stripCount).toBe(2);
    expect(full.statsRuleY).not.toBeNull();
    expect(full.badgesRuleY).not.toBeNull();
    expect(full.height).toBeGreaterThan(empty.height);
  });
});

describe('shareLayout heatmap windows & month labels (PRD 5.7)', () => {
  it('builds exact 13, 26, and 52 week windows across year boundary', () => {
    // 2027-01-01 is Friday; Sunday of that week is 2027-01-03
    const w13 = getShareHeatmapWindow('2027-01-01', 13);
    expect(w13.rangeEnd).toBe('2027-01-03');
    expect(w13.rangeStart).toBe('2026-10-05'); // Monday, 13 weeks total

    const grid13 = buildHeatmapGrid({
      ...w13,
      habitStartDate: '2026-01-01',
      today: '2027-01-01',
      checkIns: [],
      lang: 'en',
    });
    expect(grid13.columns).toBe(13);

    const w26 = getShareHeatmapWindow('2027-01-01', 26);
    expect(w26.rangeEnd).toBe('2027-01-03');
    expect(w26.rangeStart).toBe('2026-07-06');

    const strips52 = getShareHeatmapStrips('2027-01-01', 52);
    expect(strips52).toHaveLength(2);
    expect(strips52[0].cols).toBe(26);
    expect(strips52[1].cols).toBe(26);
    expect(strips52[0].rangeStart).toBe('2026-01-05');
    expect(strips52[1].rangeEnd).toBe('2027-01-03');
  });

  it('filters crowded first month label and last-column label', () => {
    const filtered = filterShareMonthLabels(
      [
        { label: 'Okt', col: 0 },
        { label: 'Nov', col: 2 }, // < 3 cols from first -> skip Okt
        { label: 'Des', col: 6 },
        { label: 'Jan', col: 12 }, // last column (13 - 1) -> skip Jan
      ],
      13,
    );
    expect(filtered).toEqual([
      { label: 'Nov', col: 2 },
      { label: 'Des', col: 6 },
    ]);

    const keptFirst = filterShareMonthLabels(
      [
        { label: 'Okt', col: 0 },
        { label: 'Nov', col: 3 }, // >= 3 cols -> keep Okt
        { label: 'Des', col: 8 },
      ],
      13,
    );
    expect(keptFirst).toEqual([
      { label: 'Okt', col: 0 },
      { label: 'Nov', col: 3 },
      { label: 'Des', col: 8 },
    ]);
  });

  it('computes heatmap cell metrics aligning right edge to 700 px', () => {
    const m13 = computeHeatmapCellMetrics(13);
    expect(12 * m13.pitch + m13.size).toBeCloseTo(700, 5);
    expect(m13.radius).toBeCloseTo(m13.size * 0.24, 5);
  });

  it('computes date range start and inclusive days active', () => {
    expect(computeShareDateRangeStart('2026-10-05', '2026-01-01', '2026-12-31')).toBe('2026-10-05');
    expect(computeShareDateRangeStart('2026-10-05', '2026-11-10', '2026-12-31')).toBe('2026-11-10');
    expect(computeDaysActive('2026-12-28', '2026-12-31')).toBe(4);
    expect(computeDaysActive('2026-12-31', '2026-12-31')).toBe(1);
    expect(computeDaysActive('2027-01-02', '2026-12-31')).toBe(0);
  });
});

describe('shareLayout colors, icon conversion, badges, truncation & filename (PRD 5.6, 5.7, 5.10, 5.12)', () => {
  it('mixes hex colors and adjusts low-contrast accents on light cards', () => {
    expect(mixHex('#000000', '#FFFFFF', 0)).toBe('#000000');
    expect(mixHex('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');

    // Yellow (#FACC15) has contrast < 2 against white, so darkens on light card
    expect(getContrastRatio('#FACC15', '#FFFFFF')).toBeLessThan(2);
    const lightYellow = getReadableHeatmapAccent('#FACC15', 'light');
    expect(lightYellow).not.toBe('#FACC15');
    expect(lightYellow).toBe(mixHex('#FACC15', '#17100E', 0.2));

    // Dark card leaves color untouched
    expect(getReadableHeatmapAccent('#FACC15', 'dark')).toBe('#FACC15');

    // Heatmap levels are pure hex (no color-mix)
    const l2 = getShareHeatmapLevelFill(2, '#F97316', '#352924');
    expect(l2).toMatch(/^#[0-9A-F]{6}$/);
    expect(getShareHeatmapLevelFill(0, '#F97316', '#352924')).toBe('#352924');
    expect(getShareHeatmapLevelFill(4, '#F97316', '#352924')).toBe('#F97316');
  });

  it('converts Ionicons SVG data URLs to standalone export markup without CSS classes', () => {
    const water = convertIoniconToExportSvg(waterOutline, '#FFFFFF');
    expect(water.viewBox).toBe('0 0 512 512');
    expect(water.innerMarkup).not.toContain('ionicon-fill-none');
    expect(water.innerMarkup).not.toContain('ionicon-stroke-width');
    expect(water.innerMarkup).toContain('fill="none"');
    expect(water.innerMarkup).toContain('stroke-width="32"');
    expect(water.wrapperStroke).toBe('#FFFFFF');

    const back = convertIoniconToExportSvg(arrowBackOutline, '#17100E');
    expect(back.innerMarkup).not.toContain('ionicon-fill-none');
    expect(back.innerMarkup).toContain('fill="none"');
    expect(back.innerMarkup).toContain("stroke-width='48px'");
  });

  it('renders all 8 backgrounds deterministically with sanitized IDs and custom warna gradient', () => {
    expect(SHARE_BG_KEYS).toHaveLength(8);
    for (const key of SHARE_BG_KEYS) {
      const def = SHARE_BACKGROUNDS[key];
      const svg1 = def.draw(1920, ':r1:', '#22C55E', false);
      const svg2 = def.draw(1920, ':r1:', '#22C55E', false);
      expect(svg1).toBe(svg2);
      expect(svg1).not.toContain(':r1:'); // colons stripped
      expect(sanitizeSvgId(':r1:')).toBe('r1');
    }

    const warnaSvg = SHARE_BACKGROUNDS.warna.draw(1920, 'w1', '#3B82F6', false);
    expect(warnaSvg).toContain(mixHex('#3B82F6', '#FFFFFF', 0.25));
    expect(warnaSvg).toContain('#3B82F6');
    expect(warnaSvg).toContain(mixHex('#3B82F6', '#17100E', 0.65));

    // Thumbnail thickens contour and silk strokes
    const konturThumb = SHARE_BACKGROUNDS.kontur.draw(1530, 'k1', '#F97316', true);
    expect(konturThumb).toContain('stroke-width="6"');
    const sutraThumb = SHARE_BACKGROUNDS.sutra.draw(1530, 's1', '#F97316', true);
    expect(sutraThumb).toContain('stroke-width="6"');
  });

  it('sorts badges by ALL_MILESTONES order, truncates long names, and builds safe PNG filenames', () => {
    expect(sortShareBadgeIds(['streak_7', 'rep_10', 'rep_1', 'streak_3', 'rep_100'])).toEqual([
      'rep_1',
      'rep_10',
      'rep_100',
      'streak_3',
    ]);

    const short = truncateTextToWidth('Baca', 640, undefined, (s) => s.length * 30);
    expect(short).toBe('Baca');
    const long = truncateTextToWidth('Membaca buku setiap malam', 200, undefined, (s) => s.length * 30);
    expect(long.endsWith('…')).toBe(true);
    expect(long.length * 30).toBeLessThanOrEqual(200);

    const file = buildShareFileName('Baca & Tulis <10 hal>', new Date(2027, 0, 2, 14, 5, 0));
    expect(file).toBe('streakwise-baca-tulis-10-hal-20270102-1405.png');
    const longNameFile = buildShareFileName(
      'Kebiasaan sangat panjang sekali setiap hari tanpa henti',
      new Date(2027, 0, 2, 14, 5, 0),
    );
    expect(longNameFile).toMatch(/^streakwise-[a-z0-9-]{1,30}-20270102-1405\.png$/);
    expect(buildShareFileName('!!!', new Date(2027, 0, 2, 14, 5, 0))).toBe(
      'streakwise-habit-20270102-1405.png',
    );
  });
});
