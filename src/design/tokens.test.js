import { describe, it, expect } from 'vitest';
import { contrastRatio, tokens, USED_PAIRS } from './tokens.js';

describe('contrastRatio', () => {
  it('is 21 for black on white', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });
  it('is 1 for identical colours', () => {
    expect(contrastRatio('#3B2A1E', '#3B2A1E')).toBeCloseTo(1, 5);
  });
});

describe('design tokens meet WCAG AA (4.5:1) for every text pair we use', () => {
  for (const [mode, fg, bg] of USED_PAIRS) {
    it(`${mode}: ${fg} on ${bg}`, () => {
      const palette = tokens[mode];
      expect(contrastRatio(palette[fg], palette[bg])).toBeGreaterThanOrEqual(4.5);
    });
  }
});
