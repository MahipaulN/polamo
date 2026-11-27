import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Art from '../../components/Art.jsx';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Price } from '../../components/ui.jsx';
import { useDbState } from '../../lib/store/index.js';
import { useUser } from '../../lib/session.js';
import { istDate, istTime } from './parts.jsx';

const TONE = {
  placed: 'bg-sunrise-wash text-soil',
  accepted: 'bg-sky-wash text-sky',
  packed: 'bg-sky-wash text-sky',
  out_for_delivery: 'bg-leaf text-onleaf',
  delivered: 'bg-leaf-wash text-leaf-deep',
  rejected: 'bg-clay-wash text-clay',
  cancelled: 'bg-furrow text-soil-soft',
};

export default function MyOrdersPage() {
  const { t, i18n } = useTranslation();
  const user = useUser();
  const state = useDbState();
  const orders = user ? state.orders.filter((o) => o.uid === user.uid) : [];

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <h1 className="text-3xl sm:text-4xl">{t('orders.title')}</h1>
      {orders.length === 0 ? (
        <EmptyState art="milk" title={t('orders.empty')}>
          <Link to="/shop" className="btn-primary">
            {t('orders.emptyCta')}
          </Link>
        </EmptyState>
      ) : (
        <ul className="mt-6 grid gap-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className="surface flex items-center gap-4 p-4 transition-colors hover:border-soil/30">
                <div className="flex -space-x-5">
                  {o.items.slice(0, 3).map((l) => (
                    <span key={l.productId} className="grid h-12 w-12 place-items-center rounded-full border-2 border-husk bg-straw">
                      <Art name={l.art} className="h-9 w-9" />
                    </span>
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{t('order.title', { number: o.number })}</p>
                  <p className="tabular text-sm text-soil-soft">
                    {istDate(o.createdAt, i18n.language)}, {istTime(o.createdAt, i18n.language)} — {t('orders.items', { count: o.items.reduce((s, l) => s + l.qty, 0) })}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE[o.status]}`}>{t(`order.status.${o.status}`)}</span>
                  <Price paise={o.total} className="font-display text-lg" />
                </div>
                <Icon name="back" className="h-5 w-5 rotate-180 text-soil-soft" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
