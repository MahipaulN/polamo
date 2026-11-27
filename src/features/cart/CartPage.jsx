import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Price, ProductImage, Stepper, useLocalName } from '../../components/ui.jsx';
import MinimumProgress from './MinimumProgress.jsx';
import { useDbState } from '../../lib/store/index.js';
import { useCart, useReducedMotion } from '../../lib/hooks.js';
import { addressStore } from '../../lib/address.js';
import { deliveryDistanceKm } from '../../lib/rules/distance.js';
import { evaluateDelivery } from '../../lib/rules/delivery.js';

export function useCartLines() {
  const state = useDbState();
  const { lines, cart } = useCart();
  return useMemo(() => {
    const rows = lines.map((l) => {
      const product = state.products.find((p) => p.id === l.productId);
      const unavailable = !product || !product.active || product.stock < l.qty;
      return { ...l, product, unavailable, priceChanged: product && product.price !== l.pricePaise };
    });
    const subtotalPaise = rows.reduce((s, r) => s + r.qty * r.pricePaise, 0);
    return { rows, subtotalPaise, cart, settings: state.settings };
  }, [lines, state.products, state.settings, cart]);
}

export default function CartPage() {
  const { t } = useTranslation();
  const local = useLocalName();
  const navigate = useNavigate();
  const less = useReducedMotion();
  const { rows, subtotalPaise, cart, settings } = useCartLines();
  const [pricesMoved, setPricesMoved] = useState(false);
  useEffect(() => {
    const changed = rows.filter((r) => r.priceChanged);
    if (!changed.length) return;
    cart.replacePrices(Object.fromEntries(changed.map((r) => [r.productId, r.product.price])));
    setPricesMoved(true);
  }, [rows, cart]);
  const saved = addressStore.get();
  const distanceKm = saved ? deliveryDistanceKm(settings.base, saved, settings.rules.roadFactor) : null;
  const blocked = rows.some((r) => r.unavailable);
  const delivery = evaluateDelivery(distanceKm ?? 0, subtotalPaise, settings.rules);
  const canCheckout = rows.length > 0 && !blocked && (distanceKm === null ? subtotalPaise >= settings.rules.nearMinPaise : delivery.ok);

  if (rows.length === 0) {
    return (
      <div className="px-4">
        <EmptyState art="tomato" title={t('cart.empty')}>
          <Link to="/shop" className="btn-primary">
            {t('cart.emptyCta')}
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-page gap-8 px-4 pb-12 pt-6 lg:grid-cols-[1fr_24rem]">
      <section aria-labelledby="cart-title">
        <h1 id="cart-title" className="text-3xl sm:text-4xl">
          {t('cart.title')}
        </h1>
        {pricesMoved && (
          <p className="mt-4 rounded-2xl bg-sky-wash p-3 text-sm font-medium text-sky">{t('cart.priceUpdated')}</p>
        )}
        <ul className="mt-5 divide-y divide-furrow border-y border-furrow">
          <AnimatePresence initial={false}>
            {rows.map((r) => (
              <motion.li
                key={r.productId}
                layout={!less}
                exit={less ? { opacity: 0 } : { opacity: 0, x: -24 }}
                className="flex items-center gap-3 py-4"
              >
                {r.product ? (
                  <ProductImage product={r.product} className="h-20 w-20 shrink-0 rounded-2xl" />
                ) : (
                  <div className="h-20 w-20 shrink-0 rounded-2xl bg-furrow" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.product ? local(r.product.name) : r.productId}</p>
                  <p className="text-sm text-soil-soft">
                    <Price paise={r.pricePaise} /> {r.product && t('common.per', { unit: t(`units.${r.product.unit}`) })}
                  </p>
                  {r.unavailable && <p className="mt-1 text-sm font-semibold text-clay">{t('cart.soldOutLine')}</p>}
                </div>
                <div className="flex flex-col items-end gap-2">
                  {r.product && !r.unavailable ? (
                    <Stepper value={r.qty} max={Math.min(50, r.product.stock)} onChange={(n) => cart.setQty(r.product, n)} label={local(r.product.name)} />
                  ) : (
                    <button type="button" className="btn-danger min-h-[2.5rem] px-3 text-sm" onClick={() => cart.remove(r.productId)}>
                      <Icon name="trash" className="h-4 w-4" />
                      {t('common.remove')}
                    </button>
                  )}
                  <Price paise={r.pricePaise * r.qty} className="font-display text-lg" />
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>

      <aside className="lg:pt-14">
        <div className="surface sticky top-24 grid gap-4 p-5">
          <MinimumProgress subtotalPaise={subtotalPaise} distanceKm={distanceKm} rules={settings.rules} />
          <dl className="grid gap-2 text-base">
            <div className="flex justify-between">
              <dt className="text-soil-soft">{t('cart.subtotal')}</dt>
              <dd>
                <Price paise={subtotalPaise} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-soil-soft">{t('cart.delivery')}</dt>
              <dd className="font-semibold text-leaf">{t('cart.free')}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed border-furrow pt-3">
              <dt className="font-semibold">{t('cart.total')}</dt>
              <dd>
                <Price paise={subtotalPaise} className="font-display text-2xl" />
              </dd>
            </div>
          </dl>
          <button type="button" className="btn-primary w-full" disabled={!canCheckout} onClick={() => navigate('/checkout')}>
            {t('cart.checkout')}
          </button>
        </div>
      </aside>
    </div>
  );
}
