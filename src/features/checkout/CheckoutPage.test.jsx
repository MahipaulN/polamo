import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useParams } from 'react-router-dom';
import i18n from '../../i18n/index.js';
import { db, ready } from '../../lib/store/index.js';
import { seedState } from '../../lib/store/seed.js';
import { cart } from '../../lib/hooks.js';
import { session } from '../../lib/session.js';
import { ToastProvider } from '../../components/ui.jsx';
import CheckoutPage from './CheckoutPage.jsx';

vi.mock('./LocationPicker.jsx', () => ({
  default: ({ onChange, base }) => (
    <button type="button" onClick={() => onChange({ lat: base.lat + 0.01, lng: base.lng })}>
      test-drop-pin
    </button>
  ),
}));

function OrderLanding() {
  const { id } = useParams();
  return <p>landed on order {id}</p>;
}

function renderCheckout() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/checkout']}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:id" element={<OrderLanding />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

const eggs = () => db.read().products.find((p) => p.id === 'eggs-desi-dozen');

async function fillForm(user) {
  await user.click(await screen.findByText('test-drop-pin'));
  await user.type(screen.getByLabelText('Landmark'), 'Blue gate');
}

describe('CheckoutPage', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    const s = seedState(new Date());
    s.settings.openFrom = '00:00';
    s.settings.cutoff = '23:59';
    await ready;
    await db.reset(s);
    cart.clear();
    session.signIn('Asha');
    cart.add(eggs());
    cart.add(eggs());
  });

  it('states the privacy promise and never asks for a phone number', () => {
    renderCheckout();
    expect(screen.getByText("📍 Your location is used only to deliver this order. Only Polamo sees it, and it's erased on delivery.")).toBeInTheDocument();
    expect(document.querySelector('input[type="tel"], input[name*="phone" i], input[autocomplete="tel"]')).toBeNull();
    expect(screen.queryByLabelText(/phone number|mobile/i)).toBeNull();
    expect(screen.queryByRole('textbox', { name: /phone/i })).toBeNull();
  });

  it('keeps Place order disabled until there is a pin and a landmark', async () => {
    const user = userEvent.setup();
    renderCheckout();
    const place = screen.getByRole('button', { name: /place order/i });
    expect(place).toBeDisabled();
    await fillForm(user);
    expect(place).toBeEnabled();
  });

  it('blocks an order below the minimum and says how much to add', async () => {
    const user = userEvent.setup();
    cart.clear();
    cart.add(db.read().products.find((p) => p.id === 'coconut-tender'));
    renderCheckout();
    await fillForm(user);
    expect(screen.getByRole('button', { name: /place order/i })).toBeDisabled();
    expect(screen.getByText('Add ₹55 more to place this order.')).toBeInTheDocument();
  });

  it('places exactly one order on a double tap and opens it', async () => {
    const user = userEvent.setup();
    renderCheckout();
    await fillForm(user);
    await user.dblClick(screen.getByRole('button', { name: /place order/i }));
    expect(await screen.findByText(/landed on order/)).toBeInTheDocument();
    expect(db.read().orders).toHaveLength(1);
    expect(cart.get().lines).toEqual([]);
  });

  it('shows the new total when prices changed while shopping', async () => {
    const user = userEvent.setup();
    renderCheckout();
    await db.write((s) => {
      s.products.find((p) => p.id === 'eggs-desi-dozen').price = 10000;
    });
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: /place order/i }));
    expect(await screen.findByText(/Prices changed while you were shopping/)).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getAllByText('₹200').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Place order for ₹200' })).toBeEnabled();
    expect(db.read().orders).toHaveLength(0);
  });
});
