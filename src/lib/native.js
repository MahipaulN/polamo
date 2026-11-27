// Native (Android app) helpers. In the browser these are no-ops.
// Google sign-in in the app uses Android's own account picker (Credential Manager)
// through @capgo/capacitor-social-login, because Google blocks its web sign-in
// inside app WebViews. Google Cloud needs an *Android* OAuth client for package
// com.polamo.app with the release key's SHA-1 (see README), plus the web client ID.
import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

let initialised = null;
const loadPlugin = async () => (await import('@capgo/capacitor-social-login')).SocialLogin;

export function resetNativeForTests() {
  initialised = null;
}

export async function nativeGoogleLogin(webClientId, { plugin } = {}) {
  const SocialLogin = plugin ?? (await loadPlugin());
  if (initialised !== webClientId) {
    await SocialLogin.initialize({ google: { webClientId, mode: 'online' } });
    initialised = webClientId;
  }
  // No custom scopes: those need MainActivity changes; the defaults give an ID token.
  const res = await SocialLogin.login({ provider: 'google', options: { filterByAuthorizedAccounts: false } });
  const idToken = res?.result?.idToken;
  if (!idToken) throw new Error('no_id_token');
  return idToken;
}

export async function nativeGoogleLogout({ plugin } = {}) {
  const SocialLogin = plugin ?? (await loadPlugin());
  await SocialLogin.logout({ provider: 'google' });
}
