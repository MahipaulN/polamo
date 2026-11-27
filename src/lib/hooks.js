import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createCart } from './cart.js';

export const cart = createCart(localStorage);
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'polamo.cart.v1') cart.reload();
  });
}

export function useCart() {
  const state = useSyncExternalStore(cart.subscribe, cart.get);
  const totals = useMemo(() => cart.totals(), [state]);
  return { lines: state.lines, ...totals, cart };
}

const media = (q) => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q) : null);

export function prefersLessMotion() {
  const reduce = media('(prefers-reduced-motion: reduce)')?.matches ?? false;
  const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData === true;
  return reduce || saveData;
}

export function useReducedMotion() {
  const [less, setLess] = useState(prefersLessMotion);
  useEffect(() => {
    const m = media('(prefers-reduced-motion: reduce)');
    if (!m) return undefined;
    const on = () => setLess(prefersLessMotion());
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return less;
}

export function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return online;
}

// Re-renders every `ms` so time-based things (cut-off, freshness) stay current.
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

const THEME_KEY = 'polamo.theme';
export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'system';
    } catch {
      return 'system';
    }
  });
  const setTheme = (t) => {
    setThemeState(t);
    try {
      if (t === 'system') {
        localStorage.removeItem(THEME_KEY);
        delete document.documentElement.dataset.theme;
      } else {
        localStorage.setItem(THEME_KEY, t);
        document.documentElement.dataset.theme = t;
      }
    } catch {
      /* ignore */
    }
  };
  return [theme, setTheme];
}

// Captures the browser's install prompt so we can offer it at a calm moment.
let deferredPrompt = null;
const installListeners = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installListeners.forEach((fn) => fn());
  });
}
export function useInstallPrompt() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    installListeners.add(fn);
    return () => installListeners.delete(fn);
  }, []);
  return deferredPrompt
    ? async () => {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        installListeners.forEach((fn) => fn());
      }
    : null;
}
