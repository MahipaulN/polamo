import { describe, it, expect } from 'vitest';
import { toProductInput } from './ProductForm.jsx';
import { ProductInputSchema } from '../../lib/rules/schemas.js';

const form = (o = {}) => ({
  categoryId: 'eggs', nameEn: 'Country eggs', nameKn: '', nameHi: '', description: '', unit: 'piece',
  price: '8', compareAt: '10', stock: '30', source: 'Hoskote', imageId: '', art: 'egg', active: true, ...o,
});

describe('toProductInput', () => {
  it('turns rupees into paise and drops empty optional names', () => {
    const p = toProductInput(form());
    expect(p.price).toBe(800);
    expect(p.compareAtPrice).toBe(1000);
    expect(p.stock).toBe(30);
    expect(p.name).toEqual({ en: 'Country eggs' });
    expect(ProductInputSchema.safeParse(p).success).toBe(true);
  });
  it('requires an English name', () => {
    expect(ProductInputSchema.safeParse(toProductInput(form({ nameEn: '  ' }))).success).toBe(false);
  });
  it('rejects a price that is not a number', () => {
    expect(ProductInputSchema.safeParse(toProductInput(form({ price: 'eight' }))).success).toBe(false);
  });
  it('rejects a fractional stock count', () => {
    expect(ProductInputSchema.safeParse(toProductInput(form({ stock: '2.5' }))).success).toBe(false);
  });
});
