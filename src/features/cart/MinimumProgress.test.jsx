import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import i18n from '../../i18n/index.js';
import MinimumProgress from './MinimumProgress.jsx';
import { DEFAULT_RULES } from '../../lib/rules/delivery.js';

describe('MinimumProgress', () => {
  beforeAll(() => i18n.changeLanguage('en'));

  it('tells a near buyer how much more unlocks free delivery', () => {
    render(<MinimumProgress subtotalPaise={4000} distanceKm={2} rules={DEFAULT_RULES} />);
    expect(screen.getByText('Add ₹60 more for free delivery')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
  });

  it('uses the ₹400 minimum past 3 km', () => {
    render(<MinimumProgress subtotalPaise={30000} distanceKm={6.2} rules={DEFAULT_RULES} />);
    expect(screen.getByText('Add ₹100 more for free delivery')).toBeInTheDocument();
  });

  it('celebrates once the minimum is met', () => {
    render(<MinimumProgress subtotalPaise={10000} distanceKm={2} rules={DEFAULT_RULES} />);
    expect(screen.getByText('Free delivery unlocked')).toBeInTheDocument();
  });

  it('explains both thresholds when the distance is unknown', () => {
    render(<MinimumProgress subtotalPaise={5000} distanceKm={null} rules={DEFAULT_RULES} />);
    expect(screen.getByText('Free delivery from ₹100 within 3 km, or ₹400 up to 10 km.')).toBeInTheDocument();
    expect(screen.getByText('Add ₹50 more for free delivery')).toBeInTheDocument();
  });

  it('says plainly when the address is too far', () => {
    render(<MinimumProgress subtotalPaise={50000} distanceKm={12} rules={DEFAULT_RULES} />);
    expect(screen.getByText(/more than 10 km away/)).toBeInTheDocument();
  });
});
