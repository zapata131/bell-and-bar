import { getState, save } from './state';

declare global {
  interface Window {
    goatcounter?: {
      count?: (opts: { path: string; title?: string; event?: boolean }) => void;
    };
  }
}

const SITE = (import.meta.env.VITE_GOATCOUNTER_SITE as string | undefined)?.trim();

function sendEvent(path: string, title: string): void {
  if (!SITE || !navigator.onLine) return;
  const fire = () => {
    window.goatcounter?.count?.({ path, title, event: true });
  };
  if (window.goatcounter?.count) {
    fire();
    return;
  }
  // If count.js is still loading, retry briefly once it initializes.
  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts++;
    if (window.goatcounter?.count) {
      window.clearInterval(timer);
      fire();
    } else if (attempts >= 20) {
      window.clearInterval(timer);
    }
  }, 250);
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function markInstallTracked(source: 'browser' | 'standalone'): void {
  const S = getState();
  if (S.installTracked) return;
  S.installTracked = true;
  save();
  sendEvent(`/install/${source}`, `PWA Install (${source})`);
}

export function setupAnalytics(): void {
  if (!location.protocol.startsWith('http')) return;

  // Android / Desktop Chrome & Edge fire appinstalled on home-screen install.
  window.addEventListener('appinstalled', () => {
    markInstallTracked('browser');
  });

  // iOS Safari does not fire appinstalled; detect first standalone launch instead.
  if (isStandalone()) {
    markInstallTracked('standalone');
  }

  if (!SITE) return;

  // Inject privacy-first, cookie-free GoatCounter script (~3 KB).
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = `https://${SITE}.goatcounter.com/count`;
  document.head.appendChild(script);
}
