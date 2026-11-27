import { useSyncExternalStore } from 'react';
import { addressStore } from './address.js';

// Demo sign-in stands in for Google sign-in until Polamo has a backend.
// Only a random id and a display name are kept, on this phone.
const KEY = 'polamo.session.v1';
const ADMIN_KEY = 'polamo.admin';
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

let cached;
const read = () => {
  if (cached !== undefined) return cached;
  try {
    cached = JSON.parse(localStorage.getItem(KEY));
  } catch {
    cached = null;
  }
  return cached;
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      cached = undefined;
      emit();
    }
  });
}

export const session = {
  user: read,
  signIn(name) {
    const user = { uid: crypto.randomUUID(), name: name.trim().slice(0, 40) };
    localStorage.setItem(KEY, JSON.stringify(user));
    cached = user;
    emit();
    return user;
  },
  signOut() {
    // The saved address belongs to whoever was signed in; on a shared phone the
    // next person must not see it.
    addressStore.forget();
    localStorage.removeItem(KEY);
    cached = null;
    emit();
  },
  deleteAccount(db) {
    const user = read();
    if (user) {
      db.write((s) => {
        for (const o of s.orders) if (o.uid === user.uid) o.uid = 'deleted';
        delete s.rate[user.uid];
      });
    }
    addressStore.forget();
    this.signOut();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

export function useUser() {
  return useSyncExternalStore(session.subscribe, session.user);
}

export const adminGate = {
  isUnlocked: () => sessionStorage.getItem(ADMIN_KEY) === '1',
  unlock(pin, settings) {
    if (pin !== settings.adminPin) return false;
    sessionStorage.setItem(ADMIN_KEY, '1');
    return true;
  },
  lock: () => sessionStorage.removeItem(ADMIN_KEY),
};
