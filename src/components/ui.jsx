import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import Icon from './Icon.jsx';
import Art, { TILE } from './Art.jsx';
import { useImageUrl } from '../lib/images.js';
import { freshness } from '../lib/rules/freshness.js';
import { formatINR } from '../lib/rules/money.js';
import { useReducedMotion } from '../lib/hooks.js';

export const pick = (name, lang) => (name && (name[lang] || name.en)) || '';

export function useLocalName() {
  const { i18n } = useTranslation();
  return useCallback((name) => pick(name, i18n.language), [i18n.language]);
}

export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
        <rect width="40" height="40" rx="11" className="fill-leaf" />
        <path d="M6 28a14 14 0 0 1 28 0" className="fill-sunrise" />
        <ellipse cx="20" cy="23.5" rx="6.5" ry="8.2" fill="#FAF4E6" stroke="#3B2A1E" strokeWidth="2" />
        <path d="M4 29.5h32" stroke="#3B2A1E" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[1.6rem] leading-none tracking-tight">Polamo</span>
    </span>
  );
}

export function Price({ paise, className = '' }) {
  return <span className={`tabular ${className}`}>{formatINR(paise)}</span>;
}

export function FreshStamp({ restockedAt, now }) {
  const { t } = useTranslation();
  const f = freshness(new Date(restockedAt), now);
  if (f.kind === 'fresh_today') {
    return (
      <span className="stamp bg-sunrise text-onsun" style={{ boxShadow: 'inset 0 0 0 2px rgb(var(--sunrise)), inset 0 0 0 3px rgb(var(--on-sun))' }}>
        <Icon name="sun" className="h-3.5 w-3.5" strokeWidth={2.4} />
        {t('common.freshToday')}
      </span>
    );
  }
  return (
    <span className="stamp text-leaf-deep">{f.days === 1 ? t('common.restockedYesterday') : t('common.restockedDays', { days: f.days })}</span>
  );
}

export function ProductImage({ product, className = '', size = 'card' }) {
  const url = useImageUrl(product.imageId);
  const tile = TILE[product.categoryId] ?? 'bg-leaf-wash';
  return (
    <div className={`relative overflow-hidden ${tile} ${className}`}>
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
      ) : (
        <Art name={product.art} className={size === 'card' ? 'absolute inset-[12%] h-[76%] w-[76%]' : 'absolute inset-[14%] h-[72%] w-[72%]'} />
      )}
    </div>
  );
}

export function Stepper({ value, max, onChange, label, size = 'md' }) {
  const { t } = useTranslation();
  const h = size === 'lg' ? 'h-12' : 'h-10';
  const w = size === 'lg' ? 'w-12' : 'w-10';
  return (
    <div className={`inline-flex items-center rounded-2xl bg-leaf text-onleaf shadow-press ${h}`} role="group" aria-label={t('common.qty', { name: label })}>
      <button type="button" className={`${w} ${h} grid place-items-center rounded-l-2xl`} onClick={() => onChange(value - 1)} aria-label={t('common.decrease', { name: label })}>
        <Icon name="minus" className="h-5 w-5" strokeWidth={2.6} />
      </button>
      <span className="tabular min-w-[2ch] text-center text-base font-bold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${w} ${h} grid place-items-center rounded-r-2xl disabled:opacity-40`}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={t('common.increase', { name: label })}
      >
        <Icon name="plus" className="h-5 w-5" strokeWidth={2.6} />
      </button>
    </div>
  );
}

// Bottom sheet on phones, centred dialog on wide screens.
export function Sheet({ open, onClose, title, children, wide = false }) {
  const { t } = useTranslation();
  const less = useReducedMotion();
  const titleId = useId();
  const panel = useRef(null);
  const lastFocus = useRef(null);
  // Callers pass a fresh onClose each render; keep it in a ref so a re-render of
  // the page behind never re-runs the open/close focus logic.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    lastFocus.current = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      const p = panel.current;
      if (!p) return;
      const target =
        p.querySelector('[data-autofocus]') ??
        p.querySelector('input:not([type=hidden]), select, textarea') ??
        p.querySelector('[data-sheet-body] button') ??
        p.querySelector('button');
      target?.focus();
    });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      lastFocus.current?.focus?.();
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="presentation">
          <motion.div
            className="absolute inset-0 bg-soil/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: less ? 0 : 0.2 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[2rem] border border-furrow bg-husk pb-safe sm:rounded-[2rem] ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
            initial={less ? { opacity: 0 } : { y: '100%' }}
            animate={less ? { opacity: 1 } : { y: 0 }}
            exit={less ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-husk/95 px-5 pb-2 pt-4 backdrop-blur">
              <div className="absolute left-1/2 top-2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-furrow sm:hidden" aria-hidden="true" />
              <h2 id={titleId} className="mt-2 text-xl">
                {title}
              </h2>
              <button type="button" onClick={onClose} className="btn-ghost -mr-2 mt-2 h-11 w-11 min-h-0 rounded-full p-0" aria-label={t('common.close')}>
                <Icon name="close" />
              </button>
            </div>
            <div className="px-5 pb-4" data-sheet-body>
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Confirm({ open, onClose, title, body, confirmLabel, onConfirm, danger = false }) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {body && <p className="text-soil-soft">{body}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button type="button" className="btn-quiet" onClick={onClose} data-autofocus>
          {t('common.cancel')}
        </button>
        <button
          type="button"
          className={danger ? 'btn-danger' : 'btn-primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const less = useReducedMotion();
  const push = useCallback((message, opts = {}) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((ts) => [...ts.slice(-2), { id, message, tone: opts.tone ?? 'neutral', action: opts.action }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), opts.duration ?? 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-8" aria-live="polite" role="status">
        <AnimatePresence>
          {toasts.map((x) => (
            <motion.div
              key={x.id}
              initial={less ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold shadow-lift ${
                x.tone === 'good' ? 'bg-leaf text-onleaf' : x.tone === 'bad' ? 'bg-clay-wash text-clay border border-clay/30' : 'bg-soil text-straw'
              }`}
            >
              <span className="flex-1">{x.message}</span>
              {x.action && (
                <button type="button" className="rounded-xl px-2 py-1 underline underline-offset-4" onClick={x.action.onClick}>
                  {x.action.label}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function Field({ label, hint, error, children, id }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-sm font-medium text-clay">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-soil-soft">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function EmptyState({ art = 'egg', title, children }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-16 text-center">
      <Art name={art} className="h-28 w-28 -rotate-6" />
      <p className="mt-4 font-display text-xl">{title}</p>
      <div className="mt-5">{children}</div>
    </div>
  );
}
