import { describe, it, expect, beforeEach, vi } from 'vitest';
import { decodeCredential, checkClaims, loadGoogleScript, GOOGLE_SCRIPT } from './google.js';
import { session } from './session.js';
import { addressStore } from './address.js';

const CLIENT = '1234-abc.apps.googleusercontent.com';
const NOW = new Date('2026-11-28T06:00:00Z');

const b64url = (obj) => {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const fakeCredential = (claims = {}) =>
  [
    b64url({ alg: 'RS256', kid: 'k1', typ: 'JWT' }),
    b64url({
      iss: 'https://accounts.google.com',
      aud: CLIENT,
      sub: '109876543210',
      email: 'asha@example.com',
      email_verified: true,
      name: 'ಆಶಾ ರಾವ್',
      given_name: 'ಆಶಾ',
      iat: Math.floor(NOW / 1000) - 60,
      exp: Math.floor(NOW / 1000) + 3600,
      ...claims,
    }),
    'signature',
  ].join('.');

describe('decodeCredential', () => {
  it('reads the claims, including names in Kannada', () => {
    const c = decodeCredential(fakeCredential());
    expect(c.sub).toBe('109876543210');
    expect(c.name).toBe('ಆಶಾ ರಾವ್');
  });
  it('returns null for something that is not a token', () => {
    expect(decodeCredential('not-a-jwt')).toBeNull();
    expect(decodeCredential('a.%%%.c')).toBeNull();
  });
});

describe('checkClaims', () => {
  const claims = (o) => decodeCredential(fakeCredential(o));
  it('accepts a fresh token issued by Google for this app', () => {
    expect(checkClaims(claims(), CLIENT, NOW)).toEqual({ ok: true });
  });
  it('accepts the short issuer form too', () => {
    expect(checkClaims(claims({ iss: 'accounts.google.com' }), CLIENT, NOW)).toEqual({ ok: true });
  });
  it('rejects a token meant for another app', () => {
    expect(checkClaims(claims({ aud: 'someone-else' }), CLIENT, NOW)).toEqual({ ok: false, reason: 'audience' });
  });
  it('rejects a token not issued by Google', () => {
    expect(checkClaims(claims({ iss: 'https://evil.example' }), CLIENT, NOW)).toEqual({ ok: false, reason: 'issuer' });
  });
  it('rejects an expired token', () => {
    expect(checkClaims(claims({ exp: Math.floor(NOW / 1000) - 1 }), CLIENT, NOW)).toEqual({ ok: false, reason: 'expired' });
  });
  it('rejects a token with no subject', () => {
    expect(checkClaims(claims({ sub: '' }), CLIENT, NOW)).toEqual({ ok: false, reason: 'subject' });
  });
});

describe('session.signInWithGoogle', () => {
  beforeEach(() => {
    session.signOut();
    delete window.google;
  });

  it('signs in with a stable id from Google and keeps only the first name', () => {
    const r = session.signInWithGoogle(fakeCredential(), { clientId: CLIENT, now: NOW });
    expect(r).toMatchObject({ ok: true, user: { uid: 'google:109876543210', name: 'ಆಶಾ', provider: 'google' } });
    expect(session.user()).toEqual(r.user);
  });

  it('never stores the email address or the token', () => {
    session.signInWithGoogle(fakeCredential(), { clientId: CLIENT, now: NOW });
    const everything = Object.keys(localStorage).map((k) => localStorage.getItem(k)).join(' ');
    expect(everything).not.toMatch(/asha@example\.com|signature|eyJ/);
  });

  it('refuses a bad token and stays signed out', () => {
    const r = session.signInWithGoogle(fakeCredential({ aud: 'other' }), { clientId: CLIENT, now: NOW });
    expect(r).toEqual({ ok: false, reason: 'audience' });
    expect(session.user()).toBeNull();
  });

  it('signing out stops Google from silently signing the next person in', () => {
    const disableAutoSelect = vi.fn();
    window.google = { accounts: { id: { disableAutoSelect } } };
    session.signInWithGoogle(fakeCredential(), { clientId: CLIENT, now: NOW });
    addressStore.set({ name: 'x', lat: 1, lng: 1, landmark: 'y', addressLine: '' });
    session.signOut();
    expect(disableAutoSelect).toHaveBeenCalled();
    expect(addressStore.get()).toBeNull();
  });

  it('deleting the account also revokes Polamo’s access at Google', async () => {
    const revoke = vi.fn((hint, done) => done?.({ successful: true }));
    window.google = { accounts: { id: { revoke, disableAutoSelect: () => {} } } };
    session.signInWithGoogle(fakeCredential(), { clientId: CLIENT, now: NOW });
    const db = { write: vi.fn(async () => {}) };
    await session.deleteAccount(db);
    expect(revoke).toHaveBeenCalledWith('109876543210', expect.any(Function));
    expect(session.user()).toBeNull();
  });
});

describe('loadGoogleScript', () => {
  beforeEach(() => {
    delete window.google;
    document.head.querySelectorAll(`script[src="${GOOGLE_SCRIPT}"]`).forEach((s) => s.remove());
  });

  it('adds Google’s script once and resolves when it has loaded', async () => {
    const a = loadGoogleScript();
    const b = loadGoogleScript();
    const tags = document.head.querySelectorAll(`script[src="${GOOGLE_SCRIPT}"]`);
    expect(tags).toHaveLength(1);
    window.google = { accounts: { id: {} } };
    tags[0].dispatchEvent(new Event('load'));
    await expect(a).resolves.toBe(window.google);
    await expect(b).resolves.toBe(window.google);
  });
});
