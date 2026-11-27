// A tiny persistent store. All of Polamo's data lives behind this one object, so a
// real backend can replace it later without touching the screens.
//
// - read() returns a stable snapshot (safe for useSyncExternalStore)
// - transact(fn) runs fn on a draft; it is saved unless fn returns { ok: false }
// - other tabs are kept in sync through the `storage` event + BroadcastChannel

export function createDb({ storage, key = 'polamo.db.v1', channel = 'polamo-db' } = {}) {
  let cache;
  const listeners = new Set();
  const bc = channel && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channel) : null;

  const load = () => {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const emit = () => listeners.forEach((fn) => fn());

  const invalidate = () => {
    cache = undefined;
    emit();
  };

  if (bc) bc.onmessage = invalidate;
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === key) invalidate();
    });
  }

  const persist = (state) => {
    storage.setItem(key, JSON.stringify(state));
    cache = state;
    emit();
    bc?.postMessage('changed');
  };

  return {
    read() {
      if (cache === undefined) cache = load();
      return cache;
    },
    transact(fn) {
      const draft = structuredClone(load() ?? this.read());
      const result = fn(draft);
      if (!(result && result.ok === false)) persist(draft);
      return result;
    },
    write(fn) {
      return this.transact((s) => {
        fn(s);
      });
    },
    reset(state) {
      persist(structuredClone(state));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
