import { describe, expect, it } from 'vitest';
import { isTabRootPath, popTabHistory, pushTabVisit } from './tabHistory';

describe('tabHistory (pure logic)', () => {
  it('recognizes only main tab root paths', () => {
    expect(isTabRootPath('/tabs/habits')).toBe(true);
    expect(isTabRootPath('/tabs/progress')).toBe(true);
    expect(isTabRootPath('/tabs/block')).toBe(true);
    expect(isTabRootPath('/tabs/focus')).toBe(true);
    expect(isTabRootPath('/archive')).toBe(false);
    expect(isTabRootPath('/settings')).toBe(false);
    expect(isTabRootPath('/milestones')).toBe(false);
    expect(isTabRootPath('/')).toBe(false);
  });

  it('keeps each tab once ordered by most recent visit', () => {
    let history: string[] = [];
    history = pushTabVisit(history, '/tabs/habits');
    history = pushTabVisit(history, '/tabs/progress');
    history = pushTabVisit(history, '/tabs/focus');
    expect(history).toEqual([
      '/tabs/habits',
      '/tabs/progress',
      '/tabs/focus',
    ]);

    history = pushTabVisit(history, '/tabs/progress');
    expect(history).toEqual([
      '/tabs/habits',
      '/tabs/focus',
      '/tabs/progress',
    ]);

    // Halaman turunan tidak mengubah riwayat tab
    history = pushTabVisit(history, '/settings');
    expect(history).toEqual([
      '/tabs/habits',
      '/tabs/focus',
      '/tabs/progress',
    ]);
  });

  it('does not loop back-and-forth when revisiting same tab', () => {
    let history = ['/tabs/habits'];
    history = pushTabVisit(history, '/tabs/progress');
    history = pushTabVisit(history, '/tabs/habits');
    history = pushTabVisit(history, '/tabs/progress');
    expect(history).toEqual(['/tabs/habits', '/tabs/progress']);

    const firstPop = popTabHistory(history);
    expect(firstPop.targetPath).toBe('/tabs/habits');
    expect(firstPop.nextHistory).toEqual(['/tabs/habits']);

    const secondPop = popTabHistory(firstPop.nextHistory);
    expect(secondPop.targetPath).toBeNull();
    expect(secondPop.nextHistory).toEqual(['/tabs/habits']);
  });

  it('returns null target when history is empty or has only active tab', () => {
    expect(popTabHistory([])).toEqual({ nextHistory: [], targetPath: null });
    expect(popTabHistory(['/tabs/habits'])).toEqual({
      nextHistory: ['/tabs/habits'],
      targetPath: null,
    });
  });

  it('does not mutate input arrays', () => {
    const initial = ['/tabs/habits', '/tabs/progress'];
    const pushed = pushTabVisit(initial, '/tabs/block');
    const popped = popTabHistory(initial);
    expect(initial).toEqual(['/tabs/habits', '/tabs/progress']);
    expect(pushed).toEqual(['/tabs/habits', '/tabs/progress', '/tabs/block']);
    expect(popped.targetPath).toBe('/tabs/habits');
  });
});
