import { describe, it, expect, vi, beforeEach } from 'vitest';
import { nativeGoogleLogin, nativeGoogleLogout, resetNativeForTests } from './native.js';

const CLIENT = '1234-abc.apps.googleusercontent.com';

function fakePlugin(result = { provider: 'google', result: { idToken: 'header.payload.sig', profile: { givenName: 'Ravi' } } }) {
  return {
    initialize: vi.fn(async () => {}),
    login: vi.fn(async () => result),
    logout: vi.fn(async () => {}),
  };
}

describe('nativeGoogleLogin', () => {
  beforeEach(() => resetNativeForTests());

  it('initialises once with the web client ID and asks only for the default Google data', async () => {
    const plugin = fakePlugin();
    await nativeGoogleLogin(CLIENT, { plugin });
    await nativeGoogleLogin(CLIENT, { plugin });
    expect(plugin.initialize).toHaveBeenCalledTimes(1);
    expect(plugin.initialize).toHaveBeenCalledWith({ google: { webClientId: CLIENT, mode: 'online' } });
    const [{ provider, options }] = plugin.login.mock.calls[0];
    expect(provider).toBe('google');
    expect(options.scopes).toBeUndefined(); // custom scopes would need MainActivity changes
    expect(options.filterByAuthorizedAccounts).toBe(false); // first-time users see their accounts
  });

  it('returns Google’s ID token', async () => {
    await expect(nativeGoogleLogin(CLIENT, { plugin: fakePlugin() })).resolves.toBe('header.payload.sig');
  });

  it('fails clearly when Google returns no ID token', async () => {
    const plugin = fakePlugin({ provider: 'google', result: { idToken: null } });
    await expect(nativeGoogleLogin(CLIENT, { plugin })).rejects.toThrow('no_id_token');
  });
});

describe('nativeGoogleLogout', () => {
  beforeEach(() => resetNativeForTests());
  it('signs out of Google in the app', async () => {
    const plugin = fakePlugin();
    await nativeGoogleLogout({ plugin });
    expect(plugin.logout).toHaveBeenCalledWith({ provider: 'google' });
  });
});
