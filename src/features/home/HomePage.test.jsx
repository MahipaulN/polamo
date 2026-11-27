import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../../i18n/index.js';
import { db, ready } from '../../lib/store/index.js';
import { seedState } from '../../lib/store/seed.js';
import { ToastProvider } from '../../components/ui.jsx';

const initScenes = vi.fn(async () => () => {});
vi.mock('./scenes.js', () => ({ initScenes: (...a) => initScenes(...a) }));

let lessMotion = true;
vi.mock('../../lib/hooks.js', async (orig) => ({ ...(await orig()), useReducedMotion: () => lessMotion }));

const { default: HomePage } = await import('./HomePage.jsx');

const show = () =>
  render(
    <ToastProvider>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </ToastProvider>,
  );

function mockPosition(offsetKm) {
  const base = db.read().settings.base;
  navigator.geolocation = {
    getCurrentPosition: (ok) => ok({ coords: { latitude: base.lat + offsetKm / 111.2 / 1.3, longitude: base.lng } }),
  };
}

describe('HomePage', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    await ready;
    await db.reset(seedState(new Date()));
    initScenes.mockClear();
  });

  it('tells the ₹2 story with all three prices', () => {
    show();
    expect(screen.getByRole('heading', { name: 'Where the ₹2 goes' })).toBeInTheDocument();
    for (const p of ['₹6', '₹10', '₹8']) expect(screen.getAllByText(p).length).toBeGreaterThan(0);
  });

  it('skips scroll animation when the visitor prefers less motion', () => {
    lessMotion = true;
    show();
    expect(initScenes).not.toHaveBeenCalled();
  });

  it('runs the scroll scene otherwise', () => {
    lessMotion = false;
    show();
    expect(initScenes).toHaveBeenCalledTimes(1);
    lessMotion = true;
  });

  it('confirms delivery inside 10 km and says the minimum', async () => {
    mockPosition(5);
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Check my area' }));
    expect(screen.getByText(/Yes, we deliver to you\. You're about 5 km away, so delivery is free on orders from ₹400\./)).toBeInTheDocument();
  });

  it('says not yet beyond 10 km', async () => {
    mockPosition(12);
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Check my area' }));
    expect(screen.getByText(/Not yet\. You're about 12 km away/)).toBeInTheDocument();
  });
});
