import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import type { IDBPDatabase } from 'idb';
import { putMediaBlob } from '../store/persist';

export const MAX_IMAGE_EDGE = 1080;
export const JPEG_QUALITY = 0.82;
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

const urlCache = new Map<string, string>();
let mediaDb: IDBPDatabase | null = null;

export function setMediaDb(db: IDBPDatabase | null): void {
  mediaDb = db;
}

export function mediaId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Creates (or returns) an object URL for an on-device blob and remembers it for persistence. */
export function registerMediaBlob(id: string, blob: Blob): string {
  const old = urlCache.get(id);
  if (old) URL.revokeObjectURL(old);
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  void putMediaBlob(mediaDb, id, blob);
  return url;
}

/** Rebuilds object URLs from blobs loaded out of IndexedDB at boot. */
export function hydrateMediaUrls(blobs: Record<string, Blob>): void {
  for (const [id, blob] of Object.entries(blobs)) {
    if (urlCache.has(id)) continue;
    urlCache.set(id, URL.createObjectURL(blob));
  }
}

/** Resolves a media ref: bundled `/media/seed/...` paths pass through, `media:<id>` reads the blob cache. */
export function mediaSrc(ref: string | null | undefined): string {
  if (!ref) return '';
  if (ref.startsWith('media:')) return urlCache.get(ref.slice(6)) ?? '';
  return ref;
}

export function hasMediaBlob(ref: string | null | undefined): boolean {
  if (!ref || !ref.startsWith('media:')) return true;
  return urlCache.has(ref.slice(6));
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head ?? '')?.[1] ?? 'image/jpeg';
  const bin = atob(body ?? '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image decode failed'));
    img.src = url;
  });
}

/**
 * Downscales an uploaded image to at most `maxEdge` on the long side and re-encodes as JPEG.
 * Keeps local storage small and image decode fast in the feed.
 */
export async function resizeImageBlob(blob: Blob, maxEdge = MAX_IMAGE_EDGE, quality = JPEG_QUALITY): Promise<Blob> {
  if (typeof document === 'undefined') return blob;
  let source: CanvasImageSource | null = null;
  let width = 0;
  let height = 0;
  let cleanup: (() => void) | null = null;
  try {
    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(blob);
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
      cleanup = () => {
        if (typeof bitmap.close === 'function') bitmap.close();
      };
    } else {
      const url = URL.createObjectURL(blob);
      const img = await loadImageElement(url);
      source = img;
      width = img.naturalWidth;
      height = img.naturalHeight;
      cleanup = () => URL.revokeObjectURL(url);
    }
    if (!source || width <= 0 || height <= 0) return blob;
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return blob;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, w, h);
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    return out && out.size > 0 ? out : blob;
  } catch {
    return blob;
  } finally {
    cleanup?.();
  }
}

function pickFiles(accept: string, multiple: boolean, max: number, capture = false): Promise<Blob[]> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve([]);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    if (multiple) input.multiple = true;
    if (capture) input.setAttribute('capture', 'environment');
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    input.style.opacity = '0';
    document.body.appendChild(input);
    let settled = false;
    const finish = (blobs: Blob[]) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(blobs.slice(0, max));
    };
    input.addEventListener('change', () => finish(Array.from(input.files ?? [])));
    input.addEventListener('cancel', () => finish([]));
    input.click();
  });
}

/** Gallery picker (multiple on web / WebView file chooser). */
export function pickImages(max = 1): Promise<Blob[]> {
  return pickFiles('image/*', max > 1, max, false);
}

/** Takes a photo with the native camera when available, otherwise falls back to a camera-capture input. */
export async function capturePhoto(): Promise<Blob | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        width: 1600,
        correctOrientation: true,
      });
      if (photo.dataUrl) return dataUrlToBlob(photo.dataUrl);
      return null;
    } catch {
      // Permission denied or no camera app: fall through to the file input.
    }
  }
  const files = await pickFiles('image/*', false, 1, true);
  return files[0] ?? null;
}

/** Gallery image via the native photo picker (single), with a file input fallback. */
export async function pickNativePhoto(): Promise<Blob | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Photos,
        width: 1600,
        correctOrientation: true,
      });
      if (photo.dataUrl) return dataUrlToBlob(photo.dataUrl);
      return null;
    } catch {
      // fall through
    }
  }
  const files = await pickFiles('image/*', false, 1, false);
  return files[0] ?? null;
}

export function pickVideoFile(): Promise<Blob | null> {
  return pickFiles('video/*', false, 1, false).then((files) => files[0] ?? null);
}

/** Resizes + stores an image, returning its `media:<id>` reference. */
export async function storeImageBlob(blob: Blob): Promise<string> {
  const resized = await resizeImageBlob(blob);
  const id = mediaId();
  registerMediaBlob(id, resized);
  return `media:${id}`;
}

/** Stores a video blob as-is and returns its `media:<id>` reference. */
export function storeVideoBlob(blob: Blob): string {
  const id = mediaId();
  registerMediaBlob(id, blob);
  return `media:${id}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Grabs a frame from a video blob as a poster image ref (falls back to null). */
export async function makeVideoPoster(blob: Blob): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  let url = '';
  try {
    url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = url;
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('timeout')), 2600);
      video.onloadeddata = () => {
        clearTimeout(t);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(t);
        reject(new Error('decode'));
      };
    });
    try {
      video.currentTime = Math.min(0.15, (video.duration || 1) * 0.1);
    } catch {
      // seeking is best-effort
    }
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      video.onseeked = finish;
      setTimeout(finish, 500);
    });
    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 1280;
    const scale = Math.min(1, 720 / Math.max(vw, vh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!out) return null;
    return await storeImageBlob(out);
  } catch {
    return null;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
