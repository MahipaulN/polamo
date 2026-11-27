import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import i18n from '../../i18n/index.js';
import { db, ready } from '../../lib/store/index.js';
import { seedState } from '../../lib/store/seed.js';
import { session } from '../../lib/session.js';
import * as api from '../../lib/store/api.js';
import { ToastProvider } from '../../components/ui.jsx';
import OrderPage from './OrderPage.jsx';

let user;
let orderId;
let number;

function show(id = orderId) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[`/orders/${id}`]}>
        <Routes>
          <Route path="/orders/:id" element={<OrderPage />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

async function place(payment = 'upi') {
  const s = db.read();
  const eggs = s.products.find((p) => p.id === 'eggs-desi-dozen');
  const r = await api.placeOrder(db, user.uid, {
    clientOrderId: crypto.randomUUID(),
    items: [{ productId: eggs.id, qty: 3, expectedPricePaise: eggs.price }],
    payment,
    contact: { name: 'Asha', lat: s.settings.base.lat + 0.01, lng: s.settings.base.lng, landmark: 'Blue gate', addressLine: '' },
  });
  orderId = r.orderId;
  number = r.number;
}

describe('OrderPage', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    const s = seedState(new Date());
    s.settings.openFrom = '00:00';
    s.settings.cutoff = '23:59';
    await ready;
    await db.reset(s);
    user = session.signIn('Asha');
    await place();
  });

  it('offers a UPI link carrying only payee, amount and order number', () => {
    show();
    const link = screen.getByRole('link', { name: 'Pay with a UPI app' });
    expect(link).toHaveAttribute('href', `upi://pay?pa=polamo%40ybl&pn=Polamo%20Farm%20Fresh&am=288.00&cu=INR&tn=Polamo%20%23${number}`);
  });

  it('opens WhatsApp with just the order number', () => {
    show();
    const wa = screen.getByRole('link', { name: 'WhatsApp Polamo' });
    expect(wa.getAttribute('href')).toBe(`https://wa.me/919000000000?text=${encodeURIComponent(`Polamo order #${number}`)}`);
  });

  it('lets the buyer cancel only while the order is new', async () => {
    const { unmount } = show();
    expect(screen.getByRole('button', { name: 'Cancel order' })).toBeInTheDocument();
    unmount();
    await api.advanceOrder(db, orderId);
    show();
    expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull();
  });

  it('shows the latest message from Polamo', async () => {
    await api.advanceOrder(db, orderId);
    await api.sendQuickMsg(db, orderId, 'at_gate');
    show();
    expect(screen.getByText("I'm at your gate")).toBeInTheDocument();
  });

  it('hides payment once paid and confirms the erase after delivery', async () => {
    for (let i = 0; i < 4; i++) await api.advanceOrder(db, orderId);
    await api.markPaid(db, orderId);
    show();
    expect(screen.queryByRole('link', { name: 'Pay with a UPI app' })).toBeNull();
    expect(screen.getByText('Your name and location have been erased from this order.')).toBeInTheDocument();
  });

  it("does not show someone else's order", () => {
    session.signIn('Ravi');
    show();
    expect(screen.getByText("We couldn't find that order on this phone.")).toBeInTheDocument();
  });
});
