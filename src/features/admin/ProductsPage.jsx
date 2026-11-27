import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { FreshStamp, Price, ProductImage, useLocalName, useToast } from '../../components/ui.jsx';
import { db, useDbState } from '../../lib/store/index.js';
import { adjustStock, markRestocked } from '../../lib/store/api.js';
import { filterProducts } from '../../lib/filter.js';
import { useNow } from '../../lib/hooks.js';

export default function ProductsPage() {
  const { t } = useTranslation();
  const local = useLocalName();
  const toast = useToast();
  const state = useDbState();
  const now = useNow(60000);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const all = state.products.map((p) => ({ ...p, active: true, _hidden: !p.active }));
    return filterProducts(all, { q, categoryId: null, inStockOnly: false, freshTodayOnly: false, sort: 'default' }, now);
  }, [state.products, q, now]);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl">{t('admin.products.title')}</h1>
        <Link to="/admin/products/new" className="btn-primary">
          <Icon name="plus" className="h-5 w-5" strokeWidth={2.6} />
          {t('admin.products.add')}
        </Link>
      </div>
      <label className="relative max-w-md">
        <span className="sr-only">{t('admin.products.search')}</span>
        <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-soil-soft" />
        <input type="search" className="field rounded-full pl-11" placeholder={t('admin.products.search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <ul className="grid gap-3">
        {list.map((p) => {
          const name = local(p.name);
          return (
            <li key={p.id} className={`surface flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap sm:p-4 ${p._hidden ? 'opacity-60' : ''}`}>
              <ProductImage product={p} className="h-16 w-16 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{name}</p>
                <p className="flex flex-wrap items-center gap-2 text-sm text-soil-soft">
                  <Price paise={p.price} /> {t('common.per', { unit: t(`units.${p.unit}`) })}
                  {p._hidden && <span className="font-semibold text-clay">{t('admin.products.hidden')}</span>}
                </p>
                <div className="mt-1.5">
                  <FreshStamp restockedAt={p.restockedAt} now={now} />
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-2xl border border-furrow bg-straw p-1" role="group" aria-label={`${t('admin.products.stock')}: ${name}`}>
                <button type="button" className="grid h-11 w-11 place-items-center rounded-xl hover:bg-husk" onClick={() => adjustStock(db, p.id, -1)} aria-label={t('common.decrease', { name })}>
                  <Icon name="minus" />
                </button>
                <span className={`tabular min-w-[3ch] text-center text-lg font-bold ${p.stock === 0 ? 'text-clay' : ''}`} aria-live="polite">
                  {p.stock}
                </span>
                <button type="button" className="grid h-11 w-11 place-items-center rounded-xl hover:bg-husk" onClick={() => adjustStock(db, p.id, 1)} aria-label={t('common.increase', { name })}>
                  <Icon name="plus" />
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-sun min-h-[2.75rem] px-3 text-sm"
                  onClick={() => {
                    markRestocked(db, p.id);
                    toast(`${name}: ${t('admin.products.restocked')}`, { tone: 'good' });
                  }}
                >
                  <Icon name="sun" className="h-5 w-5" />
                  <span className="hidden sm:inline">{t('admin.products.restocked')}</span>
                </button>
                <Link to={`/admin/products/${p.id}`} className="btn-quiet min-h-[2.75rem] px-3 text-sm" aria-label={`${t('admin.products.edit')} ${name}`}>
                  <Icon name="edit" className="h-5 w-5" />
                  <span className="hidden sm:inline">{t('admin.products.edit')}</span>
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
