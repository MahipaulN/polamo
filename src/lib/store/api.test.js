import { describe, it, expect, beforeEach } from 'vitest';
import { openDb } from './db.js';
import { seedState } from './seed.js';
import * as api from './api.js';

// 10:00 IST on 28 Nov 2026
const TEN_AM = new Date('2026-11-28T04:30:00Z');
const at = (d) => () => d;

let db;
let base;
let dbn = 0;
beforeEach(async () => {
  db = await openDb({ name: `api-test-${Date.now()}-${dbn++}`, channel: null });
  await db.reset(seedState(TEN_AM));
  base = db.read().settings.base;
});

const near = (km) => ({ lat: base.lat + km / 111.2 / 1.3, lng: base.lng }); // ≈ km after road factor
const product = (id) => db.read().products.find((p) => p.id === id);
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function body({ id = 1, items, km = 2, payment = 'upi' } = {}) {
  const p = db.read().products[0];
  return {
    clientOrderId: uuid(id),
    items: items ?? [{ productId: p.id, qty: 3, expectedPricePaise: p.price }],
    payment,
    contact: { name: 'Asha', ...near(km), landmark: 'Blue gate, opposite temple', addressLine: '4th cross' },
  };
}

describe('placeOrder', () => {
  it('creates order #1, reserves stock, keeps contact separate and alerts without personal data', async () => {
    const p = db.read().products[0];
    const before = p.stock;
    const r = await api.placeOrder(db, 'u1', body(), { now: at(TEN_AM) });
    expect(r).toMatchObject({ ok: true, number: 1 });
    const s = db.read();
    const order = s.orders.find((o) => o.id === r.orderId);
    expect(order.status).toBe('placed');
    expect(order.total).toBe(p.price * 3);
    expect(JSON.stringify(order)).not.toMatch(/Asha|Blue gate|4th cross/);
    expect(s.contacts[r.orderId].name).toBe('Asha');
    expect(product(p.id).stock).toBe(before - 3);
    expect(s.notifications).toHaveLength(1);
    expect(JSON.stringify(s.notifications)).not.toMatch(/Asha|Blue gate|lat|lng/);
  });

  it('is idempotent on clientOrderId (double tap creates one order)', async () => {
    const p = db.read().products[0];
    const before = p.stock;
    const [a, b] = await Promise.all([api.placeOrder(db, 'u1', body(), { now: at(TEN_AM) }), api.placeOrder(db, 'u1', body(), { now: at(TEN_AM) })]);
    expect(b).toEqual(a);
    expect(db.read().orders).toHaveLength(1);
    expect(product(p.id).stock).toBe(before - 3);
    expect(db.read().notifications).toHaveLength(1);
  });

  it('gives the last unit to the first buyer only', async () => {
    const p = db.read().products[0];
    await db.write((s) => {
      s.products.find((x) => x.id === p.id).stock = 1;
    });
    const items = [{ productId: p.id, qty: 1, expectedPricePaise: p.price }];
    const big = [...items, { productId: db.read().products[1].id, qty: 10, expectedPricePaise: db.read().products[1].price }];
    const a = await api.placeOrder(db, 'u1', body({ id: 1, items: big }), { now: at(TEN_AM) });
    const b = await api.placeOrder(db, 'u2', body({ id: 2, items: big }), { now: at(TEN_AM) });
    expect(a.ok).toBe(true);
    expect(b).toMatchObject({ ok: false, code: 'out_of_stock', detail: { productIds: [p.id] } });
    expect(product(p.id).stock).toBe(0);
  });

  it('rejects a stale price and writes nothing', async () => {
    const p = db.read().products[0];
    const stale = [{ productId: p.id, qty: 3, expectedPricePaise: p.price - 100 }];
    const r = await api.placeOrder(db, 'u1', body({ items: stale }), { now: at(TEN_AM) });
    expect(r).toMatchObject({ ok: false, code: 'prices_changed', detail: { prices: { [p.id]: p.price } } });
    expect(db.read().orders).toHaveLength(0);
  });

  it('enforces hours, distance and minimums', async () => {
    expect(await api.placeOrder(db, 'u1', body(), { now: at(new Date('2026-11-28T12:30:00Z')) })).toMatchObject({ code: 'closed' });
    expect(await api.placeOrder(db, 'u1', body({ id: 2, km: 10.4 }), { now: at(TEN_AM) })).toMatchObject({ code: 'too_far' });
    const cheap = db.read().products.filter((x) => x.stock > 0).reduce((a, b) => (a.price < b.price ? a : b));
    const r = await api.placeOrder(db, 'u1', body({ id: 3, items: [{ productId: cheap.id, qty: 1, expectedPricePaise: cheap.price }] }), { now: at(TEN_AM) });
    expect(r).toMatchObject({ code: 'below_minimum', detail: { shortfallPaise: 10000 - cheap.price } });
  });

  it('limits a buyer to 5 orders an hour', async () => {
    for (let i = 1; i <= 5; i++) expect((await api.placeOrder(db, 'u1', body({ id: i }), { now: at(TEN_AM) })).ok).toBe(true);
    expect(await api.placeOrder(db, 'u1', body({ id: 6 }), { now: at(TEN_AM) })).toMatchObject({ code: 'rate_limited' });
  });

  it('refuses a phone number in the contact', async () => {
    const b = body();
    b.contact.phone = '9999999999';
    expect(await api.placeOrder(db, 'u1', b, { now: at(TEN_AM) })).toMatchObject({ code: 'invalid' });
  });
});

describe('contact visibility', () => {
  it('only the buyer and the owner can read it, and only while the order is active', async () => {
    const { orderId } = await api.placeOrder(db, 'u1', body(), { now: at(TEN_AM) });
    expect(api.getContact(db, orderId, { uid: 'u1' })?.name).toBe('Asha');
    expect(api.getContact(db, orderId, { uid: 'admin', isAdmin: true })?.name).toBe('Asha');
    expect(api.getContact(db, orderId, { uid: 'u2' })).toBeNull();
  });
});

describe('order lifecycle', () => {
  it('delivering erases the contact and marks COD paid', async () => {
    const { orderId } = await api.placeOrder(db, 'u1', body({ payment: 'cod' }), { now: at(TEN_AM) });
    for (let i = 0; i < 4; i++) await api.advanceOrder(db, orderId, { now: at(TEN_AM) });
    const o = db.read().orders.find((x) => x.id === orderId);
    expect(o.status).toBe('delivered');
    expect(o.piiPurged).toBe(true);
    expect(o.payment.status).toBe('paid');
    expect(db.read().contacts[orderId]).toBeUndefined();
    expect(api.getContact(db, orderId, { uid: 'u1' })).toBeNull();
  });

  it('a double tap on the owner’s button moves exactly one step', async () => {
    const { orderId } = await api.placeOrder(db, 'u1', body(), { now: at(TEN_AM) });
    await api.advanceOrder(db, orderId, { now: at(TEN_AM) });
    await api.advanceOrder(db, orderId, { now: at(TEN_AM) });
    const tap = () => api.advanceOrder(db, orderId, { now: at(TEN_AM), from: 'packed' });
    const [first, second] = await Promise.all([tap(), tap()]);
    expect(first).toMatchObject({ ok: true, status: 'out_for_delivery' });
    expect(second).toMatchObject({ ok: false, code: 'stale' });
    expect(db.read().orders[0].status).toBe('out_for_delivery');
    expect(db.read().contacts[orderId]).toBeDefined();
  });

  it('reject restores stock and erases the contact', async () => {
    const p = db.read().products[0];
    const before = p.stock;
    const { orderId } = await api.placeOrder(db, 'u1', body(), { now: at(TEN_AM) });
    await api.rejectOrCancel(db, orderId, 'rejected', { now: at(TEN_AM) });
    expect(product(p.id).stock).toBe(before);
    expect(db.read().contacts[orderId]).toBeUndefined();
  });

  it('buyer can cancel only their own order while placed', async () => {
    const { orderId } = await api.placeOrder(db, 'u1', body(), { now: at(TEN_AM) });
    expect(await api.cancelOrderByBuyer(db, 'u2', orderId, { now: at(TEN_AM) })).toMatchObject({ ok: false, status: 403 });
    await api.advanceOrder(db, orderId, { now: at(TEN_AM) });
    expect(await api.cancelOrderByBuyer(db, 'u1', orderId, { now: at(TEN_AM) })).toMatchObject({ ok: false, status: 409 });
  });
});

describe('saveProduct', () => {
  it('keeps stock sold while the edit form was open', async () => {
    const p = product('papaya');
    const input = { categoryId: p.categoryId, name: p.name, unit: p.unit, price: 6500, stock: p.stock, art: p.art, active: true };
    await db.write((s) => {
      s.products.find((x) => x.id === 'papaya').stock = 0; // a buyer took the last 3
    });
    await api.saveProduct(db, input, 'papaya', { stockChanged: false });
    expect(product('papaya')).toMatchObject({ price: 6500, stock: 0 });
  });

  it('applies stock the owner did change', async () => {
    const p = product('papaya');
    await api.saveProduct(db, { categoryId: p.categoryId, name: p.name, unit: p.unit, price: p.price, stock: 12, art: p.art, active: true }, 'papaya', { stockChanged: true });
    expect(product('papaya').stock).toBe(12);
  });
});

describe('purgeStale (hourly safety net)', () => {
  it('erases contacts older than 24 h and auto-cancels forgotten new orders', async () => {
    const p = db.read().products[0];
    const before = p.stock;
    const a = await api.placeOrder(db, 'u1', body({ id: 1 }), { now: at(TEN_AM) });
    const b = await api.placeOrder(db, 'u1', body({ id: 2 }), { now: at(TEN_AM) });
    await api.advanceOrder(db, b.orderId, { now: at(TEN_AM) });
    const later = new Date(TEN_AM.getTime() + 23 * 3600e3);
    expect(await api.purgeStale(db, later)).toEqual({ purged: 0, autoCancelled: 0 });
    const muchLater = new Date(TEN_AM.getTime() + 25 * 3600e3);
    expect(await api.purgeStale(db, muchLater)).toEqual({ purged: 2, autoCancelled: 1 });
    const s = db.read();
    expect(s.contacts).toEqual({});
    expect(s.orders.find((o) => o.id === a.orderId).status).toBe('cancelled');
    expect(s.orders.find((o) => o.id === b.orderId).status).toBe('accepted');
    expect(product(p.id).stock).toBe(before - 3);
  });
});

describe('summarizeDay', () => {
  it('counts delivered revenue, paid and COD still due', () => {
    const o = (status, method, paid, total) => ({ status, total, payment: { method, status: paid ? 'paid' : 'unpaid' }, items: [] });
    const s = api.summarizeDay([o('delivered', 'upi', true, 24000), o('delivered', 'upi', true, 15000), o('delivered', 'cod', false, 12000), o('cancelled', 'upi', false, 50000)]);
    expect(s).toMatchObject({ orders: 4, delivered: 3, revenuePaise: 51000, paidPaise: 39000, codDuePaise: 12000 });
  });
});
