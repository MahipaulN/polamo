import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useAnimationControls } from 'motion/react';
import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import { Logo } from './ui.jsx';
import { LANGS } from '../i18n/index.js';
import { useCart, useOnline, useReducedMotion } from '../lib/hooks.js';

function LangSwitch({ className = '' }) {
  const { i18n, t } = useTranslation();
  return (
    <div role="group" aria-label={t('profile.language')} className={`inline-flex rounded-full border border-furrow bg-husk p-0.5 ${className}`}>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={i18n.language === l.code}
          aria-label={l.label}
          onClick={() => i18n.changeLanguage(l.code)}
          className={`h-9 min-w-[2.6rem] rounded-full px-2.5 text-sm font-bold transition-colors ${
            i18n.language === l.code ? 'bg-soil text-straw' : 'text-soil-soft hover:text-soil'
          }`}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}

function CartBadge({ count }) {
  const controls = useAnimationControls();
  const less = useReducedMotion();
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current && !less) controls.start({ scale: [1, 1.35, 1], rotate: [0, -8, 0], transition: { duration: 0.4 } });
    prev.current = count;
  }, [count, controls, less]);
  if (!count) return null;
  return (
    <motion.span
      animate={controls}
      className="tabular absolute -right-2 -top-1.5 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-sunrise px-1 text-[0.7rem] font-bold text-onsun"
    >
      {count}
    </motion.span>
  );
}

const NAV = [
  { to: '/', icon: 'home', key: 'nav.home', end: true },
  { to: '/shop', icon: 'shop', key: 'nav.shop' },
  { to: '/cart', icon: 'cart', key: 'nav.cart', badge: true },
  { to: '/orders', icon: 'orders', key: 'nav.orders' },
  { to: '/profile', icon: 'user', key: 'nav.profile' },
];

export default function Layout() {
  const { t } = useTranslation();
  const { count } = useCart();
  const online = useOnline();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="min-h-dvh pb-24 md:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-xl focus:bg-soil focus:px-4 focus:py-2 focus:text-straw">
        {t('nav.skip')}
      </a>
      <header className="sticky top-0 z-40 border-b border-furrow/70 bg-straw/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-4">
          <Link to="/" aria-label="Polamo" className="rounded-xl">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV.slice(1).map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) => `relative rounded-full px-4 py-2 text-sm font-semibold ${isActive ? 'bg-soil text-straw' : 'text-soil hover:bg-soil/5'}`}
              >
                <span className="relative inline-flex items-center gap-2">
                  {t(n.key)}
                  {n.badge && <CartBadge count={count} />}
                </span>
              </NavLink>
            ))}
          </nav>
          <LangSwitch />
        </div>
        {!online && (
          <p className="border-t border-furrow bg-sunrise-wash px-4 py-2 text-center text-sm font-medium text-soil" role="status">
            {t('common.offline')}
          </p>
        )}
      </header>

      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-furrow bg-husk/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `flex h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold ${isActive ? 'text-leaf' : 'text-soil-soft'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="relative">
                      <Icon name={n.icon} className="h-6 w-6" strokeWidth={isActive ? 2.4 : 2} />
                      {n.badge && <CartBadge count={count} />}
                    </span>
                    {t(n.key)}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export { LangSwitch };
