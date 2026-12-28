import { describe, expect, it } from 'vitest';
import {
  buildHeatmapGrid,
  getCardHeatmapWindow,
  getDetailHeatmapWindow,
} from './heatmap';

describe('heatmap (pure logic)', () => {
  it('starts 12-month card window from habit start month when age <= 12 months', () => {
    const win = getCardHeatmapWindow('2026-10-15', '2026-12-28');
    expect(win).toEqual({
      rangeStart: '2026-10-01',
      rangeEnd: '2027-09-30',
    });
  });

  it('shifts 12-month card window to last 12 months when habit age > 12 months', () => {
    const win = getCardHeatmapWindow('2025-05-10', '2026-12-28');
    expect(win).toEqual({
      rangeStart: '2026-01-01',
      rangeEnd: '2026-12-31',
    });
  });

  it('spans detail heatmap from start month up to today (minimum 12 months)', () => {
    expect(getDetailHeatmapWindow('2025-05-10', '2026-12-28')).toEqual({
      rangeStart: '2025-05-01',
      rangeEnd: '2026-12-31',
    });
    expect(getDetailHeatmapWindow('2026-10-15', '2026-12-28')).toEqual({
      rangeStart: '2026-10-01',
      rangeEnd: '2027-09-30',
    });
  });

  it('builds 7-row weekly SVG grid with future, empty, checked, and month labels', () => {
    const win = getCardHeatmapWindow('2026-12-10', '2026-12-28');
    const grid = buildHeatmapGrid({
      ...win,
      habitStartDate: '2026-12-10',
      today: '2026-12-28',
      checkIns: ['2026-12-10', '2026-12-28'],
    });

    expect(grid.columns).toBeGreaterThanOrEqual(52);
    expect(grid.monthLabels.length).toBe(12);
    expect(grid.monthLabels[0].label).toBe('Des');

    const dec10 = grid.cells.find((c) => c.date === '2026-12-10');
    const dec20 = grid.cells.find((c) => c.date === '2026-12-20');
    const jan05 = grid.cells.find((c) => c.date === '2027-01-05');
    expect(dec10?.state).toBe('checked');
    expect(dec20?.state).toBe('empty');
    expect(jan05?.state).toBe('future');
  });
});
