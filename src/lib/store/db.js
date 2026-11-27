// Polamo's store. All data lives behind this one object, so a real backend can
// replace it later without touching the screens.
//
// Backed by IndexedDB because its read-write transactions are serialised across
// every tab of the origin: two tabs can never interleave a read-modify-write.
//
// - read()        stable in-memory snapshot (safe for useSyncExternalStore)
// - transact(fn)  async; runs fn on the *stored* state inside one IDB transaction;
//                 saved unless fn returns { ok: false }
// - other tabs are told to refresh through a BroadcastChannel

const STORE = 'kv';
const KEY = 'state';

function openIdb(name) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const decode = (raw) => (raw ? JSON.parse(raw) : null);

export async function openDb({ name = 'polamo-db', channel = 'polamo-db' } = {}) {
  const idb = await openIdb(name);
  const listeners = new Set();
  const bc = channel && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(channel) : null;
  let cache = null;

  const emit = () => listeners.forEach((fn) => fn());

  const readStored = () =>
    new Promise((resolve, reject) => {
      const req = idb.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve(decode(req.result));
      req.onerror = () => reject(req.error);
    });

  const db = {
    read: () => cache,

    async refresh() {
      cache = await readStored();
      emit();
    },

    transact(fn) {
      return new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE, 'readwrite');
        const store = tx.objectStore(STORE);
        let result;
        let saved = null;
        const req = store.get(KEY);
        req.onsuccess = () => {
          const draft = decode(req.result);
          if (!draft) {
            result = { ok: false, status: 503, code: 'not_ready' };
            return;
          }
          try {
            result = fn(draft);
          } catch (e) {
            tx.abort();
            reject(e);
            return;
          }
          if (result && result.ok === false) return;
          store.put(JSON.stringify(draft), KEY);
          saved = draft;
        };
        tx.oncomplete = () => {
          if (saved) {
            cache = saved;
            emit();
            bc?.postMessage('changed');
          }
          resolve(result);
        };
        tx.onerror = () => reject(tx.error);
      });
    },

    async write(fn) {
      await db.transact((s) => {
        fn(s);
      });
    },

    reset(state) {
      return new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(JSON.stringify(state), KEY);
        tx.oncomplete = () => {
          cache = structuredClone(state);
          emit();
          bc?.postMessage('changed');
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      });
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };

  if (bc) bc.onmessage = () => db.refresh();
  cache = await readStored();
  return db;
}
