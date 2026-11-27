import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/ui.jsx';
import OrderCard from './OrderCard.jsx';
import { useDbState } from '../../lib/store/index.js';
import { isTerminal } from '../../lib/rules/status.js';

const FILTERS = ['active', 'done', 'all'];
const ORDER = { placed: 0, accepted: 1, packed: 2, out_for_delivery: 3 };

export default function OrdersPage() {
  const { t } = useTranslation();
  const state = useDbState();
  const [params] = useSearchParams();
  const focus = params.get('focus');
  const [filter, setFilter] = useState('active');

  const list = useMemo(() => {
    const rows = state.orders.filter((o) => (filter === 'all' ? true : filter === 'done' ? isTerminal(o.status) : !isTerminal(o.status)));
    if (filter === 'active') rows.sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.createdAt.localeCompare(b.createdAt));
    return rows;
  }, [state.orders, filter]);

  useEffect(() => {
    if (focus) document.getElementById(`order-${focus}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [focus]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl sm:text-4xl">{t('admin.orders.title')}</h1>
        <div className="flex gap-2" role="group" aria-label={t('admin.orders.title')}>
          {FILTERS.map((f) => (
            <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {t(`admin.orders.${f}`)}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <EmptyState art="egg" title={t('admin.orders.empty')} />
      ) : (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {list.map((o) => (
            <li key={o.id}>
              <OrderCard order={o} highlight={o.id === focus} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
