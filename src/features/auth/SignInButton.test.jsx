import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const nativeState = vi.hoisted(() => ({ native: false, login: vi.fn() }));
vi.mock('../../lib/native.js', () => ({
  isNative: () => nativeState.native,
  nativeGoogleLogin: (...a) => nativeState.login(...a),
  nativeGoogleLogout: async () => {},
}));
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../i18n/index.js';
import { session } from '../../lib/session.js';
import { ToastProvider } from '../../components/ui.jsx';
import SignInButton, { resetGoogleForTests } from './SignInButton.jsx';

const CLIENT = '1234-abc.apps.googleusercontent.com';

const b64url = (obj) => {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const credential = (claims = {}) => {
  const now = Math.floor(Date.now() / 1000);
  return [b64url({ alg: 'RS256' }), b64url({ iss: 'https://accounts.google.com', aud: CLIENT, sub: '42', given_name: 'Ravi', exp: now + 3600, iat: now, ...claims }), 'sig'].join('.');
};

let initialize;
let renderButton;
function mockGoogle() {
  initialize = vi.fn();
  renderButton = vi.fn((el) => {
    const b = document.createElement('div');
    b.setAttribute('role', 'button');
    b.textContent = 'Google button';
    el.appendChild(b);
  });
  window.google = { accounts: { id: { initialize, renderButton, disableAutoSelect: vi.fn(), cancel: vi.fn() } } };
}

const show = (props) =>
  render(
    <ToastProvider>
      <SignInButton {...props} />
    </ToastProvider>,
  );

describe('SignInButton with a Google client ID', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    session.signOut();
    resetGoogleForTests();
    mockGoogle();
  });

  it('renders Google’s own button in the current language', async () => {
    show({ clientId: CLIENT });
    await waitFor(() => expect(renderButton).toHaveBeenCalled());
    expect(initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: CLIENT, auto_select: false, callback: expect.any(Function) }));
    const [, opts] = renderButton.mock.calls[0];
    expect(opts).toMatchObject({ text: 'continue_with', shape: 'pill', size: 'large', locale: 'en' });
    expect(screen.getByText('Google button')).toBeInTheDocument();
  });

  it('switches the button language with the app', async () => {
    await i18n.changeLanguage('kn');
    show({ clientId: CLIENT });
    await waitFor(() => expect(renderButton).toHaveBeenCalled());
    expect(renderButton.mock.calls.at(-1)[1].locale).toBe('kn');
  });

  it('signs the person in when Google returns a valid token', async () => {
    const onSignedIn = vi.fn();
    show({ clientId: CLIENT, onSignedIn });
    await waitFor(() => expect(initialize).toHaveBeenCalled());
    const { callback } = initialize.mock.calls[0][0];
    act(() => callback({ credential: credential() }));
    expect(session.user()).toMatchObject({ uid: 'google:42', name: 'Ravi', provider: 'google' });
    expect(onSignedIn).toHaveBeenCalledWith(expect.objectContaining({ uid: 'google:42' }));
  });

  it('explains when Google’s token is not for this app', async () => {
    show({ clientId: CLIENT });
    await waitFor(() => expect(initialize).toHaveBeenCalled());
    const { callback } = initialize.mock.calls[0][0];
    act(() => callback({ credential: credential({ aud: 'other-app' }) }));
    expect(session.user()).toBeNull();
    expect(await screen.findByText("Google sign-in didn't work. Please try again.")).toBeInTheDocument();
  });

  it('says so when Google can’t be reached', async () => {
    delete window.google;
    show({ clientId: CLIENT, loader: () => Promise.reject(new Error('offline')) });
    expect(await screen.findByText("Couldn't reach Google. Check your connection and try again.")).toBeInTheDocument();
  });
});

describe('SignInButton inside the Android app', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    session.signOut();
    nativeState.native = true;
    nativeState.login.mockReset();
  });
  afterEach(() => {
    nativeState.native = false;
  });

  it('uses Google’s native account picker and signs the person in', async () => {
    const user = userEvent.setup();
    nativeState.login.mockResolvedValue(credential());
    const onSignedIn = vi.fn();
    show({ clientId: CLIENT, onSignedIn });
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    await waitFor(() => expect(session.user()).toMatchObject({ uid: 'google:42', provider: 'google' }));
    expect(nativeState.login).toHaveBeenCalledWith(CLIENT);
    expect(onSignedIn).toHaveBeenCalled();
  });

  it('says so when Google sign-in fails', async () => {
    const user = userEvent.setup();
    nativeState.login.mockRejectedValue(new Error('NoCredentialException'));
    show({ clientId: CLIENT });
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    expect(await screen.findByText("Google sign-in didn't work. Please try again.")).toBeInTheDocument();
    expect(session.user()).toBeNull();
  });

  it('stays quiet when the person closes the picker', async () => {
    const user = userEvent.setup();
    nativeState.login.mockRejectedValue(new Error('User cancelled the selector'));
    show({ clientId: CLIENT });
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByText("Google sign-in didn't work. Please try again.")).toBeNull();
  });
});

describe('SignInButton without a client ID', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    session.signOut();
  });

  it('falls back to the demo sign-in', async () => {
    const user = userEvent.setup();
    show({ clientId: '' });
    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
    await user.type(await screen.findByLabelText('Name'), 'Meena');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(session.user()).toMatchObject({ name: 'Meena', provider: 'demo' });
  });
});
