import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Mengecek preferensi "kurangi gerakan" secara aman di semua lingkungan (PRD 12.2).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Hook reaktif untuk mendeteksi preferensi `prefers-reduced-motion`.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Getaran ringan saat check (PRD 12.1 & 12.2).
 * Tetap berjalan saat reduced-motion aktif; kegagalan diabaikan tanpa pesan.
 */
export function triggerLightHaptic(): void {
  if (!Capacitor.isNativePlatform()) return;
  void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}

/**
 * Getaran sukses satu kali untuk perayaan badge (PRD 8.3 & 12.2).
 * Tetap berjalan saat reduced-motion aktif; kegagalan diabaikan tanpa pesan.
 */
export function triggerSuccessHaptic(): void {
  if (!Capacitor.isNativePlatform()) return;
  void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
}

/**
 * Animasi angka bergulir ringan berbasis requestAnimationFrame (PRD 12.1 & 12.2).
 * Saat `prefers-reduced-motion` aktif, langsung mengembalikan nilai akhir tanpa animasi.
 */
export function useAnimatedNumber(
  target: number,
  durationMs: number = 300,
  initialValue?: number,
  decimals: number = 0,
): number {
  const reducedMotion = useReducedMotion();
  const startVal = initialValue !== undefined ? initialValue : target;
  const [display, setDisplay] = useState<number>(reducedMotion ? target : startVal);
  const currentRef = useRef<number>(reducedMotion ? target : startVal);

  useEffect(() => {
    if (reducedMotion || durationMs <= 0 || currentRef.current === target) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    const from = currentRef.current;
    const diff = target - from;
    const startTime = performance.now();
    const factor = decimals > 0 ? Math.pow(10, decimals) : 1;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const rawNext = from + diff * eased;
      const nextValue =
        decimals > 0
          ? Math.round(rawNext * factor) / factor
          : Math.round(rawNext);
      currentRef.current = nextValue;
      setDisplay(nextValue);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs, reducedMotion, decimals]);

  return reducedMotion ? target : display;
}
