import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { Confirm, Price, useLocalName, useToast } from '../../components/ui.jsx';
import { OrderItems, istTime } from '../orders/parts.jsx';
import { db } from '../../lib/store/index.js';
import { advanceOrder, getContact, markPaid, rejectOrCancel, sendQuickMsg } from '../../lib/store/api.js';
import { isTerminal, nextStatus } from '../../lib/rules/status.js';
import { QUICK_MESSAGES } from '../../lib/rules/schemas.js';

const NEXT_LABEL = {
  accepted: 'admin.orders.accept',
  packed: 'admin.orders.packed',
  out_for_delivery: 'admin.orders.out',
  delivered: 'admin.orders.deliver',
};

const STATUS_TONE = {
  placed: 'bg-sunrise text-onsun',
  accepted: 'bg-sky-wash text-sky',
  packed: 'bg-sky-wash text-sky',
  out_for_delivery: 'bg-leaf text-onleaf',
  delivered: 'bg-leaf-wash text-leaf-deep',
  rejected: 'bg-clay-wash text-clay',
  cancelled: 'bg-furrow text-soil-soft',
};

export function openInMapUrl({ lat, lng }) {
  const android = /Android/i.test(navigator.userAgent);
  return android ? `geo:${lat},${lng}?q=${lat},${lng}` : `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

export default function OrderCard({ order, highlight = false }) {
  const { t, i18n } = useTranslation();
  const local = useLocalName();
  const toast = useToast();
  const [showDetails, setShowDetails] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const next = nextStatus(order.status);
  const ended = isTerminal(order.status);
  // Contact is read only when the owner asks for it.
  const contact = showDetails && !ended ? getContact(db, order.id, { isAdmin: true }) : null;
  const titleId = `order-${order.id}`;

  const advance = async () => {
    // `from` makes a double tap (or a stale tab) move only one step.
    const r = await advanceOrder(db, order.id, { from: order.status });
    if (r.ok && r.status === 'delivered') toast(t('admin.orders.deliverNote'));
  };

  return (
    <article
      aria-labelledby={titleId}
      className={`surface overflow-hidden ${highlight ? 'ring-4 ring-sunrise' : ''} ${order.status === 'placed' ? 'border-sunrise' : ''}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div>
          <h3 id={titleId} className="text-xl">
            {t('order.title', { number: order.number })}
          </h3>
          <p className="tabular text-sm text-soil-soft">
            {istTime(order.createdAt, i18n.language)} — {t('admin.orders.km', { km: order.distanceKm })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_TONE[order.status]}`}>{t(`order.status.${order.status}`)}</span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${order.payment.status === 'paid' ? 'bg-leaf-wash text-leaf-deep' : 'border border-furrow text-soil'}`}>
            {order.payment.method === 'upi' ? t('notify.upi') : t('notify.cod')} — {order.payment.status === 'paid' ? t('order.paid') : t('order.unpaid')}
          </span>
        </div>
      </div>

      <div className="border-t border-furrow px-4 py-2 sm:px-5">
        <OrderItems order={order} local={local} />
        <div className="flex items-baseline justify-between border-t border-dashed border-furrow py-2">
          <span className="font-semibold">{t('cart.total')}</span>
          <Price paise={order.total} className="font-display text-xl" />
        </div>
      </div>

      <div className="border-t border-furrow bg-straw/60 px-4 py-3 sm:px-5">
        {ended ? (
          <p className="flex items-center gap-2 text-sm text-leaf-deep">
            <Icon name="shield" className="h-4 w-4" />
            {t('admin.orders.erased')}
          </p>
        ) : showDetails ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              <span className="font-semibold">{contact?.name}</span>
              <br />
              <span className="text-sm text-soil-soft">{[contact?.landmark, contact?.addressLine].filter(Boolean).join(', ')}</span>
            </p>
            <div className="flex gap-2">
              {contact && (
                <button type="button" className="btn-quiet min-h-[2.75rem]" onClick={() => window.open(openInMapUrl(contact), '_blank', 'noopener')}>
                  <Icon name="map" className="h-5 w-5" />
                  {t('admin.orders.openMap')}
                </button>
              )}
              <button type="button" className="btn-ghost min-h-[2.75rem]" onClick={() => setShowDetails(false)}>
                {t('admin.orders.hideDetails')}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn-ghost -ml-3 min-h-[2.75rem] text-sm" onClick={() => setShowDetails(true)}>
            <Icon name="eye" className="h-5 w-5" />
            {t('admin.orders.showDetails')}
          </button>
        )}
      </div>

      {!ended && (order.status === 'packed' || order.status === 'out_for_delivery') && (
        <div className="border-t border-furrow px-4 py-3 sm:px-5">
          <p className="mb-2 text-sm font-semibold">{t('admin.orders.quick')}</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_MESSAGES.map((code) => (
              <button
                key={code}
                type="button"
                className="chip"
                aria-pressed={order.quickMsg?.code === code}
                onClick={() => sendQuickMsg(db, order.id, code)}
              >
                {t(`order.msg.${code}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-2 border-t border-furrow p-4 sm:grid-cols-[1fr_auto_auto] sm:p-5">
        {next && (
          <button type="button" className={`${next === 'delivered' ? 'btn-sun' : 'btn-primary'} min-h-[3.25rem] text-lg`} onClick={advance}>
            <Icon name={next === 'delivered' ? 'door' : next === 'out_for_delivery' ? 'truck' : next === 'packed' ? 'box' : 'check'} />
            {t(NEXT_LABEL[next])}
          </button>
        )}
        {(!ended || order.payment.status !== 'paid') && order.status !== 'rejected' && order.status !== 'cancelled' && (
          <button type="button" className="btn-quiet" onClick={() => markPaid(db, order.id, order.payment.status !== 'paid')}>
            <Icon name="rupee" className="h-5 w-5" />
            {order.payment.status === 'paid' ? t('admin.orders.markUnpaid') : t('admin.orders.markPaid')}
          </button>
        )}
        {!ended && (
          <button type="button" className="btn-danger" onClick={() => setConfirm(order.status === 'placed' ? 'rejected' : 'cancelled')}>
            {order.status === 'placed' ? t('admin.orders.reject') : t('admin.orders.cancel')}
          </button>
        )}
      </div>

      <Confirm
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={t('order.title', { number: order.number })}
        body={confirm === 'rejected' ? t('admin.orders.rejectConfirm') : t('admin.orders.cancelConfirm')}
        confirmLabel={confirm === 'rejected' ? t('admin.orders.reject') : t('admin.orders.cancel')}
        danger
        onConfirm={() => rejectOrCancel(db, order.id, confirm, { from: order.status })}
      />
    </article>
  );
}
