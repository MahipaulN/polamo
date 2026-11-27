import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { Price, ProductImage, useLocalName } from '../../components/ui.jsx';
import { db, useDbState } from '../../lib/store/index.js';
import { setOrderingOpen, summarizeDay } from '../../lib/store/api.js';
import { istDayKey } from '../../lib/rules/hours.js';
import { useNow } from '../../lib/hooks.js';

function Tile({ label, value, tone = 'bg-husk', to }) {
  const inner = (
    <>
      <span className="text-sm font-semibold opacity-80">{label}</span>
      <span className="tabular font-display text-4xl">{value}</span>
    </>
  );
  const cls = `flex flex-col justify-between gap-3 rounded-3xl border border-furrow p-4 ${tone}`;
  return to ? (
    <Link to={to} className={`${cls} transition-transform hover:-translate-y-0.5`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export default function TodayPage() {
  const { t } = useTranslation();
  const local = useLocalName();
  const state = useDbState();
  const now = useNow(60000);
  const today = istDayKey(now);
  const todays = useMemo(() => state.orders.filter((o) => istDayKey(new Date(o.createdAt)) === today), [state.orders, today]);
  const sum = summarizeDay(todays);
  const count = (s) => state.orders.filter((o) => o.status === s).length;
  const low = state.products.filter((p) => p.active && p.stock <= 3).sort((a, b) => a.stock - b.stock);
  const open = state.settings.orderingOpen;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl">{t('admin.today.title')}</h1>
        <button
          type="button"
          role="switch"
          aria-checked={open}
          onClick={() => setOrderingOpen(db, !open)}
          className={`flex min-h-[3.25rem] items-center gap-3 rounded-full border-2 pl-2 pr-5 font-semibold ${open ? 'border-leaf bg-leaf-wash text-leaf-deep' : 'border-clay/40 bg-clay-wash text-clay'}`}
        >
          <span className={`relative h-8 w-14 rounded-full transition-colors ${open ? 'bg-leaf' : 'bg-clay/50'}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-husk shadow transition-[left] ${open ? 'left-7' : 'left-1'}`} />
          </span>
          {open ? t('admin.today.open') : t('admin.today.paused')}
        </button>
      </div>
      <p className="-mt-3 text-sm text-soil-soft">{open ? t('admin.today.openHint', { time: state.settings.cutoff }) : t('admin.today.pausedHint')}</p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label={t('admin.today.new')} value={count('placed')} tone="bg-sunrise text-onsun" to="/admin/orders" />
        <Tile label={t('admin.today.toPack')} value={count('accepted')} to="/admin/orders" />
        <Tile label={t('admin.today.out')} value={count('out_for_delivery') + count('packed')} to="/admin/orders" />
        <Tile label={t('admin.today.delivered')} value={sum.delivered} tone="bg-leaf-wash text-leaf-deep" />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="surface flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-soil-soft">{t('admin.today.earned')}</p>
            <Price paise={sum.revenuePaise} className="font-display text-4xl" />
          </div>
          <Icon name="rupee" className="h-10 w-10 text-leaf" />
        </div>
        <div className="surface flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-soil-soft">{t('admin.today.codDue')}</p>
            <Price paise={state.orders.filter((o) => o.payment.method === 'cod' && o.payment.status !== 'paid' && !['rejected', 'cancelled'].includes(o.status)).reduce((s, o) => s + o.total, 0)} className="font-display text-4xl" />
          </div>
          <Icon name="truck" className="h-10 w-10 text-sunrise" />
        </div>
      </div>

      <section className="surface p-5" aria-labelledby="low-title">
        <h2 id="low-title" className="text-xl">
          {t('admin.today.lowStock')}
        </h2>
        {low.length === 0 ? (
          <p className="mt-2 text-soil-soft">{t('admin.today.noLow')}</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {low.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-straw p-2 pr-4">
                  <ProductImage product={p} className="h-12 w-12 rounded-xl" />
                  <span className="flex-1 font-semibold">{local(p.name)}</span>
                  <span className={`tabular font-bold ${p.stock === 0 ? 'text-clay' : ''}`}>{p.stock === 0 ? t('common.soldOut') : t('common.left', { count: p.stock })}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
