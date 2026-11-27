// Polamo's data operations. Every screen goes through these functions; swap the
// db for a real backend client later and the screens stay the same.
import { PlaceOrderSchema, ProductInputSchema, SettingsSchema, QUICK_MESSAGES } from '../rules/schemas.js';
import { deliveryDistanceKm } from '../rules/distance.js';
import { evaluateDelivery } from '../rules/delivery.js';
import { orderingState } from '../rules/hours.js';
import { canTransition, nextStatus, isTerminal } from '../rules/status.js';

const HOUR = 3600e3;
const PII_TTL = 24 * HOUR;
const RATE_LIMIT = 5;

const fail = (status, code, detail) => ({ ok: false, status, code, ...(detail !== undefined && { detail }) });
const clock = (opts) => (opts && opts.now ? opts.now() : new Date());

function restoreStock(s, order) {
  for (const line of order.items) {
    const p = s.products.find((x) => x.id === line.productId);
    if (p) p.stock += line.qty;
  }
}

function setStatus(order, status, t) {
  order.status = status;
  order.statusHistory.push({ status, at: t.toISOString() });
}

function erasePersonal(s, order) {
  delete s.contacts[order.id];
  order.piiPurged = true;
}

export async function placeOrder(db, uid, body, opts) {
  const t = clock(opts);
  const parsed = PlaceOrderSchema.safeParse(body);
  if (!parsed.success) return fail(400, 'invalid', parsed.error.flatten());
  const req = parsed.data;

  return db.transact((s) => {
    const existing = s.orders.find((o) => o.id === req.clientOrderId);
    if (existing) {
      return existing.uid === uid ? { ok: true, orderId: existing.id, number: existing.number } : fail(409, 'invalid');
    }

    const state = orderingState(t, s.settings);
    if (!state.open) return fail(422, 'closed', state);

    const recent = (s.rate[uid] ?? []).filter((iso) => t - new Date(iso) < HOUR);
    if (recent.length >= RATE_LIMIT) return fail(429, 'rate_limited');

    const lines = req.items.map((i) => ({ req: i, product: s.products.find((p) => p.id === i.productId) }));
    const outOfStock = lines.filter(({ req: i, product: p }) => !p || !p.active || p.stock < i.qty).map(({ req: i }) => i.productId);
    if (outOfStock.length) return fail(409, 'out_of_stock', { productIds: outOfStock });

    const changed = lines.filter(({ req: i, product: p }) => p.price !== i.expectedPricePaise);
    if (changed.length) {
      return fail(409, 'prices_changed', { prices: Object.fromEntries(changed.map(({ product: p }) => [p.id, p.price])) });
    }

    const subtotal = lines.reduce((sum, { req: i, product: p }) => sum + p.price * i.qty, 0);
    const distanceKm = deliveryDistanceKm(s.settings.base, req.contact, s.settings.rules.roadFactor);
    const delivery = evaluateDelivery(distanceKm, subtotal, s.settings.rules);
    if (!delivery.ok) return fail(422, delivery.reason, delivery);

    for (const { req: i, product: p } of lines) p.stock -= i.qty;
    s.counter += 1;
    s.rate[uid] = [...recent, t.toISOString()];

    const order = {
      id: req.clientOrderId,
      uid,
      number: s.counter,
      createdAt: t.toISOString(),
      status: 'placed',
      statusHistory: [{ status: 'placed', at: t.toISOString() }],
      items: lines.map(({ req: i, product: p }) => ({
        productId: p.id, name: p.name, unit: p.unit, price: p.price, qty: i.qty, art: p.art, imageId: p.imageId ?? null,
      })),
      subtotal,
      deliveryFee: 0,
      total: subtotal,
      distanceKm,
      distanceBand: delivery.band,
      payment: { method: req.payment, status: 'unpaid' },
      quickMsg: null,
      piiPurged: false,
    };
    s.orders.unshift(order);
    s.contacts[order.id] = { ...req.contact };
    // The owner's alert carries no personal details.
    s.notifications.unshift({
      id: `n-${order.id}`, orderId: order.id, number: order.number, totalPaise: order.total,
      distanceKm, method: req.payment, at: order.createdAt, read: false,
    });
    return { ok: true, orderId: order.id, number: order.number };
  });
}

export function getContact(db, orderId, viewer) {
  const s = db.read();
  const order = s?.orders.find((o) => o.id === orderId);
  if (!order || isTerminal(order.status)) return null;
  if (!(viewer?.isAdmin || viewer?.uid === order.uid)) return null;
  return s.contacts[orderId] ?? null;
}

export async function cancelOrderByBuyer(db, uid, orderId, opts) {
  const t = clock(opts);
  return db.transact((s) => {
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return fail(404, 'not_found');
    if (order.uid !== uid) return fail(403, 'forbidden');
    if (!canTransition(order.status, 'cancelled', 'buyer')) return fail(409, 'too_late');
    restoreStock(s, order);
    setStatus(order, 'cancelled', t);
    erasePersonal(s, order);
    return { ok: true };
  });
}

export async function advanceOrder(db, orderId, opts) {
  const t = clock(opts);
  return db.transact((s) => {
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return fail(404, 'not_found');
    // `from` guards against a double tap or a stale tab skipping a step.
    if (opts?.from && order.status !== opts.from) return fail(409, 'stale', { status: order.status });
    const next = nextStatus(order.status);
    if (!next || !canTransition(order.status, next, 'admin')) return fail(409, 'invalid_transition');
    setStatus(order, next, t);
    if (next === 'delivered') {
      erasePersonal(s, order);
      if (order.payment.method === 'cod') order.payment.status = 'paid';
      order.quickMsg = null;
    }
    return { ok: true, status: next };
  });
}

export async function rejectOrCancel(db, orderId, to, opts) {
  const t = clock(opts);
  return db.transact((s) => {
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return fail(404, 'not_found');
    if (opts?.from && order.status !== opts.from) return fail(409, 'stale', { status: order.status });
    if (!canTransition(order.status, to, 'admin')) return fail(409, 'invalid_transition');
    restoreStock(s, order);
    setStatus(order, to, t);
    erasePersonal(s, order);
    order.quickMsg = null;
    return { ok: true };
  });
}

export async function markPaid(db, orderId, paid = true) {
  return db.transact((s) => {
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return fail(404, 'not_found');
    order.payment.status = paid ? 'paid' : 'unpaid';
    return { ok: true };
  });
}

export async function sendQuickMsg(db, orderId, code, opts) {
  const t = clock(opts);
  if (!QUICK_MESSAGES.includes(code)) return fail(400, 'invalid');
  return db.transact((s) => {
    const order = s.orders.find((o) => o.id === orderId);
    if (!order || isTerminal(order.status)) return fail(409, 'invalid');
    order.quickMsg = { code, at: t.toISOString() };
    return { ok: true };
  });
}

// Safety net: runs every few minutes while any Polamo tab is open.
export async function purgeStale(db, now = new Date()) {
  let purged = 0;
  let autoCancelled = 0;
  const s = db.read();
  if (!s || !s.orders.some((o) => !o.piiPurged && now - new Date(o.createdAt) > PII_TTL)) return { purged, autoCancelled };
  await db.transact((d) => {
    purged = 0;
    autoCancelled = 0;
    for (const order of d.orders) {
      if (order.piiPurged || now - new Date(order.createdAt) <= PII_TTL) continue;
      if (order.status === 'placed') {
        restoreStock(d, order);
        setStatus(order, 'cancelled', now);
        autoCancelled += 1;
      }
      erasePersonal(d, order);
      order.quickMsg = null;
      purged += 1;
    }
  });
  return { purged, autoCancelled };
}

export async function saveProduct(db, input, id, opts) {
  const t = clock(opts);
  const parsed = ProductInputSchema.safeParse(input);
  if (!parsed.success) return fail(400, 'invalid', parsed.error.flatten());
  return db.transact((s) => {
    if (id) {
      const p = s.products.find((x) => x.id === id);
      if (!p) return fail(404, 'not_found');
      // Only touch stock when the owner changed it in the form; otherwise orders
      // placed while the form was open would be undone.
      const { stock, ...rest } = parsed.data;
      Object.assign(p, rest);
      if (opts?.stockChanged !== false) {
        if (stock > p.stock) p.restockedAt = t.toISOString();
        p.stock = stock;
      }
      return { ok: true, id };
    }
    const newId = `${parsed.data.categoryId}-${t.getTime().toString(36)}`;
    s.products.push({ id: newId, ...parsed.data, restockedAt: t.toISOString() });
    return { ok: true, id: newId };
  });
}

export async function adjustStock(db, id, delta, opts) {
  const t = clock(opts);
  return db.transact((s) => {
    const p = s.products.find((x) => x.id === id);
    if (!p) return fail(404, 'not_found');
    p.stock = Math.max(0, p.stock + delta);
    if (delta > 0) p.restockedAt = t.toISOString();
    return { ok: true, stock: p.stock };
  });
}

export async function markRestocked(db, id, opts) {
  const t = clock(opts);
  return db.transact((s) => {
    const p = s.products.find((x) => x.id === id);
    if (!p) return fail(404, 'not_found');
    p.restockedAt = t.toISOString();
    return { ok: true };
  });
}

export async function saveSettings(db, input) {
  const parsed = SettingsSchema.safeParse(input);
  if (!parsed.success) return fail(400, 'invalid', parsed.error.flatten());
  return db.transact((s) => {
    s.settings = parsed.data;
    return { ok: true };
  });
}

export async function setOrderingOpen(db, open) {
  return db.write((s) => {
    s.settings.orderingOpen = open;
  });
}

export async function markNotificationsRead(db) {
  return db.write((s) => {
    s.notifications.forEach((n) => (n.read = true));
  });
}

export function summarizeDay(orders) {
  const delivered = orders.filter((o) => o.status === 'delivered');
  const qty = new Map();
  for (const o of delivered) {
    for (const l of o.items) {
      const cur = qty.get(l.productId) ?? { productId: l.productId, name: l.name, qty: 0 };
      cur.qty += l.qty;
      qty.set(l.productId, cur);
    }
  }
  return {
    orders: orders.length,
    delivered: delivered.length,
    revenuePaise: delivered.reduce((a, o) => a + o.total, 0),
    paidPaise: delivered.filter((o) => o.payment.status === 'paid').reduce((a, o) => a + o.total, 0),
    codDuePaise: delivered.filter((o) => o.payment.method === 'cod' && o.payment.status !== 'paid').reduce((a, o) => a + o.total, 0),
    topItems: [...qty.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
  };
}
