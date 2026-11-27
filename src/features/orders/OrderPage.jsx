import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import Icon from '../../components/Icon.jsx';
import { Confirm, EmptyState, Price, useLocalName, useToast } from '../../components/ui.jsx';
import { StatusTimeline, UpiPay, OrderItems, istTime } from './parts.jsx';
import { db, useDbState } from '../../lib/store/index.js';
import { cancelOrderByBuyer, getContact } from '../../lib/store/api.js';
import { useUser } from '../../lib/session.js';
import { isTerminal } from '../../lib/rules/status.js';
import { formatINR } from '../../lib/rules/money.js';
import { useReducedMotion } from '../../lib/hooks.js';

export default function OrderPage() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const local = useLocalName();
  const toast = useToast();
  const less = useReducedMotion();
  const user = useUser();
  const state = useDbState();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const order = state.orders.find((o) => o.id === id);
  if (!order || !user || order.uid !== user.uid) {
    return (
      <div className="px-4">
        <EmptyState art="egg" title={t('order.notFound')}>
          <Link to="/shop" className="btn-primary">
            {t('order.backToShop')}
          </Link>
        </EmptyState>
      </div>
    );
  }

  const { settings } = state;
  const contact = getContact(db, order.id, { uid: user.uid });
  const ended = isTerminal(order.status);
  const stopped = order.status === 'rejected' || order.status === 'cancelled';
  const unpaid = order.payment.status !== 'paid';
  const wa = `https://wa.me/${settings.shopPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Polamo order #${order.number}`)}`;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <Link to="/orders" className="btn-ghost -ml-3 min-h-[2.5rem] px-3 text-sm">
        <Icon name="back" className="h-5 w-5" />
        {t('orders.title')}
      </Link>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl">{t('order.title', { number: order.number })}</h1>
          <p className="tabular text-sm text-soil-soft">{t('order.placedAt', { time: istTime(order.createdAt, i18n.language) })}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-bold ${
            order.payment.status === 'paid' ? 'bg-leaf-wash text-leaf-deep' : 'bg-sunrise-wash text-soil'
          }`}
        >
          {order.payment.status === 'paid' ? t('order.paid') : t('order.unpaid')}
        </span>
      </div>

      <AnimatePresence>
        {order.quickMsg && !ended && (
          <motion.div
            key={order.quickMsg.at}
            initial={less ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            className="mt-5 flex items-start gap-3 rounded-3xl bg-sky-wash p-4 text-sky"
            role="status"
          >
            <Icon name="chat" className="mt-0.5 h-6 w-6 shrink-0" />
            <div>
              <p className="text-xs font-bold">{t('order.fromPolamo')}</p>
              <p className="text-lg font-semibold">{t(`order.msg.${order.quickMsg.code}`)}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6 grid gap-6">
        {stopped ? (
          <p className="rounded-3xl bg-clay-wash p-5 font-medium text-clay">{t(`order.hint.${order.status}`)}</p>
        ) : (
          <section className="surface p-5 sm:p-6">
            <StatusTimeline order={order} />
          </section>
        )}

        {!stopped && unpaid && order.payment.method === 'upi' && <UpiPay order={order} settings={settings} />}
        {!stopped && unpaid && order.payment.method === 'cod' && (
          <p className="flex items-center gap-3 rounded-3xl bg-sunrise-wash p-5 font-semibold">
            <Icon name="rupee" className="h-6 w-6" />
            {t('order.codDue', { amount: formatINR(order.total) })}
          </p>
        )}

        <section className="surface p-5" aria-labelledby="items-title">
          <h2 id="items-title" className="text-xl">
            {t('order.items')}
          </h2>
          <div className="mt-2">
            <OrderItems order={order} local={local} />
          </div>
          <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-furrow pt-3">
            <span className="font-semibold">{t('cart.total')}</span>
            <Price paise={order.total} className="font-display text-2xl" />
          </div>
        </section>

        <section className="surface p-5">
          <h2 className="text-xl">{t('order.deliverTo')}</h2>
          {contact ? (
            <p className="mt-2">
              <span className="font-semibold">{contact.name}</span>
              <br />
              <span className="text-soil-soft">{[contact.landmark, contact.addressLine].filter(Boolean).join(', ')}</span>
            </p>
          ) : (
            <p className="mt-2 flex items-center gap-2 text-sm text-leaf-deep">
              <Icon name="shield" className="h-5 w-5" />
              {t('order.erased')}
            </p>
          )}
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <a href={`tel:+${settings.shopPhone.replace(/\D/g, '')}`} className="btn-quiet">
            <Icon name="phone" className="h-5 w-5" />
            {t('order.call')}
          </a>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-quiet">
            <Icon name="chat" className="h-5 w-5" />
            {t('order.whatsapp')}
          </a>
        </div>

        {order.status === 'placed' && (
          <button type="button" className="btn-danger" onClick={() => setConfirmCancel(true)}>
            {t('order.cancel')}
          </button>
        )}
      </div>

      <Confirm
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title={t('order.cancelConfirm')}
        body={t('order.cancelBody')}
        confirmLabel={t('order.cancelYes')}
        danger
        onConfirm={async () => {
          const r = await cancelOrderByBuyer(db, user.uid, order.id);
          toast(r.ok ? t('order.hint.cancelled') : t('order.hint.accepted'), { tone: r.ok ? 'neutral' : 'bad' });
        }}
      />
    </div>
  );
}
