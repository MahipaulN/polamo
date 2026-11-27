import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '../i18n/index.js';
import { Sheet } from './ui.jsx';

describe('Sheet focus', () => {
  it('focuses the field marked data-autofocus, not the close button', async () => {
    render(
      <Sheet open onClose={() => {}} title="Sign in">
        <input aria-label="Name" data-autofocus />
      </Sheet>,
    );
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus());
  });

  it('keeps focus where the user is when the page behind re-renders', async () => {
    const { rerender } = render(
      <Sheet open onClose={() => {}} title="Sign in">
        <input aria-label="Name" data-autofocus />
        <button type="button">Plus</button>
      </Sheet>,
    );
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus());
    screen.getByRole('button', { name: 'Plus' }).focus();
    rerender(
      <Sheet open onClose={() => {}} title="Sign in">
        <input aria-label="Name" data-autofocus />
        <button type="button">Plus</button>
      </Sheet>,
    );
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByRole('button', { name: 'Plus' })).toHaveFocus();
  });

  it('falls back to the first field when nothing is marked', async () => {
    render(
      <Sheet open onClose={() => {}} title="Edit">
        <input aria-label="First" />
      </Sheet>,
    );
    await waitFor(() => expect(screen.getByLabelText('First')).toHaveFocus());
  });
});
