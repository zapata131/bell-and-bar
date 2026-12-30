import { getState } from './state';

export type CueKind = 'set' | 'rest' | 'half' | 'min' | 'end' | 'round';

let AC: AudioContext | undefined;

export function ctx(): AudioContext | undefined {
  if (!AC) {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      AC = new AudioCtx();
    } catch {
      // Web Audio unavailable
    }
  }
  if (AC && AC.state === 'suspended') {
    AC.resume().catch(() => {});
  }
  return AC;
}

function tone(freq: number, at: number, dur: number, vol = 0.25): void {
  const c = ctx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  const t = c.currentTime + at;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export function cue(kind: CueKind): void {
  const settings = getState().settings;
  const buzz = (pattern: number | number[]) => {
    if (settings.vibrate && navigator.vibrate) navigator.vibrate(pattern);
  };
  const snd = (fn: () => void) => {
    if (settings.sound) fn();
  };

  switch (kind) {
    case 'set':
      snd(() => tone(660, 0, 0.08, 0.12));
      buzz(20);
      break;
    case 'rest':
      snd(() => {
        tone(740, 0, 0.14);
        tone(988, 0.18, 0.22);
      });
      buzz([120, 80, 120]);
      break;
    case 'half':
      snd(() => {
        tone(587, 0, 0.15);
        tone(587, 0.22, 0.15);
      });
      buzz([80, 60, 80]);
      break;
    case 'min':
      snd(() => [0, 0.25, 0.5].forEach(t => tone(784, t, 0.14)));
      buzz([100, 60, 100, 60, 100]);
      break;
    case 'end':
      snd(() => {
        tone(523, 0, 0.3);
        tone(659, 0.35, 0.3);
        tone(880, 0.7, 0.7, 0.3);
      });
      buzz([400, 120, 400, 120, 600]);
      break;
    case 'round':
      buzz(25);
      break;
  }
}
