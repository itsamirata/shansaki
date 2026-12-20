import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register offline-first service worker cleanly (relative path for GitHub Pages compatibility)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const isLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (window.location.protocol === 'https:' || isLocalhost) {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration errors in restricted internal webviews (e.g. older Eitaa versions)
      });
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
