// Single source of truth for Polamo's colours. tailwind.config.js and the
// CSS variables in index.css are generated from / kept in sync with this.

export const tokens = {
  light: {
    soil: '#3B2A1E', // primary text
    'soil-soft': '#5E4636', // secondary text
    straw: '#F1E6CE', // page background (parchment)
    husk: '#FAF4E6', // raised surfaces
    furrow: '#E4D5B4', // borders / dividers on straw
    leaf: '#2F6B3A', // primary action
    'leaf-deep': '#24532D', // action pressed / text on light leaf
    'leaf-wash': '#DFEBD6', // light leaf tint
    sunrise: '#F2B23A', // highlight, freshness stamp
    'sunrise-wash': '#FBE7B9',
    sky: '#2C6A8F', // links, info
    'sky-wash': '#D9E8F1',
    clay: '#A3472A', // errors / sold out
    'clay-wash': '#F6DCD2',
    white: '#FFFFFF',
  },
  dark: {
    soil: '#F3EAD7',
    'soil-soft': '#D3C3A6',
    straw: '#1E1712',
    husk: '#2A2019',
    furrow: '#46372B',
    leaf: '#7FC48A',
    'leaf-deep': '#A6DBAE',
    'leaf-wash': '#23382A',
    sunrise: '#F5C25E',
    'sunrise-wash': '#3D2F14',
    sky: '#8EC3E4',
    'sky-wash': '#1B2D3A',
    clay: '#F0A58C',
    'clay-wash': '#3D211A',
    white: '#1E1712',
  },
};

// [mode, foreground, background] pairs actually used for text in the UI.
export const USED_PAIRS = [
  ['light', 'soil', 'straw'],
  ['light', 'soil', 'husk'],
  ['light', 'soil-soft', 'straw'],
  ['light', 'soil-soft', 'husk'],
  ['light', 'white', 'leaf'],
  ['light', 'leaf-deep', 'leaf-wash'],
  ['light', 'leaf', 'husk'],
  ['light', 'soil', 'sunrise'],
  ['light', 'soil', 'sunrise-wash'],
  ['light', 'sky', 'straw'],
  ['light', 'sky', 'husk'],
  ['light', 'clay', 'husk'],
  ['light', 'clay', 'clay-wash'],
  ['dark', 'soil', 'straw'],
  ['dark', 'soil', 'husk'],
  ['dark', 'soil-soft', 'husk'],
  ['dark', 'white', 'leaf'],
  ['dark', 'leaf-deep', 'leaf-wash'],
  ['dark', 'leaf', 'husk'],
  ['dark', 'straw', 'sunrise'],
  ['dark', 'soil', 'sunrise-wash'],
  ['dark', 'sky', 'husk'],
  ['dark', 'clay', 'husk'],
  ['dark', 'clay', 'clay-wash'],
];

function channel(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
