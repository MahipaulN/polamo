import { istDayKey } from './hours.js';

const DAY_MS = 86400000;

export function freshness(restockedAt, now) {
  const a = Date.parse(istDayKey(restockedAt));
  const b = Date.parse(istDayKey(now));
  const days = Math.max(0, Math.round((b - a) / DAY_MS));
  return days === 0 ? { kind: 'fresh_today' } : { kind: 'restocked', days };
}
