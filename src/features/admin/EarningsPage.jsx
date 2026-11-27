import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Price, useLocalName } from '../../components/ui.jsx';
import { useDbState } from '../../lib/store/index.js';
import { summarizeDay } from '../../lib/store/api.js';
import { istDayKey } from '../../lib/rules/hours.js';

function Stat({ label, children, tone = '' }) {
  return (
    <div className={`surface p-4 ${tone}`}>
      <dt className="text-sm font-semibold text-soil-soft">{label}</dt>
      <dd className="tabular mt-1 font-display text-3xl">{children}</dd>
    </div>
  );
}

export default function EarningsPage() {
  const { t } = useTranslation();
  const local = useLocalName();
  const state = useDbState();
  const [day, setDay] = useState(() => istDayKey(new Date()));
  const orders = useMemo(() => state.orders.filter((o) => istDayKey(new Date(o.createdAt)) === day), [state.orders, day]);
  const s = summarizeDay(orders);
  const maxQty = Math.max(1, ...s.topItems.map((i) => i.qty));

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl">{t('admin.earnings.title')}</h1>
        <label className="flex items-center gap-3">
          <span className="text-sm font-semibold">{t('admin.earnings.day')}</span>
          <input type="date" className="field w-auto" value={day} max={istDayKey(new Date())} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>
      </div>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label={t('admin.earnings.orders')}>{s.orders}</Stat>
        <Stat label={t('admin.earnings.delivered')}>{s.delivered}</Stat>
        <Stat label={t('admin.earnings.revenue')} tone="bg-leaf-wash">
          <Price paise={s.revenuePaise} />
        </Stat>
        <Stat label={t('admin.earnings.paid')}>
          <Price paise={s.paidPaise} />
        </Stat>
        <Stat label={t('admin.earnings.codDue')} tone="bg-sunrise-wash">
          <Price paise={s.codDuePaise} />
        </Stat>
      </dl>
      <section className="surface p-5" aria-labelledby="top-title">
        <h2 id="top-title" className="text-xl">
          {t('admin.earnings.top')}
        </h2>
        {s.topItems.length === 0 ? (
          <p className="mt-2 text-soil-soft">{t('admin.earnings.none')}</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {s.topItems.map((i) => (
              <li key={i.productId} className="grid grid-cols-[minmax(7rem,12rem)_1fr_3rem] items-center gap-3">
                <span className="truncate font-semibold">{local(i.name)}</span>
                <span className="h-3 rounded-full bg-furrow/60">
                  <span className="block h-full rounded-full bg-leaf" style={{ width: `${(i.qty / maxQty) * 100}%` }} />
                </span>
                <span className="tabular text-right font-bold">{i.qty}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
