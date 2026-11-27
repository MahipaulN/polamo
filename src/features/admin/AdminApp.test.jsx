import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import i18n from '../../i18n/index.js';
import { db, ready } from '../../lib/store/index.js';
import { seedState } from '../../lib/store/seed.js';
import { adminGate } from '../../lib/session.js';
import * as api from '../../lib/store/api.js';
import { ToastProvider } from '../../components/ui.jsx';
import AdminApp from './AdminApp.jsx';

const show = (path = '/admin') =>
  render(
    <ToastProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );

let orderId;
async function placeOne(payment = 'cod') {
  const s = db.read();
  const eggs = s.products.find((p) => p.id === 'eggs-desi-dozen');
  const r = await api.placeOrder(db, 'buyer-1', {
    clientOrderId: crypto.randomUUID(),
    items: [{ productId: eggs.id, qty: 2, expectedPricePaise: eggs.price }],
    payment,
    contact: { name: 'Asha', lat: s.settings.base.lat + 0.01, lng: s.settings.base.lng, landmark: 'Blue gate', addressLine: '' },
  });
  orderId = r.orderId;
  return r;
}

describe('Admin', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    const s = seedState(new Date());
    s.settings.openFrom = '00:00';
    s.settings.cutoff = '23:59';
    await ready;
    await db.reset(s);
    sessionStorage.clear();
  });

  it('stays locked until the right PIN is entered', async () => {
    const user = userEvent.setup();
    show();
    await user.type(screen.getByLabelText('PIN'), '9999');
    await user.click(screen.getByRole('button', { name: 'Open admin' }));
    expect(screen.getByText("That PIN didn't match. Try again.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText('PIN'));
    await user.type(screen.getByLabelText('PIN'), '1234');
    await user.click(screen.getByRole('button', { name: 'Open admin' }));
    expect(await screen.findByRole('heading', { name: 'Today', level: 1 })).toBeInTheDocument();
  });

  it('shows the buyer name only when asked, and erases it on delivery', async () => {
    const user = userEvent.setup();
    adminGate.unlock('1234', db.read().settings);
    const { number } = await placeOne('cod');
    show('/admin/orders');
    const card = await screen.findByRole('article', { name: `Order #${number}` });
    expect(within(card).queryByText('Asha')).toBeNull();
    await user.click(within(card).getByRole('button', { name: 'Show name and landmark' }));
    expect(within(card).getByText('Asha')).toBeInTheDocument();

    for (const step of ['Accept order', 'Mark packed', 'Out for delivery', 'Mark delivered']) {
      await user.click(await within(card).findByRole('button', { name: step }));
    }
    await waitFor(() => expect(db.read().orders.find((x) => x.id === orderId).status).toBe('delivered'));
    const o = db.read().orders.find((x) => x.id === orderId);
    expect(o.payment.status).toBe('paid');
    expect(db.read().contacts[orderId]).toBeUndefined();
    await user.click(screen.getByRole('button', { name: 'Done' }));
    const doneCard = await screen.findByRole('article', { name: `Order #${number}` });
    expect(within(doneCard).getByText('Personal details erased')).toBeInTheDocument();
  });

  it('asks before rejecting and puts the stock back', async () => {
    const user = userEvent.setup();
    adminGate.unlock('1234', db.read().settings);
    const before = db.read().products.find((p) => p.id === 'eggs-desi-dozen').stock;
    const { number } = await placeOne();
    show('/admin/orders');
    const card = await screen.findByRole('article', { name: `Order #${number}` });
    await user.click(within(card).getByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(db.read().orders.find((x) => x.id === orderId).status).toBe('rejected'));
    expect(db.read().products.find((p) => p.id === 'eggs-desi-dozen').stock).toBe(before);
  });

  it('summarises earnings for today', async () => {
    adminGate.unlock('1234', db.read().settings);
    await placeOne('upi');
    for (let i = 0; i < 4; i++) await api.advanceOrder(db, orderId);
    await api.markPaid(db, orderId);
    show('/admin/earnings');
    const revenue = await screen.findByText('Delivered value');
    expect(revenue.closest('div')).toHaveTextContent('₹192');
  });
});
