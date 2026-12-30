import { cue } from './audio';
import { $, dayOf, getState, mmss, mode, save, ui } from './state';
import type { AmrapSession } from './types';

let wakeLock: WakeLockSentinel | null = null;
let renderCallback: (() => void) | null = null;

export function setTimerRenderCallback(fn: () => void): void {
  renderCallback = fn;
}

export function syncWakeLock(): void {
  const S = getState();
  const hasRunningAmrap = Object.keys(S.sessions).some(id => {
    const s = S.sessions[id];
    return 'endAt' in s && !!s.endAt;
  });
  const keepAwake = S.settings.wakeLock !== false;
  const training = keepAwake && ui.tab === 'train' && !ui.edit && !ui.summary;
  const active = !document.hidden && (training || !!ui.rest || hasRunningAmrap);

  if (active && !wakeLock && navigator.wakeLock) {
    navigator.wakeLock
      .request('screen')
      .then(w => {
        wakeLock = w;
        w.addEventListener('release', () => {
          wakeLock = null;
        });
      })
      .catch(() => {});
  } else if (!active && wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}

export function syncRestBar(): void {
  const m = mode();
  const show = !!ui.rest && ui.tab === 'train' && !ui.edit && !ui.summary && !!m && m.type === 'strength';
  $('#rest')?.classList.toggle('show', show);
}

export function startRest(sec: number, label: string): void {
  ui.rest = { end: Date.now() + sec * 1000, total: sec, label };
  syncRestBar();
  syncWakeLock();
}

export function stopRest(): void {
  ui.rest = null;
  syncRestBar();
  syncWakeLock();
}

export function tick(): void {
  const now = Date.now();
  const S = getState();

  if (ui.rest) {
    const left = (ui.rest.end - now) / 1000;
    if (left <= 0) {
      cue('rest');
      stopRest();
    } else {
      const restT = $('#restT');
      const restL = $('#restL');
      const restBar = $<HTMLElement>('#restBar');
      if (restT) restT.textContent = mmss(left);
      if (restL) restL.textContent = ui.rest.label;
      if (restBar) restBar.style.width = `${100 * (1 - left / ui.rest.total)}%`;
    }
  }

  /* AMRAP clocks: advance any running session, cue only for the visible one. */
  Object.keys(S.sessions).forEach(id => {
    const raw = S.sessions[id];
    if (!('endAt' in raw) || !raw.endAt) return;
    const s = raw as AmrapSession;
    const left = Math.ceil((s.endAt! - now) / 1000);
    s.left = Math.max(0, left);
    const f = s.fired;
    if (!f.half && s.dur >= 120 && s.left <= s.dur / 2) {
      f.half = 1;
      cue('half');
    }
    if (!f.min && s.dur > 120 && s.left <= 60 && s.left > 0) {
      f.min = 1;
      cue('min');
    }
    if (left <= 0) {
      s.endAt = null;
      s.left = 0;
      f.end = 1;
      cue('end');
      syncWakeLock();
      save();
      renderCallback?.();
      return;
    }
    const el = $<HTMLElement>('#clock');
    if (el && el.dataset.id === id) el.textContent = mmss(s.left);
  });

  const elap = $('#elap');
  const m = mode();
  const d = m && dayOf(m);
  const sess = d && S.sessions[d.id];
  if (elap && sess && sess.activeAt) {
    elap.textContent = mmss((now - sess.activeAt) / 1000);
  }
}

export function startTimerLoop(): void {
  window.setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      tick();
      syncWakeLock();
    } else {
      syncWakeLock();
    }
  });
  document.addEventListener(
    'pointerdown',
    () => {
      syncWakeLock();
    },
    { passive: true },
  );
}
