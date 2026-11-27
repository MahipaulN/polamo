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

  it('falls back to the first field when nothing is marked', async () => {
    render(
      <Sheet open onClose={() => {}} title="Edit">
        <input aria-label="First" />
      </Sheet>,
    );
    await waitFor(() => expect(screen.getByLabelText('First')).toHaveFocus());
  });
});
