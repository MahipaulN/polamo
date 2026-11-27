import { describe, it, expect, beforeEach } from 'vitest';
import { createCart } from './cart.js';
import { addressStore, ADDRESS_KEY } from './address.js';
import { filterProducts } from './filter.js';
import en from '../i18n/en.json';
import kn from '../i18n/kn.json';
import hi from '../i18n/hi.json';

const prod = (id, price, stock, extra = {}) => ({ id, price, stock, active: true, name: { en: id }, categoryId: 'eggs', restockedAt: '2026-11-28T01:00:00Z', ...extra });

describe('cart', () => {
  let cart;
  beforeEach(() => {
    cart = createCart(localStorage, 'test.cart');
  });
  it('adds, counts and sums', () => {
    cart.add(prod('a', 9600, 10));
    cart.add(prod('a', 9600, 10));
    cart.add(prod('b', 5800, 10));
    expect(cart.get().lines).toEqual([{ productId: 'a', qty: 2, pricePaise: 9600 }, { productId: 'b', qty: 1, pricePaise: 5800 }]);
    expect(cart.totals()).toEqual({ count: 3, subtotalPaise: 25000 });
  });
  it('caps quantity at stock and at 50', () => {
    const p = prod('a', 100, 2);
    cart.add(p); cart.add(p); cart.add(p);
    expect(cart.get().lines[0].qty).toBe(2);
    cart.setQty(prod('b', 100, 999), 80);
    expect(cart.get().lines[1].qty).toBe(50);
  });
  it('removes a line when quantity reaches zero', () => {
    const p = prod('a', 100, 5);
    cart.add(p);
    cart.setQty(p, 0);
    expect(cart.get().lines).toEqual([]);
  });
  it('takes new prices from the shop', () => {
    cart.add(prod('a', 9600, 10));
    cart.replacePrices({ a: 9000 });
    expect(cart.totals().subtotalPaise).toBe(9000);
  });
  it('survives a reload', () => {
    cart.add(prod('a', 9600, 10));
    expect(createCart(localStorage, 'test.cart').get().lines).toHaveLength(1);
  });
});

describe('addressStore (device only)', () => {
  it('saves under one key and forgets completely', () => {
    const a = { name: 'Asha', lat: 12.9, lng: 77.6, landmark: 'Blue gate', addressLine: '' };
    addressStore.set(a);
    expect(Object.keys(localStorage)).toEqual([ADDRESS_KEY]);
    expect(addressStore.get()).toEqual(a);
    addressStore.forget();
    expect(addressStore.get()).toBeNull();
    expect(localStorage.length).toBe(0);
  });
});

describe('signing out on a shared phone', () => {
  it('forgets the saved address so the next person never sees it', async () => {
    const { session } = await import('./session.js');
    session.signIn('Asha');
    addressStore.set({ name: 'Asha', lat: 12.9, lng: 77.6, landmark: 'Blue gate', addressLine: '' });
    session.signOut();
    expect(addressStore.get()).toBeNull();
  });
});

describe('filterProducts', () => {
  const now = new Date('2026-11-28T10:00:00Z');
  const list = [
    prod('ghee', 42000, 3, { name: { en: 'Cow ghee', kn: 'ಹಸುವಿನ ತುಪ್ಪ' }, categoryId: 'ghee', restockedAt: '2026-11-25T01:00:00Z' }),
    prod('milk', 5800, 0, { name: { en: 'Cow milk', kn: 'ಹಸುವಿನ ಹಾಲು' }, categoryId: 'milk' }),
    prod('egg', 9600, 10, { name: { en: 'Country eggs' } }),
  ];
  const f = (o) => filterProducts(list, { q: '', categoryId: null, inStockOnly: false, freshTodayOnly: false, sort: 'default', ...o }, now).map((p) => p.id);
  it('searches across languages', () => expect(f({ q: 'ತುಪ್ಪ' })).toEqual(['ghee']));
  it('search ignores case', () => expect(f({ q: 'COW' })).toEqual(['ghee', 'milk']));
  it('hides sold out on request', () => expect(f({ inStockOnly: true })).toEqual(['ghee', 'egg']));
  it('keeps only today’s restock on request', () => expect(f({ freshTodayOnly: true })).toEqual(['milk', 'egg']));
  it('sorts by price', () => expect(f({ sort: 'price_asc' })).toEqual(['milk', 'egg', 'ghee']));
  it('filters by category', () => expect(f({ categoryId: 'ghee' })).toEqual(['ghee']));
});

describe('translations', () => {
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
  const keys = (o) => flat(o).map(([k]) => k).sort();
  it('Kannada has exactly the English keys', () => expect(keys(kn)).toEqual(keys(en)));
  it('Hindi has exactly the English keys', () => expect(keys(hi)).toEqual(keys(en)));
  it('no empty strings', () => {
    for (const lang of [en, kn, hi]) for (const [k, v] of flat(lang)) expect(v, k).not.toBe('');
  });
});
