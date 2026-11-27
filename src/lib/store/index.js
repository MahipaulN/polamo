import { useSyncExternalStore } from 'react';
import { openDb } from './db.js';
import { seedState } from './seed.js';
import { purgeStale } from './api.js';

// Live binding: set once `ready` resolves. The app renders only after that.
export let db = null;

export const ready = (async () => {
  db = await openDb();
  if (!db.read() || db.read().version !== 1) await db.reset(seedState(new Date()));
  try {
    localStorage.removeItem('polamo.db.v1'); // earlier builds kept data in localStorage
  } catch {
    /* ignore */
  }
  // Personal-data safety net: on start and every 5 minutes while Polamo is open.
  purgeStale(db, new Date());
  if (typeof window !== 'undefined' && !window.__polamoPurge) {
    window.__polamoPurge = setInterval(() => purgeStale(db, new Date()), 5 * 60 * 1000);
  }
  return db;
})();

const subscribe = (fn) => db.subscribe(fn);
const snapshot = () => db.read();

export function useDbState() {
  return useSyncExternalStore(subscribe, snapshot);
}

export async function resetDemo() {
  await db.reset(seedState(new Date()));
}
