import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { MediaSaver } from '@capgo/capacitor-media-saver';
import { t, type Lang } from '../i18n';
import { isShareCanceledError } from './backup';
import {
  SHARE_CANVAS_WIDTH,
  SHARE_RATIO_HEIGHTS,
  buildShareFileName,
  type ShareRatioKey,
} from './shareLayout';

export type ShareExportErrorKind = 'render' | 'save' | 'permission' | 'share';

export class ShareExportError extends Error {
  readonly kind: ShareExportErrorKind;

  constructor(kind: ShareExportErrorKind, message?: string) {
    super(message ?? kind);
    this.name = 'ShareExportError';
    this.kind = kind;
  }
}

export function getShareExportErrorMessage(
  err: unknown,
  lang: Lang,
  fallbackKind: ShareExportErrorKind,
): string {
  const dict = t(lang).share;
  const kind = err instanceof ShareExportError ? err.kind : fallbackKind;
  switch (kind) {
    case 'render':
      return dict.errRender;
    case 'permission':
      return dict.errPermission;
    case 'save':
      return dict.errSave;
    case 'share':
      return dict.errShare;
  }
}

/**
 * Merender elemen SVG pratinjau menjadi PNG data URL (1080 × H) (PRD 5.12).
 */
export async function renderShareSvgToPng(
  svgEl: SVGSVGElement,
  ratio: ShareRatioKey,
): Promise<string> {
  const width = SHARE_CANVAS_WIDTH;
  const height = SHARE_RATIO_HEIGHTS[ratio];

  try {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(width));
    clone.setAttribute('height', String(height));
    clone.removeAttribute('style');

    const serialized = new XMLSerializer().serializeToString(clone);
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new ShareExportError('render'));
      image.src = svgDataUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new ShareExportError('render');
    }

    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/png');
    if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) {
      throw new ShareExportError('render');
    }
    return dataUrl;
  } catch (err) {
    if (err instanceof ShareExportError) throw err;
    throw new ShareExportError('render');
  }
}

function stripPngDataUrlPrefix(dataUrl: string): string {
  const prefix = 'data:image/png;base64,';
  return dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl;
}

function triggerWebDownload(dataUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Menyimpan gambar PNG ke galeri (Pictures/Streakwise/) (PRD 5.13).
 */
export async function downloadShareImage(
  svgEl: SVGSVGElement,
  habitName: string,
  ratio: ShareRatioKey,
  now: Date = new Date(),
): Promise<{ fileName: string }> {
  const fileName = buildShareFileName(habitName, now);
  const dataUrl = await renderShareSvgToPng(svgEl, ratio);

  if (!Capacitor.isNativePlatform()) {
    triggerWebDownload(dataUrl, fileName);
    return { fileName };
  }

  try {
    let perm = await MediaSaver.checkPermissions();
    if (perm.photos !== 'granted') {
      perm = await MediaSaver.requestPermissions();
    }
    if (perm.photos !== 'granted') {
      throw new ShareExportError('permission');
    }
  } catch (err) {
    if (err instanceof ShareExportError) throw err;
    throw new ShareExportError('permission');
  }

  try {
    await MediaSaver.savePhoto({
      path: dataUrl,
      albumIdentifier: 'Streakwise',
      fileName,
    });
    return { fileName };
  } catch (err) {
    if (err instanceof ShareExportError) throw err;
    throw new ShareExportError('save');
  }
}

/**
 * Menulis PNG ke cache dan membuka lembar bagikan sistem (PRD 5.14).
 */
export async function shareHabitImage(
  svgEl: SVGSVGElement,
  habitName: string,
  ratio: ShareRatioKey,
  now: Date = new Date(),
): Promise<{ fileName: string; canceled: boolean }> {
  const fileName = buildShareFileName(habitName, now);
  const dataUrl = await renderShareSvgToPng(svgEl, ratio);

  if (!Capacitor.isNativePlatform()) {
    triggerWebDownload(dataUrl, fileName);
    return { fileName, canceled: false };
  }

  const cachePath = `share/${fileName}`;
  try {
    await Filesystem.writeFile({
      path: cachePath,
      data: stripPngDataUrlPrefix(dataUrl),
      directory: Directory.Cache,
      recursive: true,
    });
    const { uri } = await Filesystem.getUri({
      directory: Directory.Cache,
      path: cachePath,
    });
    await Share.share({
      files: [uri],
    });
    return { fileName, canceled: false };
  } catch (err) {
    if (isShareCanceledError(err)) {
      return { fileName, canceled: true };
    }
    if (err instanceof ShareExportError) throw err;
    throw new ShareExportError('share');
  }
}
