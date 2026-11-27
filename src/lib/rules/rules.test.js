import { describe, it, expect } from 'vitest';
import { formatINR, paiseToRupeesString, rupeesToPaise } from './money.js';
import { haversineKm, deliveryDistanceKm } from './distance.js';
import { evaluateDelivery, DEFAULT_RULES } from './delivery.js';
import { orderingState, DEFAULT_HOURS, istDayKey } from './hours.js';
import { canTransition, nextStatus, TERMINAL_STATUSES } from './status.js';
import { buildUpiUri } from './upi.js';
import { freshness } from './freshness.js';
import { PlaceOrderSchema } from './schemas.js';

describe('money', () => {
  it('formats whole rupees without decimals', () => expect(formatINR(24000)).toBe('₹240'));
  it('formats paise when present', () => expect(formatINR(24050)).toBe('₹240.50'));
  it('groups thousands Indian style', () => expect(formatINR(12345600)).toBe('₹1,23,456'));
  it('renders UPI amount with 2 decimals', () => expect(paiseToRupeesString(24000)).toBe('240.00'));
  it('parses rupee input to integer paise', () => {
    expect(rupeesToPaise('8')).toBe(800);
    expect(rupeesToPaise('8.5')).toBe(850);
    expect(rupeesToPaise('abc')).toBeNull();
  });
});

describe('distance', () => {
  const mgRoad = { lat: 12.9756, lng: 77.605 };
  const indiranagar = { lat: 12.9784, lng: 77.6408 };
  it('computes great-circle km', () => {
    expect(haversineKm(mgRoad, indiranagar)).toBeCloseTo(3.89, 1);
  });
  it('applies the road factor and rounds to 0.1 km', () => {
    expect(deliveryDistanceKm(mgRoad, indiranagar, 1.3)).toBe(5.1);
  });
});

describe('evaluateDelivery (≤3 km min ₹100, 3–10 km min ₹400, >10 km no)', () => {
  const D = DEFAULT_RULES;
  it('blocks ₹99.99 at 2.9 km with a 1 paisa shortfall', () => {
    expect(evaluateDelivery(2.9, 9999, D)).toEqual({ ok: false, reason: 'below_minimum', band: '0-3', minimumPaise: 10000, shortfallPaise: 1 });
  });
  it('allows ₹100 at exactly 3.0 km', () => {
    expect(evaluateDelivery(3.0, 10000, D)).toEqual({ ok: true, band: '0-3', minimumPaise: 10000 });
  });
  it('needs ₹400 just past 3 km', () => {
    expect(evaluateDelivery(3.1, 39999, D)).toMatchObject({ ok: false, reason: 'below_minimum', band: '3-10', minimumPaise: 40000 });
  });
  it('allows ₹400 at exactly 10 km', () => {
    expect(evaluateDelivery(10.0, 40000, D)).toEqual({ ok: true, band: '3-10', minimumPaise: 40000 });
  });
  it('refuses beyond 10 km whatever the bill', () => {
    expect(evaluateDelivery(10.1, 999999, D)).toEqual({ ok: false, reason: 'too_far' });
  });
});

describe('orderingState uses IST regardless of the device time zone', () => {
  it('is open at 17:59:59 IST', () => {
    expect(orderingState(new Date('2026-11-28T12:29:59Z'), DEFAULT_HOURS)).toEqual({ open: true });
  });
  it('is closed at exactly 18:00 IST and reopens at 07:00', () => {
    expect(orderingState(new Date('2026-11-28T12:30:00Z'), DEFAULT_HOURS)).toEqual({ open: false, reason: 'after_cutoff', reopens: '07:00' });
  });
  it('is closed before opening', () => {
    expect(orderingState(new Date('2026-11-28T01:29:59Z'), DEFAULT_HOURS)).toEqual({ open: false, reason: 'before_open', reopens: '07:00' });
  });
  it('is closed when the owner pauses ordering', () => {
    expect(orderingState(new Date('2026-11-28T06:00:00Z'), { ...DEFAULT_HOURS, orderingOpen: false })).toEqual({ open: false, reason: 'paused', reopens: '07:00' });
  });
  it('keys the IST calendar day (00:15 IST belongs to the new day)', () => {
    expect(istDayKey(new Date('2026-11-27T18:45:00Z'))).toBe('2026-11-28');
  });
});

describe('order status transitions', () => {
  it('admin moves forward one step at a time', () => {
    expect(canTransition('placed', 'accepted', 'admin')).toBe(true);
    expect(canTransition('placed', 'packed', 'admin')).toBe(false);
    expect(canTransition('packed', 'out_for_delivery', 'admin')).toBe(true);
    expect(canTransition('out_for_delivery', 'delivered', 'admin')).toBe(true);
  });
  it('admin can reject a new order and cancel before delivery only', () => {
    expect(canTransition('placed', 'rejected', 'admin')).toBe(true);
    expect(canTransition('accepted', 'cancelled', 'admin')).toBe(true);
    expect(canTransition('delivered', 'cancelled', 'admin')).toBe(false);
  });
  it('buyer can cancel only while placed', () => {
    expect(canTransition('placed', 'cancelled', 'buyer')).toBe(true);
    expect(canTransition('accepted', 'cancelled', 'buyer')).toBe(false);
    expect(canTransition('placed', 'accepted', 'buyer')).toBe(false);
  });
  it('knows the next forward step and terminal states', () => {
    expect(nextStatus('accepted')).toBe('packed');
    expect(nextStatus('delivered')).toBeNull();
    expect(TERMINAL_STATUSES).toEqual(['delivered', 'rejected', 'cancelled']);
  });
});

describe('buildUpiUri', () => {
  it('carries only payee, amount and order number', () => {
    expect(buildUpiUri({ upiId: 'polamo@ybl', payeeName: 'Polamo Farm', amountPaise: 24000, orderNumber: 142 }))
      .toBe('upi://pay?pa=polamo%40ybl&pn=Polamo%20Farm&am=240.00&cu=INR&tn=Polamo%20%23142');
  });
});

describe('freshness (IST calendar days)', () => {
  it('is fresh today when restocked earlier the same IST day', () => {
    expect(freshness(new Date('2026-11-28T00:30:00Z'), new Date('2026-11-28T15:00:00Z'))).toEqual({ kind: 'fresh_today' });
  });
  it('counts days since restock', () => {
    expect(freshness(new Date('2026-11-26T05:00:00Z'), new Date('2026-11-28T05:00:00Z'))).toEqual({ kind: 'restocked', days: 2 });
  });
  it('treats 00:15 IST as the new day', () => {
    expect(freshness(new Date('2026-11-27T18:45:00Z'), new Date('2026-11-28T10:00:00Z'))).toEqual({ kind: 'fresh_today' });
  });
});

describe('PlaceOrderSchema', () => {
  const good = {
    clientOrderId: '0b9f4f8e-5c3e-4a5e-9d1a-2f0c7e6b1a11',
    items: [{ productId: 'eggs-desi', qty: 2, expectedPricePaise: 9600 }],
    payment: 'upi',
    contact: { name: 'Asha', lat: 12.97, lng: 77.6, landmark: 'Blue gate, opposite temple', addressLine: '' },
  };
  it('accepts a valid order', () => expect(PlaceOrderSchema.safeParse(good).success).toBe(true));
  it('rejects a phone number field', () => {
    expect(PlaceOrderSchema.safeParse({ ...good, contact: { ...good.contact, phone: '9999999999' } }).success).toBe(false);
  });
  it('rejects qty 0 and qty 51', () => {
    expect(PlaceOrderSchema.safeParse({ ...good, items: [{ ...good.items[0], qty: 0 }] }).success).toBe(false);
    expect(PlaceOrderSchema.safeParse({ ...good, items: [{ ...good.items[0], qty: 51 }] }).success).toBe(false);
  });
  it('rejects duplicate products and empty landmark', () => {
    expect(PlaceOrderSchema.safeParse({ ...good, items: [good.items[0], good.items[0]] }).success).toBe(false);
    expect(PlaceOrderSchema.safeParse({ ...good, contact: { ...good.contact, landmark: '  ' } }).success).toBe(false);
  });
});
