export const TAB_ROOT_PATHS = [
  '/tabs/habits',
  '/tabs/progress',
  '/tabs/block',
  '/tabs/focus',
] as const;

export type TabRootPath = (typeof TAB_ROOT_PATHS)[number];

export function isTabRootPath(pathname: string): pathname is TabRootPath {
  return (TAB_ROOT_PATHS as readonly string[]).includes(pathname);
}

/**
 * Mencatat kunjungan tab: tiap tab disimpan maksimal satu kali,
 * urut dari kunjungan paling lama ke paling baru (akhir array = tab aktif).
 */
export function pushTabVisit(
  history: readonly string[],
  pathname: string,
): string[] {
  if (!isTabRootPath(pathname)) {
    return [...history];
  }
  const withoutCurrent = history.filter((item) => item !== pathname);
  return [...withoutCurrent, pathname];
}

/**
 * Mengambil tab tujuan saat tombol back ditekan pada halaman utama tab.
 * Jika riwayat tersisa <= 1, targetPath bernilai null (siap keluar aplikasi).
 */
export function popTabHistory(history: readonly string[]): {
  nextHistory: string[];
  targetPath: TabRootPath | null;
} {
  if (history.length <= 1) {
    return { nextHistory: [...history], targetPath: null };
  }
  const nextHistory = history.slice(0, -1);
  const previous = nextHistory[nextHistory.length - 1];
  return {
    nextHistory,
    targetPath: isTabRootPath(previous) ? previous : null,
  };
}
