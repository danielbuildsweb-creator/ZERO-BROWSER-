import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { isTelegramMiniApp } from './utils/telegram';

// Register PWA service worker in standard browser/standalone environments (skip inside Telegram WebView)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isTelegramMiniApp()) {
  try {
    registerSW({ immediate: true });
  } catch {
    // Ignore registration errors in unsupported preview sandboxes
  }
}

createRoot(document.getElementById('root')!).render(<App />);
