import { describe, it, expect } from 'vitest';
import { openDb } from './db.js';
import { seedState } from './seed.js';
import * as api from './api.js';

const TEN_AM = new Date('2026-11-28T04:30:00Z');
const at = () => TEN_AM;
let n = 0;
const fresh = () => `polamo-test-${Date.now()}-${n++}`;

function order(db, id, qty) {
  const s = db.read();
  const p = s.products.find((x) => x.id === 'papaya');
  return api.placeOrder(db, `u${id}`, {
    clientOrderId: `00000000-0000-4000-8000-${String(id).padStart(12, '0')}`,
    items: [{ productId: p.id, qty, expectedPricePaise: p.price }, { productId: 'ghee-cow-500', qty: 1, expectedPricePaise: 42000 }],
    payment: 'cod',
    contact: { name: 'Asha', lat: s.settings.base.lat + 0.01, lng: s.settings.base.lng, landmark: 'Gate', addressLine: '' },
  }, { now: at });
}

describe('openDb (IndexedDB, shared by every tab)', () => {
  it('two tabs writing at the same moment never lose an order or oversell', async () => {
    const name = fresh();
    const tabA = await openDb({ name, channel: null });
    await tabA.reset(seedState(TEN_AM));
    const tabB = await openDb({ name, channel: null });
    // papaya has 3 in stock; each tab wants 2
    const [a, b] = await Promise.all([order(tabA, 1, 2), order(tabB, 2, 2)]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    const check = await openDb({ name, channel: null });
    expect(check.read().orders).toHaveLength(1);
    expect(check.read().products.find((p) => p.id === 'papaya').stock).toBe(1);
  });

  it('a stale tab cannot undo another tab’s delivered order', async () => {
    const name = fresh();
    const admin = await openDb({ name, channel: null });
    await admin.reset(seedState(TEN_AM));
    const buyer = await openDb({ name, channel: null });
    const { orderId } = await order(buyer, 1, 1);
    await admin.refresh();
    for (let i = 0; i < 4; i++) await api.advanceOrder(admin, orderId, { now: at });
    // buyer tab still holds an old snapshot; its next write must start from the stored state
    await buyer.write((s) => {
      s.rate.u9 = [];
    });
    const check = await openDb({ name, channel: null });
    expect(check.read().orders[0].status).toBe('delivered');
    expect(check.read().contacts).toEqual({});
  });
});
