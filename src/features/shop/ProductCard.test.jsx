import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../i18n/index.js';
import ProductCard from './ProductCard.jsx';
import { cart } from '../../lib/hooks.js';

const now = new Date('2026-11-28T10:00:00Z');
const base = {
  id: 'eggs-desi-dozen', categoryId: 'eggs', art: 'egg', unit: 'dozen',
  name: { en: 'Country eggs', kn: 'ನಾಟಿ ಮೊಟ್ಟೆ' }, price: 9600, compareAtPrice: 12000,
  stock: 10, restockedAt: '2026-11-28T01:00:00Z', active: true,
};

describe('ProductCard', () => {
  beforeEach(async () => {
    cart.clear();
    await i18n.changeLanguage('en');
  });

  it('shows price per unit and the saving against the shop price', () => {
    render(<ProductCard product={base} now={now} onOpen={() => {}} />);
    expect(screen.getByText('₹96')).toBeInTheDocument();
    expect(screen.getByText('per dozen')).toBeInTheDocument();
    expect(screen.getByText('You save ₹24')).toBeInTheDocument();
    expect(screen.getByText('Fresh today')).toBeInTheDocument();
  });

  it('marks sold out and disables adding', () => {
    render(<ProductCard product={{ ...base, stock: 0 }} now={now} onOpen={() => {}} />);
    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add/i })).toBeDisabled();
  });

  it('warns when only a few are left', () => {
    render(<ProductCard product={{ ...base, stock: 3 }} now={now} onOpen={() => {}} />);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });

  it('adds to the cart and turns into a stepper', async () => {
    render(<ProductCard product={base} now={now} onOpen={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add Country eggs' }));
    expect(cart.qtyOf(base.id)).toBe(1);
    expect(screen.getByRole('group', { name: 'Quantity of Country eggs' })).toBeInTheDocument();
  });

  it('uses the Kannada name and falls back to English', async () => {
    await i18n.changeLanguage('kn');
    const { rerender } = render(<ProductCard product={base} now={now} onOpen={() => {}} />);
    expect(screen.getByText('ನಾಟಿ ಮೊಟ್ಟೆ')).toBeInTheDocument();
    rerender(<ProductCard product={{ ...base, name: { en: 'Farm eggs' } }} now={now} onOpen={() => {}} />);
    expect(screen.getByText('Farm eggs')).toBeInTheDocument();
  });
});
