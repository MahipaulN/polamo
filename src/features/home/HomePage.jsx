import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import Art from '../../components/Art.jsx';
import Icon from '../../components/Icon.jsx';
import { useLocalName } from '../../components/ui.jsx';
import ProductCard from '../shop/ProductCard.jsx';
import { useDbState } from '../../lib/store/index.js';
import { useNow, useReducedMotion } from '../../lib/hooks.js';
import { freshness } from '../../lib/rules/freshness.js';
import { deliveryDistanceKm } from '../../lib/rules/distance.js';
import { formatINR } from '../../lib/rules/money.js';
import { initScenes } from './scenes.js';

const INK = '#3B2A1E';

function HeroArt() {
  const less = useReducedMotion();
  return (
    <svg viewBox="0 0 420 380" className="h-auto w-full" aria-hidden="true">
      <circle cx="210" cy="300" r="170" className="fill-sunrise" opacity=".9" />
      <circle cx="210" cy="300" r="128" className="fill-sunrise-wash" opacity=".55" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <path key={i} d={`M210 300 L${210 + 230 * Math.cos(Math.PI + (i * Math.PI) / 8)} ${300 + 230 * Math.sin(Math.PI + (i * Math.PI) / 8)}`} stroke="#F2B23A" strokeWidth="2" opacity=".35" />
      ))}
      <path d="M0 300 H420 V380 H0z" className="fill-straw" />
      <path d="M0 300 C 80 292, 140 306, 210 300 S 340 292, 420 300" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M30 330 C 120 322, 300 338, 390 328 M70 356 C 160 350, 260 362, 350 354" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity=".35" />
      <motion.g
        initial={less ? false : { y: -120, rotate: -10 }}
        animate={{ y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 11, delay: 0.25 }}
        style={{ transformOrigin: '210px 300px' }}
      >
        <path d="M210 120c-46 0-76 62-76 112 0 42 32 70 76 70s76-28 76-70c0-50-30-112-76-112z" fill="#F1D9B5" stroke={INK} strokeWidth="5" />
        <path d="M168 170c8-20 22-32 36-36" fill="none" stroke="#FFF6E6" strokeWidth="7" strokeLinecap="round" />
        <circle cx="180" cy="230" r="3.5" fill={INK} opacity=".3" />
        <circle cx="236" cy="252" r="3" fill={INK} opacity=".3" />
        <circle cx="200" cy="268" r="2.5" fill={INK} opacity=".3" />
      </motion.g>
      <motion.g
        initial={less ? false : { rotate: 14, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 90, damping: 7, delay: 0.75 }}
        style={{ transformOrigin: '250px 150px' }}
      >
        <path d="M250 150 C 270 158, 290 168, 300 182" fill="none" stroke={INK} strokeWidth="2.5" />
        <g transform="translate(286 176) rotate(14)">
          <path d="M0 14 L18 0 H96 a8 8 0 0 1 8 8 V54 a8 8 0 0 1-8 8 H18 L0 48z" fill="#E7C48E" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <circle cx="16" cy="31" r="5" fill="#F1E6CE" stroke={INK} strokeWidth="3" />
          <text x="62" y="45" textAnchor="middle" fontFamily="Young Serif, Georgia, serif" fontSize="34" fill={INK}>
            ₹8
          </text>
        </g>
      </motion.g>
    </svg>
  );
}

function PriceChain() {
  const { t } = useTranslation();
  return (
    <section data-scene="chain" aria-labelledby="chain-title" className="relative mx-auto max-w-page px-4 py-20 sm:py-28">
      <div className="max-w-read">
        <h2 id="chain-title" className="text-3xl sm:text-4xl">
          {t('home.chainTitle')}
        </h2>
        <p className="mt-3 text-lg text-soil-soft">{t('home.chainIntro')}</p>
      </div>

      <div className="relative mt-10">
        <svg viewBox="0 0 300 100" className="block w-full overflow-visible" aria-hidden="true">
          <path d="M50 78 H250" stroke={INK} strokeWidth="1.5" strokeDasharray="2 4" opacity=".35" />
          <path data-bypass d="M50 70 C 95 70, 100 16, 150 16 S 205 70, 250 70" fill="none" className="stroke-leaf" strokeWidth="3" strokeLinecap="round" />
          <g data-station style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}>
            <path d="M30 80 V58 L50 44 L70 58 V80z" fill="#A3472A" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M26 60 L50 41 L74 60" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M43 80 V66 H57 V80 M43 66 L57 80 M57 66 L43 80" fill="none" stroke="#FAF4E6" strokeWidth="1.6" />
          </g>
          <g data-station style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}>
            <rect x="128" y="58" width="44" height="22" rx="2" fill="#FAF4E6" stroke={INK} strokeWidth="2" />
            <path d="M124 58 l6-12 h40 l6 12z" fill="#F2B23A" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M136 46 l-2 12 M146 46 v12 M154 46 v12 M164 46 l2 12" stroke={INK} strokeWidth="1.4" />
            <rect x="144" y="66" width="12" height="14" fill="#5E4636" />
          </g>
          <g data-station style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}>
            <path d="M230 80 V58 L250 44 L270 58 V80z" fill="#FAF4E6" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <path d="M226 60 L250 41 L274 60" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="243" y="63" width="14" height="17" rx="2" fill="#2F6B3A" stroke={INK} strokeWidth="1.6" />
            <circle cx="254" cy="72" r="1.2" fill="#F2B23A" />
          </g>
          <g data-egg transform="translate(250 62)">
            <ellipse cx="0" cy="-8" rx="6.5" ry="8.5" fill="#F1D9B5" stroke={INK} strokeWidth="2" />
          </g>
        </svg>

        <ol className="mt-6 grid grid-cols-3 gap-3 text-center sm:gap-6">
          <li data-price>
            <p className="font-sans text-sm font-bold sm:text-base">{t('home.chainFarm')}</p>
            <p className="mt-1 text-xs text-soil-soft sm:text-sm">{t('home.chainFarmNote')}</p>
            <p className="tabular mt-2 font-display text-3xl sm:text-5xl">₹6</p>
          </li>
          <li data-price>
            <p className="font-sans text-sm font-bold sm:text-base">{t('home.chainShop')}</p>
            <p className="mt-1 text-xs text-soil-soft sm:text-sm">{t('home.chainShopNote')}</p>
            <p className="tabular relative mx-auto mt-2 w-fit font-display text-3xl text-soil-soft sm:text-5xl">
              ₹10
              <span data-strike className="absolute left-[-8%] top-1/2 h-1 w-[116%] -rotate-6 rounded-full bg-clay sm:h-1.5" aria-hidden="true" />
            </p>
          </li>
          <li data-price>
            <p className="font-sans text-sm font-bold sm:text-base">{t('home.chainYou')}</p>
            <p className="mt-1 text-xs text-soil-soft sm:text-sm">{t('home.chainYouNote')}</p>
            <p className="tabular mt-2 font-display text-3xl text-leaf sm:text-5xl">₹8</p>
          </li>
        </ol>
        <p data-outro className="mx-auto mt-10 max-w-read text-center text-lg">
          {t('home.chainOutro')}
        </p>
      </div>
    </section>
  );
}

function Steps() {
  const { t } = useTranslation();
  const steps = [
    { icon: 'clock', title: t('home.step1Title'), body: t('home.step1Body') },
    { icon: 'leaf', title: t('home.step2Title'), body: t('home.step2Body') },
    { icon: 'door', title: t('home.step3Title'), body: t('home.step3Body') },
  ];
  return (
    <section aria-labelledby="steps-title" className="border-y border-furrow bg-husk">
      <div className="mx-auto max-w-page px-4 py-16 sm:py-20">
        <h2 id="steps-title" className="text-3xl sm:text-4xl">
          {t('home.stepsTitle')}
        </h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          {steps.map((s, i) => (
            <li key={s.title} className="relative grid grid-cols-[3.5rem_1fr] gap-4 md:block">
              <span className="relative grid h-14 w-14 place-items-center rounded-full border-2 border-soil bg-straw font-display text-2xl">
                {i + 1}
                <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full bg-sunrise text-onsun">
                  <Icon name={s.icon} className="h-4 w-4" strokeWidth={2.4} />
                </span>
              </span>
              <div className="md:mt-5">
                <h3 className="text-xl">{s.title}</h3>
                <p className="mt-1 text-soil-soft">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function DeliveryArea({ settings }) {
  const { t } = useTranslation();
  const [state, setState] = useState({ status: 'idle' });
  const { rules } = settings;

  const check = () => {
    if (!('geolocation' in navigator)) return setState({ status: 'denied' });
    setState({ status: 'checking' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const km = deliveryDistanceKm(settings.base, { lat: pos.coords.latitude, lng: pos.coords.longitude }, rules.roadFactor);
        setState({ status: km <= rules.maxKm ? 'yes' : 'no', km, min: km <= rules.nearKm ? rules.nearMinPaise : rules.farMinPaise });
      },
      () => setState({ status: 'denied' }),
      { timeout: 10000, maximumAge: 300000 },
    );
  };

  return (
    <section aria-labelledby="area-title" className="mx-auto grid max-w-page items-center gap-10 px-4 py-16 sm:py-24 md:grid-cols-2">
      <div>
        <h2 id="area-title" className="text-3xl sm:text-4xl">
          {t('home.areaTitle')}
        </h2>
        <p className="mt-3 max-w-read text-lg text-soil-soft">{t('home.areaBody')}</p>
        <button type="button" className="btn-primary mt-6" onClick={check} disabled={state.status === 'checking'}>
          <Icon name="locate" className="h-5 w-5" />
          {state.status === 'checking' ? t('home.areaChecking') : t('home.areaCheck')}
        </button>
        <div aria-live="polite" className="mt-4 min-h-[3rem]">
          {state.status === 'yes' && (
            <p className="rounded-2xl bg-leaf-wash p-4 font-medium text-leaf-deep">{t('home.areaYes', { km: state.km, min: formatINR(state.min) })}</p>
          )}
          {state.status === 'no' && <p className="rounded-2xl bg-clay-wash p-4 font-medium text-clay">{t('home.areaNo', { km: state.km })}</p>}
          {state.status === 'denied' && <p className="rounded-2xl bg-sunrise-wash p-4 font-medium">{t('home.areaDenied')}</p>}
        </div>
      </div>
      <figure className="mx-auto w-full max-w-md">
        <svg viewBox="0 0 320 320" className="w-full" role="img" aria-label={`${t('home.ruleNear')}. ${t('home.ruleFar')}.`}>
          <circle cx="160" cy="160" r="150" className="fill-leaf-wash stroke-leaf" strokeWidth="2" strokeDasharray="6 8" />
          <circle cx="160" cy="160" r="62" className="fill-sunrise-wash stroke-soil" strokeWidth="2" />
          <rect x="142" y="142" width="36" height="36" rx="10" fill="#FAF4E6" stroke={INK} strokeWidth="2.5" />
          <path d="M148 166a12 12 0 0 1 24 0" fill="#F2B23A" />
          <path d="M146 167h28" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <text x="160" y="118" textAnchor="middle" className="fill-soil" fontFamily="Hanken Grotesk, sans-serif" fontWeight="700" fontSize="15">3 km</text>
          <text x="160" y="208" textAnchor="middle" className="fill-soil" fontFamily="Young Serif, serif" fontSize="17">₹100+</text>
          <text x="160" y="40" textAnchor="middle" className="fill-leaf-deep" fontFamily="Hanken Grotesk, sans-serif" fontWeight="700" fontSize="15">10 km</text>
          <text x="160" y="268" textAnchor="middle" className="fill-leaf-deep" fontFamily="Young Serif, serif" fontSize="19">₹400+</text>
        </svg>
        <figcaption className="mt-4 grid gap-1 text-center">
          <span className="font-display text-xl">{t('home.rulesTitle')}</span>
          <span className="text-sm text-soil-soft">{t('home.ruleNear')}</span>
          <span className="text-sm text-soil-soft">{t('home.ruleFar')}</span>
        </figcaption>
      </figure>
    </section>
  );
}

export default function HomePage() {
  const { t } = useTranslation();
  const local = useLocalName();
  const navigate = useNavigate();
  const less = useReducedMotion();
  const root = useRef(null);
  const state = useDbState();
  const now = useNow(60000);

  useEffect(() => {
    if (less) return undefined;
    let cleanup;
    let live = true;
    initScenes(root.current).then((fn) => {
      if (live) cleanup = fn;
      else fn?.();
    });
    return () => {
      live = false;
      cleanup?.();
    };
  }, [less]);

  const fresh = useMemo(
    () => state.products.filter((p) => p.active && p.stock > 0 && freshness(new Date(p.restockedAt), now).kind === 'fresh_today').slice(0, 6),
    [state.products, now],
  );
  const categories = useMemo(() => [...state.categories].sort((a, b) => a.sort - b.sort), [state.categories]);
  const rise = (d) => (less ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease: [0.2, 0.8, 0.2, 1] } });

  return (
    <div ref={root}>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-page items-center gap-6 px-4 pb-12 pt-8 sm:pt-12 md:grid-cols-[1.15fr_1fr] md:pb-20">
          <div>
            <motion.p {...rise(0)} className="flex items-center gap-2 text-sm font-semibold text-leaf">
              <Icon name="leaf" className="h-4 w-4" />
              {t('home.heroKicker')}
            </motion.p>
            <motion.h1 {...rise(0.08)} className="mt-4 text-[clamp(2.75rem,10vw,5.6rem)] leading-[0.98]">
              {t('home.heroTitle')}
            </motion.h1>
            <motion.p {...rise(0.18)} className="mt-5 max-w-read text-lg text-soil-soft sm:text-xl">
              {t('home.heroSub')}
            </motion.p>
            <motion.div {...rise(0.28)} className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/shop" className="btn-primary px-6 text-lg">
                {t('home.shopNow')}
              </Link>
              <span className="flex items-center gap-2 text-sm font-medium text-soil-soft">
                <Icon name="clock" className="h-5 w-5" />
                {t('home.cutoffNote')}
              </span>
            </motion.div>
          </div>
          <div className="mx-auto w-full max-w-md md:max-w-none">
            <HeroArt />
          </div>
        </div>
      </section>

      <PriceChain />
      <Steps />

      {fresh.length > 0 && (
        <section aria-labelledby="fresh-title" className="mx-auto max-w-page px-4 pt-16 sm:pt-20">
          <div className="flex items-end justify-between gap-4">
            <h2 id="fresh-title" className="text-3xl sm:text-4xl">
              {t('home.freshTitle')}
            </h2>
            <Link to="/shop" className="link text-sm">
              {t('home.freshAll')}
            </Link>
          </div>
          <ul className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 scrollbar-none">
            {fresh.map((p) => (
              <li key={p.id} className="w-[15.5rem] shrink-0 snap-start">
                <ProductCard product={p} now={now} onOpen={(x) => navigate(`/shop?p=${x.id}`)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="cat-title" className="mx-auto max-w-page px-4 pt-16 sm:pt-20">
        <h2 id="cat-title" className="text-3xl sm:text-4xl">
          {t('home.categoriesTitle')}
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/shop/${c.id}`} className="group flex flex-col items-center gap-2 rounded-3xl border border-furrow bg-husk p-4 text-center transition-colors hover:border-soil/30">
                <Art name={c.art} className="h-20 w-20 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
                <span className="font-semibold">{local(c.name)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <DeliveryArea settings={state.settings} />

      <section className="bg-soil text-straw">
        <div className="mx-auto grid max-w-page gap-6 px-4 py-14 sm:grid-cols-[auto_1fr_auto] sm:items-center">
          <Icon name="shield" className="h-12 w-12 text-sunrise" />
          <div>
            <h2 className="text-2xl sm:text-3xl">{t('home.privacyTitle')}</h2>
            <p className="mt-2 max-w-read opacity-90">{t('home.privacyBody')}</p>
          </div>
          <Link to="/privacy" className="btn border border-straw/40 text-straw hover:bg-straw/10">
            {t('home.privacyLink')}
          </Link>
        </div>
      </section>

      <footer className="mx-auto max-w-page px-4 py-10 text-sm text-soil-soft">
        <p className="max-w-read">{t('home.footer')}</p>
        {state.settings.fssaiNumber && <p className="mt-2">{t('home.fssai', { number: state.settings.fssaiNumber })}</p>}
      </footer>
    </div>
  );
}
