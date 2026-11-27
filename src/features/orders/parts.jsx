import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import Icon from '../../components/Icon.jsx';
import { Price } from '../../components/ui.jsx';
import { FLOW } from '../../lib/rules/status.js';
import { buildUpiUri } from '../../lib/rules/upi.js';
import { formatINR } from '../../lib/rules/money.js';
import { useReducedMotion } from '../../lib/hooks.js';

const STEP_ICON = { placed: 'orders', accepted: 'check', packed: 'box', out_for_delivery: 'truck', delivered: 'door' };

export const istTime = (iso, lang) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : `${lang}-IN`, { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

export const istDate = (iso, lang) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : `${lang}-IN`, { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }).format(new Date(iso));

export function StatusTimeline({ order }) {
  const { t, i18n } = useTranslation();
  const less = useReducedMotion();
  const reached = new Map(order.statusHistory.map((h) => [h.status, h.at]));
  const current = FLOW.indexOf(order.status);
  const stopped = order.status === 'rejected' || order.status === 'cancelled';

  return (
    <ol className="relative grid gap-0" aria-label={t(`order.status.${order.status}`)}>
      {FLOW.map((step, i) => {
        const done = reached.has(step) && !stopped ? i <= current : reached.has(step);
        const isCurrent = !stopped && i === current;
        return (
          <li key={step} className="relative flex gap-4 pb-6 last:pb-0" aria-current={isCurrent ? 'step' : undefined}>
            {i < FLOW.length - 1 && (
              <span className="absolute left-[1.15rem] top-10 h-[calc(100%-2.5rem)] w-0.5 bg-furrow" aria-hidden="true">
                <motion.span
                  className="absolute inset-x-0 top-0 bg-leaf"
                  initial={false}
                  animate={{ height: done && i < current ? '100%' : '0%' }}
                  transition={{ duration: less ? 0 : 0.6 }}
                />
              </span>
            )}
            <span
              className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 ${
                done ? 'border-leaf bg-leaf text-onleaf' : 'border-furrow bg-husk text-soil-soft'
              }`}
            >
              <Icon name={STEP_ICON[step]} className="h-5 w-5" />
              {isCurrent && !less && order.status !== 'delivered' && (
                <motion.span
                  className="absolute inset-0 rounded-full border-2 border-leaf"
                  animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="pt-1.5">
              <p className={`font-semibold ${done ? 'text-soil' : 'text-soil-soft'}`}>{t(`order.status.${step}`)}</p>
              {reached.has(step) && <p className="tabular text-sm text-soil-soft">{istTime(reached.get(step), i18n.language)}</p>}
              {isCurrent && <p className="mt-0.5 text-sm text-soil">{t(`order.hint.${step}`)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function UpiPay({ order, settings }) {
  const { t } = useTranslation();
  const uri = buildUpiUri({ upiId: settings.upiId, payeeName: settings.upiPayeeName, amountPaise: order.total, orderNumber: order.number });
  const [qr, setQr] = useState(null);
  useEffect(() => {
    let live = true;
    import('qrcode').then((QR) =>
      QR.toDataURL(uri, { margin: 1, width: 360, color: { dark: '#3B2A1E', light: '#FAF4E6' }, errorCorrectionLevel: 'M' }).then((u) => live && setQr(u)),
    ).catch(() => {});
    return () => {
      live = false;
    };
  }, [uri]);

  return (
    <section className="surface overflow-hidden" aria-labelledby="pay-title">
      <div className="bg-sunrise-wash px-5 py-4">
        <h2 id="pay-title" className="text-xl">
          {t('order.payTitle', { amount: formatINR(order.total) })}
        </h2>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="grid gap-3">
          <a href={uri} className="btn-primary w-full">
            <Icon name="rupee" className="h-5 w-5" />
            {t('order.payApp')}
          </a>
          <p className="text-sm text-soil-soft">{t('order.payNote', { number: order.number })}</p>
        </div>
        <figure className="mx-auto grid justify-items-center gap-2">
          <div className="grid h-44 w-44 place-items-center rounded-2xl border border-furrow bg-[#FAF4E6] p-2">
            {qr ? <img src={qr} alt={t('order.payScan')} className="h-full w-full" /> : <span className="h-8 w-8 animate-spin rounded-full border-4 border-furrow border-t-leaf" />}
          </div>
          <figcaption className="max-w-[12rem] text-center text-xs text-soil-soft">{t('order.payScan')}</figcaption>
        </figure>
      </div>
    </section>
  );
}

export function OrderItems({ order, local }) {
  const { t } = useTranslation();
  return (
    <ul className="divide-y divide-furrow">
      {order.items.map((l) => (
        <li key={l.productId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
          <span>
            <span className="tabular font-semibold">{l.qty} ×</span> {local(l.name)}{' '}
            <span className="text-soil-soft">({t(`units.${l.unit}`)})</span>
          </span>
          <Price paise={l.qty * l.price} />
        </li>
      ))}
    </ul>
  );
}
