import { useEffect, useState } from 'react';
import { get, set, createStore } from 'idb-keyval';

// Product photos: shrunk on the phone to WebP ≤ ~150 KB, kept in IndexedDB.
export const MAX_BYTES = 153600;
const MAX_EDGE = 1200;
const QUALITIES = [0.8, 0.7, 0.6, 0.5];

export function fitWithin(w, h, maxEdge) {
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

export async function shrinkUntilSmall(w, h, encode, maxBytes = MAX_BYTES) {
  let cw = w;
  let ch = h;
  let last;
  for (let round = 0; round < 6; round++) {
    for (const q of QUALITIES) {
      last = await encode(cw, ch, q);
      if (last.size <= maxBytes) return last;
    }
    cw = Math.round(cw * 0.8);
    ch = Math.round(ch * 0.8);
  }
  return last;
}

export async function compressToWebp(file) {
  const bitmap = await createImageBitmap(file);
  const { w, h } = fitWithin(bitmap.width, bitmap.height, MAX_EDGE);
  const canvas = document.createElement('canvas');
  const encode = (cw, ch, q) => {
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, cw, ch);
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/webp', q));
  };
  const blob = await shrinkUntilSmall(w, h, encode);
  bitmap.close?.();
  return blob;
}

let store;
const photos = () => (store ??= createStore('polamo-photos', 'photos'));

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

const readBytes = (blob) =>
  blob.arrayBuffer
    ? blob.arrayBuffer()
    : new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => reject(r.error);
        r.readAsArrayBuffer(blob);
      });

// Stored as raw bytes rather than a Blob: more reliable across older iOS Safari.
export async function saveImage(blob) {
  const id = newId();
  await set(id, { type: blob.type || 'image/webp', bytes: await readBytes(blob) }, photos());
  return id;
}

export async function loadImage(id) {
  const rec = await get(id, photos());
  return rec ? new Blob([rec.bytes], { type: rec.type }) : null;
}

const urlCache = new Map();
export function useImageUrl(id) {
  const [url, setUrl] = useState(() => (id ? urlCache.get(id) ?? null : null));
  useEffect(() => {
    if (!id) return setUrl(null);
    if (urlCache.has(id)) return setUrl(urlCache.get(id));
    let live = true;
    loadImage(id).then((blob) => {
      if (!blob || !live) return;
      const u = URL.createObjectURL(blob);
      urlCache.set(id, u);
      setUrl(u);
    });
    return () => {
      live = false;
    };
  }, [id]);
  return url;
}
