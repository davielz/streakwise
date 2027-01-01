import { useSyncExternalStore } from 'react';
import { en } from './en';
import { id } from './id';

export type Lang = 'id' | 'en';
export type Dictionary = typeof id;

export const LANGUAGE_STORAGE_KEY = 'language';

export function parseLang(value: string | null | undefined): Lang | null {
  if (value === 'id' || value === 'en') {
    return value;
  }
  return null;
}

export function detectDeviceLang(
  navigatorLang: string | undefined = typeof navigator !== 'undefined'
    ? navigator.language
    : undefined,
): Lang {
  if (!navigatorLang) return 'en';
  const normalized = navigatorLang.trim().toLowerCase();
  if (normalized.startsWith('id') || normalized.startsWith('in')) {
    return 'id';
  }
  return 'en';
}

export function readStoredLang(): Lang | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseLang(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredLang(lang: Lang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Tetap terapkan bahasa di memori meski penyimpanan dibatasi.
  }
}

export function getInitialLang(): Lang {
  return readStoredLang() ?? detectDeviceLang();
}

export function applyLangToDocument(lang: Lang): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
}

export function t(lang: Lang): Dictionary {
  return lang === 'en' ? en : id;
}

let activeLangSnapshot: Lang = getInitialLang();
const listeners = new Set<() => void>();

export function syncActiveLang(lang: Lang): void {
  if (activeLangSnapshot === lang) return;
  activeLangSnapshot = lang;
  for (const listener of listeners) {
    listener();
  }
}

function subscribeLang(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getLangSnapshot(): Lang {
  return activeLangSnapshot;
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLangSnapshot, getLangSnapshot);
}

export function useT(): Dictionary {
  return t(useLang());
}
