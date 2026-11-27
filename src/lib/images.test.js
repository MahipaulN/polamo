import { describe, it, expect } from 'vitest';
import { fitWithin, shrinkUntilSmall, saveImage, loadImage } from './images.js';

describe('fitWithin', () => {
  it('scales the long edge down to the max', () => expect(fitWithin(3000, 2000, 1200)).toEqual({ w: 1200, h: 800 }));
  it('never upscales', () => expect(fitWithin(800, 600, 1200)).toEqual({ w: 800, h: 600 }));
});

describe('shrinkUntilSmall', () => {
  it('lowers quality, then size, until the photo is at most 150 KB', async () => {
    const tries = [];
    // fake encoder: bytes grow with quality and pixel count
    const encode = async (w, h, q) => {
      tries.push([w, q]);
      return new Blob([new Uint8Array(Math.round(w * h * q * 0.6))], { type: 'image/webp' });
    };
    const blob = await shrinkUntilSmall(1200, 800, encode, 153600);
    expect(blob.size).toBeLessThanOrEqual(153600);
    expect(tries[0]).toEqual([1200, 0.8]);
    expect(tries.some(([w]) => w < 1200)).toBe(true);
  });
  it('stops at the first attempt that fits', async () => {
    let calls = 0;
    const encode = async () => {
      calls += 1;
      return new Blob([new Uint8Array(1000)], { type: 'image/webp' });
    };
    await shrinkUntilSmall(1200, 800, encode, 153600);
    expect(calls).toBe(1);
  });
});

describe('image storage (IndexedDB)', () => {
  it('stores a photo under a new id and reads it back', async () => {
    const blob = new Blob(['webp-bytes'], { type: 'image/webp' });
    const id = await saveImage(blob);
    expect(id).toMatch(/^[a-f0-9]{32}$/);
    const back = await loadImage(id);
    expect(back.size).toBe(blob.size);
  });
});
