import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { bindEvents } from './actions';
import { setupAnalytics } from './analytics';
import { $, load, save } from './state';
import { storage } from './storage';
import { setTimerRenderCallback, startTimerLoop, tick } from './timers';
import { render } from './views';

function setupPwaUpdates(): void {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;

  const banner = $('#update-banner');
  const reloadBtn = $('#update-reload');
  const dismissBtn = $('#update-dismiss');

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      banner?.classList.add('show');
    },
    onOfflineReady() {
      // App shell and illustrations are cached for offline use.
    },
  });

  reloadBtn?.addEventListener('click', () => {
    banner?.classList.remove('show');
    void updateSW(true);
  });

  dismissBtn?.addEventListener('click', () => {
    banner?.classList.remove('show');
  });
}

async function boot(): Promise<void> {
  await load();
  save();
  setTimerRenderCallback(render);
  bindEvents();
  render();
  tick();
  startTimerLoop();
  setupPwaUpdates();
  setupAnalytics();

  // Ensure any queued IndexedDB writes settle before page unload.
  window.addEventListener('pagehide', () => {
    void storage.flush();
  });
}

void boot();
