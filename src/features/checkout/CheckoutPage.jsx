import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { Price, useLocalName, useToast } from '../../components/ui.jsx';
import SignInSheet, { GoogleButton } from '../auth/SignInSheet.jsx';
import { useCartLines } from '../cart/CartPage.jsx';
import { db } from '../../lib/store/index.js';
import { placeOrder } from '../../lib/store/api.js';
import { useUser } from '../../lib/session.js';
import { addressStore } from '../../lib/address.js';
import { useNow, useOnline } from '../../lib/hooks.js';
import { deliveryDistanceKm } from '../../lib/rules/distance.js';
import { evaluateDelivery } from '../../lib/rules/delivery.js';
import { orderingState } from '../../lib/rules/hours.js';
import { formatINR } from '../../lib/rules/money.js';

const LocationPicker = lazy(() => import('./LocationPicker.jsx'));

function Step({ n, title, done, children }) {
  return (
    <section className="surface p-5 sm:p-6" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="flex items-center gap-3 text-xl">
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-sans text-sm font-bold ${done ? 'bg-leaf text-onleaf' : 'bg-soil text-straw'}`}
          aria-hidden="true"
        >
          {done ? <Icon name="check" className="h-4 w-4" strokeWidth={3} /> : n}
        </span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function PayOption({ value, current, onChange, title, hint, icon }) {
  const checked = current === value;
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors ${checked ? 'border-leaf bg-leaf-wash' : 'border-furrow bg-husk'}`}>
      <input type="radio" name="payment" value={value} checked={checked} onChange={() => onChange(value)} className="mt-1 h-5 w-5 accent-[rgb(var(--leaf))]" />
      <span className="flex-1">
        <span className="flex items-center gap-2 font-semibold">
          <Icon name={icon} className="h-5 w-5" />
          {title}
        </span>
        <span className="mt-0.5 block text-sm text-soil-soft">{hint}</span>
      </span>
    </label>
  );
}

export default function CheckoutPage() {
  const { t } = useTranslation();
  const local = useLocalName();
  const navigate = useNavigate();
  const toast = useToast();
  const user = useUser();
  const online = useOnline();
  const now = useNow(30000);
  const { rows, subtotalPaise, cart, settings } = useCartLines();

  const saved = useMemo(() => addressStore.get(), []);
  const [signInOpen, setSignInOpen] = useState(false);
  const [point, setPoint] = useState(saved ? { lat: saved.lat, lng: saved.lng } : null);
  const [name, setName] = useState(saved?.name ?? user?.name ?? '');
  const [landmark, setLandmark] = useState(saved?.landmark ?? '');
  const [addressLine, setAddressLine] = useState(saved?.addressLine ?? '');
  const [remember, setRemember] = useState(true);
  const [payment, setPayment] = useState('upi');
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const clientOrderId = useRef(crypto.randomUUID());

  const hours = orderingState(now, settings);
  const distanceKm = point ? deliveryDistanceKm(settings.base, point, settings.rules.roadFactor) : null;
  const delivery = distanceKm !== null ? evaluateDelivery(distanceKm, subtotalPaise, settings.rules) : null;
  const unavailable = rows.some((r) => r.unavailable);
  const formOk = Boolean(point && name.trim() && landmark.trim());
  const canPlace = Boolean(user) && online && hours.open && formOk && delivery?.ok && !unavailable && !submitting;

  if (rows.length === 0 && !submitting) return <Navigate to="/cart" replace />;

  const place = async () => {
    if (busy.current) return;
    setTouched(true);
    if (!canPlace) return;
    busy.current = true;
    setSubmitting(true);
    setError(null);
    const body = {
      clientOrderId: clientOrderId.current,
      items: rows.map((r) => ({ productId: r.productId, qty: r.qty, expectedPricePaise: r.pricePaise })),
      payment,
      contact: { name: name.trim(), lat: point.lat, lng: point.lng, landmark: landmark.trim(), addressLine: addressLine.trim() },
    };
    let result;
    try {
      result = await placeOrder(db, user.uid, body);
    } catch {
      result = { ok: false, code: 'invalid' };
    }
    if (result.ok) {
      if (remember) addressStore.set(body.contact);
      cart.clear();
      toast(t('order.title', { number: result.number }), { tone: 'good' });
      navigate(`/orders/${result.orderId}`, { replace: true });
      return;
    }
    if (result.code === 'prices_changed') cart.replacePrices(result.detail.prices);
    setError(result);
    busy.current = false;
    setSubmitting(false);
  };

  const errorText = (() => {
    if (!error) return null;
    if (error.code === 'below_minimum') return t('checkout.err_below_minimum', { amount: formatINR(error.detail.shortfallPaise) });
    return t(`checkout.err_${error.code}`);
  })();

  const minimumMsg = delivery && !delivery.ok
    ? delivery.reason === 'too_far'
      ? t('checkout.err_too_far')
      : t('checkout.err_below_minimum', { amount: formatINR(delivery.shortfallPaise) })
    : null;

  return (
    <div className="mx-auto max-w-page px-4 pb-16 pt-6">
      <Link to="/cart" className="btn-ghost -ml-3 min-h-[2.5rem] px-3 text-sm">
        <Icon name="back" className="h-5 w-5" />
        {t('nav.cart')}
      </Link>
      <h1 className="mt-1 text-3xl sm:text-4xl">{t('checkout.title')}</h1>

      {!hours.open && (
        <p className="mt-4 flex items-start gap-3 rounded-2xl bg-sunrise-wash p-4 font-medium" role="status">
          <Icon name="clock" className="mt-0.5 h-5 w-5 shrink-0" />
          {t(`checkout.closed_${hours.reason}`, { time: hours.reopens })}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="grid gap-5">
          <Step n={1} title={user ? t('checkout.signedInAs', { name: user.name }) : t('checkout.signInTitle')} done={Boolean(user)}>
            {user ? (
              <p className="text-sm text-soil-soft">{t('checkout.signInBody')}</p>
            ) : (
              <div className="grid gap-3">
                <p className="text-soil-soft">{t('checkout.signInBody')}</p>
                <GoogleButton label={t('checkout.signIn')} onClick={() => setSignInOpen(true)} />
              </div>
            )}
          </Step>

          <Step n={2} title={t('checkout.where')} done={formOk && delivery?.ok}>
            <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-3xl bg-leaf-wash" />}>
              <LocationPicker base={settings.base} maxKm={settings.rules.maxKm} value={point} onChange={setPoint} />
            </Suspense>
            {distanceKm !== null && (
              <p className={`mt-3 flex items-center gap-2 text-sm font-semibold ${delivery?.reason === 'too_far' ? 'text-clay' : 'text-leaf'}`}>
                <Icon name="pin" className="h-4 w-4" />
                {t('checkout.distance', { km: distanceKm })}
              </p>
            )}
            {touched && !point && <p className="mt-2 text-sm font-medium text-clay">{t('checkout.needPin')}</p>}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="label">
                  {t('checkout.name')}
                </label>
                <input
                  id="co-name"
                  className="field"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('checkout.namePh')}
                  autoComplete="name"
                  maxLength={60}
                  aria-invalid={touched && !name.trim()}
                />
                {touched && !name.trim() && <p className="mt-1.5 text-sm font-medium text-clay">{t('checkout.needName')}</p>}
              </div>
              <div>
                <label htmlFor="co-landmark" className="label">
                  {t('checkout.landmark')}
                </label>
                <input
                  id="co-landmark"
                  className="field"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={t('checkout.landmarkPh')}
                  maxLength={120}
                  aria-invalid={touched && !landmark.trim()}
                />
                {touched && !landmark.trim() && <p className="mt-1.5 text-sm font-medium text-clay">{t('checkout.needLandmark')}</p>}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="co-address" className="label">
                  {t('checkout.address')}
                </label>
                <input
                  id="co-address"
                  className="field"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder={t('checkout.addressPh')}
                  autoComplete="street-address"
                  maxLength={200}
                />
              </div>
            </div>
            <label className="mt-4 flex items-center gap-3 text-sm font-medium">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-5 w-5 accent-[rgb(var(--leaf))]" />
              {t('checkout.remember')}
            </label>
          </Step>

          <Step n={3} title={t('checkout.pay')} done>
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">{t('checkout.pay')}</legend>
              <PayOption value="upi" current={payment} onChange={setPayment} title={t('checkout.upi')} hint={t('checkout.upiHint')} icon="rupee" />
              <PayOption value="cod" current={payment} onChange={setPayment} title={t('checkout.cod')} hint={t('checkout.codHint')} icon="truck" />
            </fieldset>
          </Step>
        </div>

        <aside>
          <section aria-labelledby="summary-title" className="surface sticky top-24 grid gap-4 p-5">
            <h2 id="summary-title" className="text-xl">
              {t('checkout.summary')}
            </h2>
            <ul className="grid gap-2 text-sm">
              {rows.map((r) => (
                <li key={r.productId} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">
                    <span className="tabular font-semibold">{r.qty} ×</span> {r.product ? local(r.product.name) : r.productId}
                  </span>
                  <Price paise={r.qty * r.pricePaise} />
                </li>
              ))}
            </ul>
            <div className="flex items-baseline justify-between border-t border-dashed border-furrow pt-3">
              <span className="font-semibold">{t('cart.total')}</span>
              <Price paise={subtotalPaise} className="font-display text-2xl" />
            </div>
            <p className="rounded-2xl bg-leaf-wash p-3 text-sm text-leaf-deep">{t('checkout.privacy')}</p>
            {minimumMsg && <p className="text-sm font-medium text-clay">{minimumMsg}</p>}
            {errorText && (
              <p className="rounded-2xl bg-clay-wash p-3 text-sm font-medium text-clay" role="alert">
                {errorText}
              </p>
            )}
            <button type="button" className="btn-primary w-full" disabled={!canPlace} onClick={place}>
              {submitting ? t('checkout.placing') : t('checkout.place', { amount: formatINR(subtotalPaise) })}
            </button>
          </section>
        </aside>
      </div>

      <SignInSheet open={signInOpen} onClose={() => setSignInOpen(false)} onSignedIn={(u) => !name && setName(u.name)} />
    </div>
  );
}
