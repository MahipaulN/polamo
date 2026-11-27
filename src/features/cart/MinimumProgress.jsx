import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import Icon from '../../components/Icon.jsx';
import { evaluateDelivery } from '../../lib/rules/delivery.js';
import { formatINR } from '../../lib/rules/money.js';
import { useReducedMotion } from '../../lib/hooks.js';

// A delivery van creeping along a furrow towards the free-delivery line.
export default function MinimumProgress({ subtotalPaise, distanceKm, rules }) {
  const { t } = useTranslation();
  const less = useReducedMotion();
  const known = typeof distanceKm === 'number';

  if (known && distanceKm > rules.maxKm) {
    return <p className="rounded-2xl bg-clay-wash p-4 text-sm font-medium text-clay">{t('cart.tooFar')}</p>;
  }

  const result = evaluateDelivery(known ? distanceKm : 0, subtotalPaise, rules);
  const minimum = result.minimumPaise;
  const pct = Math.min(100, Math.round((subtotalPaise / minimum) * 100));
  const done = result.ok;

  return (
    <div className="rounded-2xl border border-furrow bg-husk p-4">
      <p className={`flex items-center gap-2 font-semibold ${done ? 'text-leaf' : 'text-soil'}`}>
        {done ? <Icon name="check" className="h-5 w-5" strokeWidth={2.6} /> : <Icon name="truck" className="h-5 w-5" />}
        {done ? t('cart.unlocked') : t('cart.addMore', { amount: formatINR(result.shortfallPaise) })}
      </p>
      <div
        className="relative mt-3 h-3 rounded-full bg-furrow/70"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={t('cart.delivery')}
      >
        <motion.div
          className={`h-full rounded-full ${done ? 'bg-leaf' : 'bg-sunrise'}`}
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: less ? 0 : 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </div>
      <p className="mt-2 text-sm text-soil-soft">
        {known ? t('cart.rulesFor', { km: distanceKm, min: formatINR(minimum) }) : t('cart.rules')}
      </p>
    </div>
  );
}
