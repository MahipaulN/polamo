const MAX_QTY = 50;

// Cart lives on this phone only. Each line keeps the price the buyer saw, which the
// order step checks against the current price.
export function createCart(storage, key = 'polamo.cart.v1') {
  const listeners = new Set();
  const load = () => {
    try {
      const v = JSON.parse(storage.getItem(key));
      return v && Array.isArray(v.lines) ? v : { lines: [] };
    } catch {
      return { lines: [] };
    }
  };
  let state = load();

  const commit = (next) => {
    state = next;
    storage.setItem(key, JSON.stringify(state));
    listeners.forEach((fn) => fn());
  };

  const cap = (product, qty) => Math.max(0, Math.min(qty, MAX_QTY, product.stock));

  const api = {
    get: () => state,
    totals() {
      return state.lines.reduce((t, l) => ({ count: t.count + l.qty, subtotalPaise: t.subtotalPaise + l.qty * l.pricePaise }), { count: 0, subtotalPaise: 0 });
    },
    qtyOf: (productId) => state.lines.find((l) => l.productId === productId)?.qty ?? 0,
    add(product) {
      api.setQty(product, api.qtyOf(product.id) + 1);
    },
    setQty(product, qty) {
      const n = cap(product, qty);
      const others = state.lines.filter((l) => l.productId !== product.id);
      const exists = state.lines.some((l) => l.productId === product.id);
      if (n === 0) return commit({ lines: others });
      const line = { productId: product.id, qty: n, pricePaise: product.price };
      commit({ lines: exists ? state.lines.map((l) => (l.productId === product.id ? line : l)) : [...state.lines, line] });
    },
    remove(productId) {
      commit({ lines: state.lines.filter((l) => l.productId !== productId) });
    },
    replacePrices(prices) {
      commit({ lines: state.lines.map((l) => (prices[l.productId] !== undefined ? { ...l, pricePaise: prices[l.productId] } : l)) });
    },
    clear() {
      commit({ lines: [] });
    },
    reload() {
      state = load();
      listeners.forEach((fn) => fn());
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  return api;
}
