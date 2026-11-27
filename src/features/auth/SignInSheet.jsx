import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sheet } from '../../components/ui.jsx';
import { session } from '../../lib/session.js';

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function GoogleButton({ onClick, label }) {
  return (
    <button type="button" onClick={onClick} className="btn w-full border border-furrow bg-white text-[#1f1f1f] shadow-sm hover:bg-[#f6f6f6]">
      <GoogleG />
      {label}
    </button>
  );
}

export default function SignInSheet({ open, onClose, onSignedIn }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const user = session.signIn(name);
    onSignedIn?.(user);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('auth.title')}>
      <form onSubmit={submit} className="grid gap-4">
        <p className="rounded-2xl bg-sky-wash p-3 text-sm text-sky">{t('auth.demo')}</p>
        <div>
          <label htmlFor="signin-name" className="label">
            {t('auth.name')}
          </label>
          <input id="signin-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={40} data-autofocus />
        </div>
        <button type="submit" className="btn-primary" disabled={!name.trim()}>
          {t('auth.continue')}
        </button>
      </form>
    </Sheet>
  );
}
