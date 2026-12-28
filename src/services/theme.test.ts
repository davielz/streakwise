import { describe, expect, it } from 'vitest';
import {
  getMetaColorSchemeContent,
  parseThemePreference,
  resolveTheme,
} from './theme';

describe('theme service (pure logic)', () => {
  it('parses stored theme preferences safely', () => {
    expect(parseThemePreference('light')).toBe('light');
    expect(parseThemePreference('dark')).toBe('dark');
    expect(parseThemePreference(null)).toBe('system');
    expect(parseThemePreference(undefined)).toBe('system');
    expect(parseThemePreference('invalid')).toBe('system');
  });

  it('resolves effective theme from preference and system setting', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('maps preference to color-scheme meta content', () => {
    expect(getMetaColorSchemeContent('system')).toBe('light dark');
    expect(getMetaColorSchemeContent('light')).toBe('light');
    expect(getMetaColorSchemeContent('dark')).toBe('dark');
  });
});
