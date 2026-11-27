import { useSyncExternalStore } from 'react';
import { addressStore } from './address.js';
import { checkClaims, decodeCredential, gis } from './google.js';
import { isNative, nativeGoogleLogout } from './native.js';

// Sign-in: Google (when a client ID is configured) or the demo fallback.
// Only an id, a first name and the provider are kept, on this phone. Never the
// email address or Google's token.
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

function save(user) {
  localStorage.setItem(KEY, JSON.stringify(user));
  cached = user;
  emit();
  return user;
}

export const session = {
  user: read,
  signIn(name) {
    return save({ uid: crypto.randomUUID(), name: name.trim().slice(0, 40), provider: 'demo' });
  },
  signInWithGoogle(credential, { clientId, now = new Date() }) {
    const claims = decodeCredential(credential);
    const check = checkClaims(claims, clientId, now);
    if (!check.ok) return check;
    const name = (claims.given_name || claims.name || 'Google user').trim().slice(0, 40);
    return { ok: true, user: save({ uid: `google:${claims.sub}`, name, provider: 'google' }) };
  },
  signOut() {
    // The saved address belongs to whoever was signed in; on a shared phone the
    // next person must not see it, nor be signed in silently by Google.
    addressStore.forget();
    gis()?.disableAutoSelect?.();
    if (read()?.provider === 'google' && isNative()) nativeGoogleLogout().catch(() => {});
    localStorage.removeItem(KEY);
    cached = null;
    emit();
  },
  async deleteAccount(db) {
    const user = read();
    if (user) {
      await db.write((s) => {
        for (const o of s.orders) if (o.uid === user.uid) o.uid = 'deleted';
        delete s.rate[user.uid];
      });
      if (user.provider === 'google') {
        // Remove Polamo from the person's Google account permissions too.
        await new Promise((resolve) => {
          const revoke = gis()?.revoke;
          if (!revoke) return resolve();
          revoke(user.uid.slice('google:'.length), () => resolve());
        });
      }
    }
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
