export const DEFAULT_RULES = Object.freeze({
  nearKm: 3,
  nearMinPaise: 10000,
  maxKm: 10,
  farMinPaise: 40000,
  roadFactor: 1.3,
});

// Delivery is always free; below the minimum for the distance band, checkout is blocked.
export function evaluateDelivery(distanceKm, subtotalPaise, rules) {
  if (distanceKm > rules.maxKm) return { ok: false, reason: 'too_far' };
  const near = distanceKm <= rules.nearKm;
  const band = near ? '0-3' : '3-10';
  const minimumPaise = near ? rules.nearMinPaise : rules.farMinPaise;
  if (subtotalPaise < minimumPaise) {
    return { ok: false, reason: 'below_minimum', band, minimumPaise, shortfallPaise: minimumPaise - subtotalPaise };
  }
  return { ok: true, band, minimumPaise };
}
