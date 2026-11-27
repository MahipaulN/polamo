import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n/index.js';
import './index.css';
import App from './App.jsx';
import { ready } from './lib/store/index.js';
import { isNative } from './lib/native.js';

if (!isNative() && 'serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {});
}

const root = createRoot(document.getElementById('root'));

ready
  .then(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch(() => {
    document.getElementById('root').innerHTML =
      '<p style="padding:2rem;font-family:sans-serif">Polamo could not open its storage. Private browsing can block it; please try a normal window.</p>';
  });
