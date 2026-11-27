import { useSyncExternalStore } from 'react';
import { createDb } from './db.js';
import { seedState } from './seed.js';
import { purgeStale } from './api.js';

export const db = createDb({ storage: localStorage });

if (!db.read() || db.read().version !== 1) db.reset(seedState(new Date()));

// Personal-data safety net: every 5 minutes while Polamo is open, and on start.
purgeStale(db, new Date());
setInterval(() => purgeStale(db, new Date()), 5 * 60 * 1000);

const subscribe = (fn) => db.subscribe(fn);
const snapshot = () => db.read();

export function useDbState() {
  return useSyncExternalStore(subscribe, snapshot);
}

export function resetDemo() {
  db.reset(seedState(new Date()));
}
