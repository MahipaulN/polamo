// Sign in with Google, using Google Identity Services (free, runs in the browser).
// Setup: create an OAuth "Web application" client ID in Google Cloud Console, add
// your site (and http://localhost:5173) as Authorised JavaScript origins, then put
// VITE_GOOGLE_CLIENT_ID=<id> in .env.local. Without it the demo sign-in is used.
//
// Note: with no backend, the token's signature is not verified here. A backend
// must verify it with Google before trusting the identity for anything sensitive.

export const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

export function googleClientId() {
  return (import.meta.env?.VITE_GOOGLE_CLIENT_ID ?? '').trim();
}

export function decodeCredential(jwt) {
  try {
    const part = String(jwt).split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return claims && typeof claims === 'object' ? claims : null;
  } catch {
    return null;
  }
}

export function checkClaims(claims, clientId, now = new Date()) {
  if (!claims) return { ok: false, reason: 'malformed' };
  if (!ISSUERS.includes(claims.iss)) return { ok: false, reason: 'issuer' };
  if (claims.aud !== clientId) return { ok: false, reason: 'audience' };
  if (typeof claims.exp !== 'number' || claims.exp * 1000 <= now.getTime()) return { ok: false, reason: 'expired' };
  if (!claims.sub) return { ok: false, reason: 'subject' };
  return { ok: true };
}

let loading = null;
export function loadGoogleScript() {
  if (typeof window !== 'undefined' && window.google?.accounts?.id) return Promise.resolve(window.google);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    let tag = document.querySelector(`script[src="${GOOGLE_SCRIPT}"]`);
    if (!tag) {
      tag = document.createElement('script');
      tag.src = GOOGLE_SCRIPT;
      tag.async = true;
      tag.defer = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener('load', () => (window.google?.accounts?.id ? resolve(window.google) : reject(new Error('gis_missing'))));
    tag.addEventListener('error', () => {
      loading = null;
      reject(new Error('gis_load_failed'));
    });
  });
  return loading;
}

export const gis = () => (typeof window !== 'undefined' ? window.google?.accounts?.id : undefined);
