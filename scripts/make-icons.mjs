// Draws Polamo's icon (leaf tile, rising sun, egg) to PNG with no dependencies:
// PWA icons in public/ and, if android/ exists, launcher icons and splash screens.
// Usage: node scripts/make-icons.mjs
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
const LEAF = hex('#2F6B3A');
const SUN = hex('#F2B23A');
const SOIL = hex('#3B2A1E');
const HUSK = hex('#FAF4E6');
const STRAW = hex('#F1E6CE');
const CLEAR = [0, 0, 0, 0];

// The mark in a 64-unit square. `bg` is what shows behind the sun and egg.
function mark(x, y, bg) {
  const inEgg = ((x - 32) / 10) ** 2 + ((y - 36) / 13) ** 2;
  if (y > 46 && y < 50 && x > 4 && x < 60) return SOIL;
  if (inEgg <= 1) return inEgg > 0.72 ? SOIL : HUSK;
  if (y < 46 && (x - 32) ** 2 + (y - 46) ** 2 <= 22 ** 2) return SUN;
  return bg;
}

const shapes = {
  square: (u, v) => mark(u * 64, v * 64, LEAF),
  round: (u, v) => ((u - 0.5) ** 2 + (v - 0.5) ** 2 <= 0.25 ? mark(u * 64, v * 64, LEAF) : CLEAR),
  // Adaptive foreground: artwork inside the central 66% safe zone, transparent around.
  foreground: (u, v) => {
    const s = 0.66;
    const x = (u - (1 - s) / 2) / s;
    const y = (v - (1 - s) / 2) / s;
    if (x < 0 || x > 1 || y < 0 || y > 1) return CLEAR;
    const c = mark(x * 64, y * 64, CLEAR);
    return c;
  },
};

function splash(w, h) {
  const size = Math.min(w, h) * 0.28;
  const left = (w - size) / 2;
  const top = (h - size) / 2;
  const r = size * 0.22;
  return (px, py) => {
    const u = (px - left) / size;
    const v = (py - top) / size;
    if (u < 0 || u > 1 || v < 0 || v > 1) return STRAW;
    // rounded tile
    const dx = Math.max(r - u * size, 0, u * size - (size - r));
    const dy = Math.max(r - v * size, 0, v * size - (size - r));
    if (dx * dx + dy * dy > r * r) return STRAW;
    return mark(u * 64, v * 64, LEAF);
  };
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

// paint(px, py) → [r,g,b,a] in pixel space; 3×3 supersampling
function png(w, h, paint, ss = 3) {
  const rows = [];
  for (let py = 0; py < h; py++) {
    const row = Buffer.alloc(1 + w * 4);
    for (let px = 0; px < w; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const c = paint(px + (sx + 0.5) / ss, py + (sy + 0.5) / ss);
          r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3];
        }
      }
      const o = 1 + px * 4;
      if (a) {
        row[o] = r / a; row[o + 1] = g / a; row[o + 2] = b / a;
      }
      row[o + 3] = a / (ss * ss);
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const icon = (size, shape) => png(size, size, (px, py) => shapes[shape](px / size, py / size));

mkdirSync('public', { recursive: true });
for (const s of [192, 512]) writeFileSync(`public/icon-${s}.png`, icon(s, 'square'));

const res = 'android/app/src/main/res';
if (existsSync(res)) {
  const dens = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [d, s] of Object.entries(dens)) {
    writeFileSync(`${res}/mipmap-${d}/ic_launcher.png`, icon(s, 'square'));
    writeFileSync(`${res}/mipmap-${d}/ic_launcher_round.png`, icon(s, 'round'));
    writeFileSync(`${res}/mipmap-${d}/ic_launcher_foreground.png`, icon(Math.round(s * 2.25), 'foreground'));
  }
  const splashes = {
    drawable: [480, 320],
    'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720],
    'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280],
    'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800], 'drawable-port-xhdpi': [720, 1280],
    'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920],
  };
  for (const [dir, [w, h]] of Object.entries(splashes)) writeFileSync(`${res}/${dir}/splash.png`, png(w, h, splash(w, h), 1));
  writeFileSync(
    `${res}/values/ic_launcher_background.xml`,
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#2F6B3A</color>\n</resources>\n',
  );
}
console.log('icons written');
