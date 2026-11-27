import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { Logo, useToast } from '../../components/ui.jsx';
import { LangSwitch } from '../../components/Layout.jsx';
import { db, useDbState } from '../../lib/store/index.js';
import { markNotificationsRead } from '../../lib/store/api.js';
import { adminGate } from '../../lib/session.js';
import { formatINR } from '../../lib/rules/money.js';
import TodayPage from './TodayPage.jsx';
import OrdersPage from './OrdersPage.jsx';
import ProductsPage from './ProductsPage.jsx';
import ProductForm from './ProductForm.jsx';
import SettingsPage from './SettingsPage.jsx';
import EarningsPage from './EarningsPage.jsx';

function PinGate({ onUnlock }) {
  const { t } = useTranslation();
  const state = useDbState();
  const [pin, setPin] = useState('');
  const [wrong, setWrong] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (adminGate.unlock(pin, state.settings)) onUnlock();
    else setWrong(true);
  };
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} className="surface grid w-full max-w-sm gap-5 p-6">
        <Link to="/" className="justify-self-start rounded-xl" aria-label="Polamo">
          <Logo />
        </Link>
        <div>
          <h1 className="text-2xl">{t('admin.pinTitle')}</h1>
          <p className="mt-1 text-soil-soft">{t('admin.pinBody')}</p>
        </div>
        <div>
          <label htmlFor="admin-pin" className="label">
            {t('admin.pin')}
          </label>
          <input
            id="admin-pin"
            className="field tabular text-center text-2xl tracking-[0.5em]"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ''));
              setWrong(false);
            }}
            aria-invalid={wrong}
            aria-describedby="pin-help"
            autoFocus
          />
          <p id="pin-help" className={`mt-2 text-sm ${wrong ? 'font-medium text-clay' : 'text-soil-soft'}`}>
            {wrong ? t('admin.wrongPin') : t('admin.demoPin')}
          </p>
        </div>
        <button type="submit" className="btn-primary" disabled={pin.length < 4}>
          <Icon name="lock" className="h-5 w-5" />
          {t('admin.unlock')}
        </button>
      </form>
    </div>
  );
}

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.18);
    });
  } catch {
    /* sound is a nicety */
  }
}

// Alerts the owner about new orders. Alerts carry no personal details.
function useNewOrderAlerts() {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const state = useDbState();
  const seen = useRef(new Set(state.notifications.map((n) => n.id)));
  useEffect(() => {
    const fresh = state.notifications.filter((n) => !seen.current.has(n.id));
    if (!fresh.length) return;
    fresh.forEach((n) => seen.current.add(n.id));
    const n = fresh[0];
    beep();
    navigator.vibrate?.([120, 60, 120]);
    toast(t('admin.orders.newAlert', { number: n.number, amount: formatINR(n.totalPaise) }), {
      tone: 'good',
      duration: 8000,
      action: { label: t('admin.orders.open'), onClick: () => navigate(`/admin/orders?focus=${n.orderId}`) },
    });
  }, [state.notifications, toast, t, navigate]);
}

const NAV = [
  { to: '/admin', end: true, icon: 'sun', key: 'admin.nav.today' },
  { to: '/admin/orders', icon: 'orders', key: 'admin.nav.orders', badge: true },
  { to: '/admin/products', icon: 'box', key: 'admin.nav.products' },
  { to: '/admin/earnings', icon: 'chart', key: 'admin.nav.earnings' },
  { to: '/admin/settings', icon: 'settings', key: 'admin.nav.settings' },
];

function AdminShell({ onLock }) {
  const { t } = useTranslation();
  const state = useDbState();
  useNewOrderAlerts();
  const newCount = state.orders.filter((o) => o.status === 'placed').length;
  useEffect(() => {
    if (state.notifications.some((n) => !n.read)) markNotificationsRead(db);
  }, [state.notifications]);

  return (
    <div className="min-h-dvh pb-24 md:pb-0">
      <header className="sticky top-0 z-40 border-b border-furrow bg-straw/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-page items-center gap-3 px-4">
          <Link to="/admin" className="rounded-xl" aria-label="Polamo admin">
            <Logo />
          </Link>
          <span className="hidden whitespace-nowrap rounded-full bg-soil px-2.5 py-0.5 text-xs font-bold text-straw sm:inline lg:hidden xl:inline">{t('admin.pinTitle')}</span>
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Admin">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-semibold ${isActive ? 'bg-soil text-straw' : 'hover:bg-soil/5'}`}>
                {t(n.key)}
                {n.badge && newCount > 0 && <span className="tabular ml-1.5 rounded-full bg-sunrise px-1.5 text-xs text-onsun">{newCount}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LangSwitch className="hidden sm:inline-flex" />
            <Link to="/" className="btn-ghost min-h-[2.5rem] px-3 text-sm" title={t('admin.nav.exit')}>
              <Icon name="exit" className="h-5 w-5" />
              <span className="hidden whitespace-nowrap xl:inline">{t('admin.nav.exit')}</span>
            </Link>
            <button type="button" onClick={onLock} className="btn-ghost min-h-[2.5rem] px-3 text-sm" aria-label={t('admin.nav.lock')}>
              <Icon name="lock" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-page px-4 pb-12 pt-6">
        <Routes>
          <Route index element={<TodayPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="earnings" element={<EarningsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-40 border-t border-furrow bg-husk/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <ul className="grid grid-cols-5">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink to={n.to} end={n.end} className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold ${isActive ? 'text-leaf' : 'text-soil-soft'}`}>
                <span className="relative">
                  <Icon name={n.icon} />
                  {n.badge && newCount > 0 && (
                    <span className="tabular absolute -right-2 -top-1.5 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-sunrise px-1 text-[0.7rem] font-bold text-onsun">{newCount}</span>
                  )}
                </span>
                {t(n.key)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export default function AdminApp() {
  const [unlocked, setUnlocked] = useState(adminGate.isUnlocked);
  if (!unlocked) return <PinGate onUnlock={() => setUnlocked(true)} />;
  return (
    <AdminShell
      onLock={() => {
        adminGate.lock();
        setUnlocked(false);
      }}
    />
  );
}
