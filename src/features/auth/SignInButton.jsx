import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../components/ui.jsx';
import SignInSheet, { GoogleButton } from './SignInSheet.jsx';
import { session } from '../../lib/session.js';
import { googleClientId, loadGoogleScript } from '../../lib/google.js';
import { isNative, nativeGoogleLogin } from '../../lib/native.js';

// Google Identity Services may be initialised once per page; every mounted
// button listens to the same callback.
let initialisedFor = null;
const listeners = new Set();

export function resetGoogleForTests() {
  initialisedFor = null;
  listeners.clear();
}

function ensureInit(google, clientId) {
  if (initialisedFor === clientId) return;
  google.accounts.id.initialize({
    client_id: clientId,
    callback: (response) => listeners.forEach((fn) => fn(response)),
    auto_select: false,
    cancel_on_tap_outside: true,
    context: 'signin',
    ux_mode: 'popup',
    itp_support: true,
  });
  initialisedFor = clientId;
}

const isDark = () => {
  const forced = document.documentElement.dataset.theme;
  if (forced) return forced === 'dark';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
};

function DemoSignIn({ onSignedIn }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <GoogleButton label={t('checkout.signIn')} onClick={() => setOpen(true)} />
      <SignInSheet open={open} onClose={() => setOpen(false)} onSignedIn={onSignedIn} />
    </>
  );
}

function GoogleSignIn({ clientId, onSignedIn, loader }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const box = useRef(null);
  const [failed, setFailed] = useState(false);
  const done = useRef(onSignedIn);
  done.current = onSignedIn;

  // Handle Google's answer.
  useEffect(() => {
    const onCredential = (response) => {
      const r = session.signInWithGoogle(response?.credential, { clientId });
      if (r.ok) done.current?.(r.user);
      else toast(t('auth.googleFailed'), { tone: 'bad' });
    };
    listeners.add(onCredential);
    return () => listeners.delete(onCredential);
  }, [clientId, toast, t]);

  // Draw Google's button, again whenever the language changes.
  useEffect(() => {
    let live = true;
    setFailed(false);
    loader()
      .then((google) => {
        if (!live || !box.current) return;
        ensureInit(google, clientId);
        box.current.innerHTML = '';
        google.accounts.id.renderButton(box.current, {
          type: 'standard',
          theme: isDark() ? 'filled_black' : 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'left',
          width: Math.max(200, Math.min(400, Math.round(box.current.offsetWidth || 320))),
          locale: i18n.language,
        });
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [clientId, loader, i18n.language]);

  return (
    <div>
      <div ref={box} className="flex min-h-[44px] w-full justify-center" />
      {failed && (
        <p className="mt-2 text-sm font-medium text-clay" role="alert">
          {t('auth.googleOffline')}
        </p>
      )}
    </div>
  );
}

// Inside the Android app: Android's own Google account picker.
function NativeGoogleSignIn({ clientId, onSignedIn }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const signIn = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const token = await nativeGoogleLogin(clientId);
      const r = session.signInWithGoogle(token, { clientId });
      if (r.ok) onSignedIn?.(r.user);
      else toast(t('auth.googleFailed'), { tone: 'bad' });
    } catch (e) {
      // Closing the picker is not an error worth a message.
      if (!/cancel/i.test(String(e?.message ?? e))) toast(t('auth.googleFailed'), { tone: 'bad' });
    } finally {
      setBusy(false);
    }
  };
  return <GoogleButton label={t('checkout.signIn')} onClick={signIn} />;
}

export default function SignInButton({ clientId = googleClientId(), onSignedIn, loader = loadGoogleScript }) {
  if (!clientId) return <DemoSignIn onSignedIn={onSignedIn} />;
  if (isNative()) return <NativeGoogleSignIn clientId={clientId} onSignedIn={onSignedIn} />;
  return <GoogleSignIn clientId={clientId} onSignedIn={onSignedIn} loader={loader} />;
}
