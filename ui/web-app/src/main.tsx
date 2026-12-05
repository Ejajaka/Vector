import {createRoot} from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App.tsx';
import './index.css';

const isDesktop = !!((window as unknown as { vectorDesktop?: { isDesktop?: boolean } }).vectorDesktop?.isDesktop);

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    {!isDesktop && <Analytics />}
  </>
);

// Offline shell: production only, so development never serves stale modules.
// The deterministic wireframe engine needs no network or model; this makes the
// app itself openable offline after the first visit.
if (import.meta.env.PROD && !isDesktop && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .catch(() => undefined);
  });
}
