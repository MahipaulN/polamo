import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon.jsx';
import { Confirm, useToast } from '../../components/ui.jsx';
import { GoogleButton } from '../auth/SignInSheet.jsx';
import SignInSheet from '../auth/SignInSheet.jsx';
import { LANGS } from '../../i18n/index.js';
import { session, useUser } from '../../lib/session.js';
import { addressStore } from '../../lib/address.js';
import { db } from '../../lib/store/index.js';
import { useInstallPrompt, useTheme } from '../../lib/hooks.js';

function Row({ icon, title, children }) {
  return (
    <section className="surface p-5">
      <h2 className="flex items-center gap-2 font-sans text-base font-bold">
        <Icon name={icon} className="h-5 w-5" />
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const user = useUser();
  const [theme, setTheme] = useTheme();
  const install = useInstallPrompt();
  const [address, setAddress] = useState(() => addressStore.get());
  const [signIn, setSignIn] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="mx-auto grid max-w-2xl gap-4 px-4 pb-16 pt-6">
      <h1 className="text-3xl sm:text-4xl">{t('profile.title')}</h1>

      <section className="surface flex items-center gap-4 p-5">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-leaf font-display text-2xl text-onleaf">
          {user ? user.name.slice(0, 1).toUpperCase() : <Icon name="user" />}
        </span>
        <div className="flex-1">
          {user ? <p className="font-semibold">{t('profile.signedInAs', { name: user.name })}</p> : <p className="text-soil-soft">{t('profile.notSignedIn')}</p>}
        </div>
        {user ? (
          <button type="button" className="btn-quiet min-h-[2.5rem]" onClick={() => session.signOut()}>
            {t('profile.signOut')}
          </button>
        ) : null}
      </section>
      {!user && <GoogleButton label={t('checkout.signIn')} onClick={() => setSignIn(true)} />}

      <Row icon="globe" title={t('profile.language')}>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('profile.language')}>
          {LANGS.map((l) => (
            <button key={l.code} type="button" lang={l.code} className="chip justify-center" aria-pressed={i18n.language === l.code} onClick={() => i18n.changeLanguage(l.code)}>
              {l.label}
            </button>
          ))}
        </div>
      </Row>

      <Row icon={theme === 'dark' ? 'moon' : 'sun'} title={t('profile.theme')}>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('profile.theme')}>
          {['system', 'light', 'dark'].map((m) => (
            <button key={m} type="button" className="chip justify-center" aria-pressed={theme === m} onClick={() => setTheme(m)}>
              {t(`profile.theme${m[0].toUpperCase()}${m.slice(1)}`)}
            </button>
          ))}
        </div>
      </Row>

      <Row icon="pin" title={t('profile.address')}>
        {address ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              <span className="font-semibold">{address.name}</span> — {address.landmark}
            </p>
            <button
              type="button"
              className="btn-danger min-h-[2.5rem] text-sm"
              onClick={() => {
                addressStore.forget();
                setAddress(null);
                toast(t('profile.forgotten'));
              }}
            >
              {t('profile.forget')}
            </button>
          </div>
        ) : (
          <p className="text-sm text-soil-soft">{t('profile.noAddress')}</p>
        )}
      </Row>

      {install && (
        <Row icon="install" title={t('profile.install')}>
          <p className="text-sm text-soil-soft">{t('profile.installHint')}</p>
          <button type="button" className="btn-sun mt-3" onClick={install}>
            <Icon name="install" className="h-5 w-5" />
            {t('profile.install')}
          </button>
        </Row>
      )}

      <div className="grid gap-2 pt-2">
        <Link to="/privacy" className="btn-ghost justify-start">
          <Icon name="shield" className="h-5 w-5" />
          {t('profile.privacy')}
        </Link>
        <Link to="/admin" className="btn-ghost justify-start">
          <Icon name="lock" className="h-5 w-5" />
          {t('profile.admin')}
        </Link>
        {user && (
          <button type="button" className="btn-ghost justify-start text-clay" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" className="h-5 w-5" />
            {t('profile.delete')}
          </button>
        )}
      </div>

      <SignInSheet open={signIn} onClose={() => setSignIn(false)} />
      <Confirm
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t('profile.delete')}
        body={t('profile.deleteConfirm')}
        confirmLabel={t('profile.deleteYes')}
        danger
        onConfirm={() => {
          session.deleteAccount(db);
          setAddress(null);
          toast(t('profile.deleted'));
        }}
      />
    </div>
  );
}
