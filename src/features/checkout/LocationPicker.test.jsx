import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../i18n/index.js';
import L from 'leaflet';
import LocationPicker from './LocationPicker.jsx';

// jsdom has no SVG geometry, so Leaflet thinks SVG is unsupported; every real browser has it.
L.Browser.svg = true;

describe('LocationPicker', () => {
  it('lets a keyboard user drop the pin at the centre of the map', async () => {
    await i18n.changeLanguage('en');
    const onChange = vi.fn();
    const base = { lat: 12.9716, lng: 77.5946 };
    render(<LocationPicker base={base} value={null} onChange={onChange} />);
    const btn = screen.getByRole('button', { name: 'Put the pin at the map centre' });
    btn.focus();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    const p = onChange.mock.calls[0][0];
    expect(p.lat).toBeCloseTo(base.lat, 3);
    expect(p.lng).toBeCloseTo(base.lng, 3);
  });
});
