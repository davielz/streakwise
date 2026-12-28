import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { msUntilNextLocalMidnight } from '../utils/date';

/**
 * Memantau pergantian hari lokal saat aplikasi tetap terbuka, tab aktif kembali,
 * atau aplikasi kembali dari latar belakang (Android).
 */
export function useDayRollover(
  onCheckDay: () => void,
  onResume?: () => void,
): void {
  useEffect(() => {
    let midnightTimer: number | undefined;

    const scheduleNextMidnightCheck = () => {
      if (midnightTimer !== undefined) {
        window.clearTimeout(midnightTimer);
      }
      const delay = msUntilNextLocalMidnight() + 250;
      midnightTimer = window.setTimeout(() => {
        onCheckDay();
        scheduleNextMidnightCheck();
      }, delay);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        onCheckDay();
        onResume?.();
        scheduleNextMidnightCheck();
      }
    };

    const handleFocus = () => {
      onCheckDay();
    };

    scheduleNextMidnightCheck();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    let appStateListenerHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      void App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          onCheckDay();
          onResume?.();
          scheduleNextMidnightCheck();
        }
      }).then((handle) => {
        appStateListenerHandle = handle;
      });
    }

    return () => {
      if (midnightTimer !== undefined) {
        window.clearTimeout(midnightTimer);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      if (appStateListenerHandle) {
        void appStateListenerHandle.remove();
      }
    };
  }, [onCheckDay, onResume]);
}
