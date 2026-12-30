import { storage } from './storage';
import type {
  AmrapHistoryEntry,
  AmrapSession,
  AppState,
  Exercise,
  LastPerformance,
  ProgramMode,
  SeedPerformance,
  StrengthSession,
  UiState,
  Unit,
  WorkoutDay,
} from './types';

export const uid = (): string => Math.random().toString(36).slice(2, 9);

export function seedState(): AppState {
  const ex = (
    name: string,
    sets: number,
    reps: string,
    weight: number,
    unit: Unit,
    rest: number,
    note?: string,
    seed?: SeedPerformance | null,
  ): Exercise => ({
    id: uid(),
    name,
    sets,
    reps,
    weight,
    unit,
    rest,
    note: note || '',
    seed: seed || null,
  });

  const it = (name: string): Exercise => ({ id: uid(), name });

  return {
    v: 1,
    settings: { sound: true, vibrate: true, wakeLock: true, barKg: 20, barLbs: 45 },
    sel: {},
    sessions: {},
    history: [],
    modes: [
      {
        id: uid(),
        name: 'Full Body (A/B)',
        type: 'strength',
        days: [
          {
            id: uid(),
            name: 'Day A',
            exercises: [
              ex('Barbell Squat', 3, '6–8', 120, 'kg', 180, '', { sets: [[120, 6]] }),
              ex('DB Bench Press', 3, '8–10', 25, 'kg', 120, 'DB', { sets: [[25, 8]] }),
              ex('Pull-Ups / Lat Pulldown', 3, '8–12', 23.5, 'res', 120, 'resistance', {
                sets: [[23.5, 10]],
              }),
              ex('Romanian Deadlift', 3, '10–12', 25, 'kg', 120, 'DB', { sets: [[25, 11]] }),
              ex('Lateral Raises', 3, '12–15', 7, 'kg', 60, '', { sets: [[7, 12]] }),
              ex('Face Pulls', 2, '15', 13, 'res', 60, 'resistance'),
            ],
          },
          {
            id: uid(),
            name: 'Day B',
            exercises: [
              ex('Deadlift', 3, '4–6', 120, 'kg', 180, '', { sets: [[120, 5]] }),
              ex('Overhead Press', 3, '8–10', 18, 'kg', 120, 'DB', { sets: [[18, 10]] }),
              ex('Dumbbell Row', 3, '8–10', 29.5, 'kg', 90, '', { sets: [[29.5, 8]] }),
              ex('Bulgarian Split Squats', 3, '6–12', 20, 'kg', 90, '2×20 kg (KB)', {
                sets: [
                  [20, 6],
                  [20, 6],
                ],
                note: '2×20 kg',
              }),
              ex('Incline DB Press', 3, '10–12', 16, 'kg', 90, '', {
                sets: [
                  [16, 10],
                  [16, 10],
                ],
              }),
              ex('Bicep / Tricep Superset', 2, '12–15', 10, 'res', 60, '10 / 13 resistance', {
                sets: [
                  [10, 10],
                  [10, 10],
                  [10, 10],
                ],
              }),
            ],
          },
        ],
      },
      {
        id: uid(),
        name: 'Lower Power (A/B)',
        type: 'strength',
        female: true,
        days: [
          {
            id: uid(),
            name: 'Day A',
            exercises: [
              ex('Barbell Hip Thrust', 3, '8–12', 60, 'kg', 120, 'pause 1s at top'),
              ex('Goblet Squats', 3, '8–10', 18, 'kg', 120, 'deep flexion, KB/DB'),
              ex('DB Bench Press', 3, '10–12', 10, 'kg', 90, 'DB'),
              ex('Lat Pulldown', 3, '10–12', 25, 'res', 90, 'control eccentric'),
              ex('Romanian Deadlift', 3, '10–12', 16, 'kg', 90, 'DB, hip hinge'),
              ex('Seated Hip Abduction', 2, '15–20', 30, 'res', 60, 'glute medius'),
            ],
          },
          {
            id: uid(),
            name: 'Day B',
            exercises: [
              ex('Barbell Squat', 3, '6–8', 50, 'kg', 150, 'deep, controlled'),
              ex('Bulgarian Split Squats', 3, '8–10', 12, 'kg', 90, 'each leg, slight lean'),
              ex('Sumo Deadlift', 3, '6–8', 60, 'kg', 120, 'barbell or KB'),
              ex('Dumbbell Row', 3, '10–12', 14, 'kg', 90, 'each arm'),
              ex('Overhead Press', 3, '10–12', 8, 'kg', 90, 'DB'),
              ex('Cable Glute Kickbacks', 2, '15–20', 10, 'res', 60, 'each leg'),
              ex('Bicep / Tricep Superset', 2, '12–15', 5, 'kg', 60, 'DB curl + tricep ext'),
            ],
          },
        ],
      },
      {
        id: uid(),
        name: 'Kettlebell M',
        type: 'amrap',
        days: [
          {
            id: uid(),
            name: '20-MIN Lower Body',
            dur: 20,
            exercises: [
              '8 Swings',
              '8 Goblet Squats',
              '10 Seesaw Lunges',
              '8 Sumo Goblet Squats',
              '10 Gladiator Deadlifts',
              '20 Air Squats',
            ].map(it),
          },
          {
            id: uid(),
            name: '20-MIN Upper Body',
            dur: 20,
            exercises: [
              '5 Bottoms-Up Curls',
              '5 Upright Rows',
              '5 Reverse Curls',
              '5 Standing Pullovers',
              '10 Ballistic Rows (5/side)',
              '10 Close-Grip KB Push-Ups',
              '10 KB Crush Shoulder Presses',
            ].map(it),
          },
        ],
      },
      {
        id: uid(),
        name: 'Kettlebell W',
        type: 'amrap',
        female: true,
        days: [
          {
            id: uid(),
            name: '20-MIN Lower Body',
            dur: 20,
            exercises: [
              '10 KB Swings',
              '8 Goblet Squats',
              '10 Seesaw Lunges (5/leg)',
              '8 Sumo Goblet Squats',
              '10 Gladiator Deadlifts (5/side)',
              '12 KB Glute Bridges',
            ].map(it),
          },
          {
            id: uid(),
            name: '20-MIN Upper Body',
            dur: 20,
            exercises: [
              '10 Ballistic Rows (5/side)',
              '8 KB Crush Shoulder Presses',
              '8 Close-Grip KB Push-Ups',
              '8 Standing Pullovers',
              '8 Upright Rows',
              '6 Bottoms-Up Curls',
            ].map(it),
          },
        ],
      },
    ],
  };
}

let state: AppState = seedState();

export function getState(): AppState {
  return state;
}

export function setState(next: AppState): void {
  state = normalizeState(next);
}

export function normalizeState(raw: AppState | null | undefined): AppState {
  const s: AppState = raw && Array.isArray(raw.modes) ? raw : seedState();
  s.sel = s.sel || {};
  s.sessions = s.sessions || {};
  s.history = s.history || [];
  s.settings = s.settings || { sound: true, vibrate: true, wakeLock: true, barKg: 20, barLbs: 45 };
  if (s.settings.wakeLock == null) s.settings.wakeLock = true;
  if (s.settings.barKg == null) s.settings.barKg = 20;
  if (s.settings.barLbs == null) s.settings.barLbs = 45;

  /* One-off language cleanup & new pre-loaded programs for already-saved data. */
  const fix: Record<string, string> = {
    'Día A': 'Day A',
    'Día B': 'Day B',
    '20 Sentadillas': '20 Air Squats',
    'New Mode': 'New Program',
    'Full Body (Glutes A/B)': 'Lower Power (A/B)',
    'Laura A/B': 'Lower Power (A/B)',
    'Lower / Glutes (A/B)': 'Lower Power (A/B)',
    'Kettlebell (AMRAP)': 'Kettlebell M',
  };
  s.modes.forEach(m => {
    if (fix[m.name]) m.name = fix[m.name];
    m.days.forEach(d => {
      if (fix[d.name]) d.name = fix[d.name];
      d.exercises.forEach(x => {
        if (fix[x.name]) x.name = fix[x.name];
      });
    });
  });
  s.history.forEach(h => {
    if (fix[h.dayName]) h.dayName = fix[h.dayName];
    if (fix[h.modeName]) h.modeName = fix[h.modeName];
    if (h.type === 'amrap') {
      if (h.items) h.items = h.items.map(n => fix[n] || n);
      if (h.sessionNote && !h.note) h.note = h.sessionNote;
      else if (h.sessionNote && h.note && h.sessionNote !== h.note) {
        h.note = `${h.note} · ${h.sessionNote}`;
      }
      delete h.sessionNote;
    }
  });
  if (!s.lauraV3) {
    const fresh = seedState().modes.find(m => m.name === 'Lower Power (A/B)');
    const idx = s.modes.findIndex(m => m.name === 'Lower Power (A/B)');
    if (fresh) {
      if (idx >= 0) s.modes[idx] = fresh;
      else s.modes.splice(1, 0, fresh);
    }
    s.glutesSeeded = true;
    s.lauraV2 = true;
    s.lauraV3 = true;
  }
  if (!s.kbWV2) {
    const freshKbW = seedState().modes.find(m => m.name === 'Kettlebell W');
    if (freshKbW) {
      const wIdx = s.modes.findIndex(m => m.name === 'Kettlebell W');
      if (wIdx >= 0) {
        s.modes[wIdx] = freshKbW;
      } else {
        const mIdx = s.modes.findIndex(m => m.name === 'Kettlebell M');
        if (mIdx >= 0) s.modes.splice(mIdx + 1, 0, freshKbW);
        else s.modes.push(freshKbW);
      }
    }
    s.kbWSeeded = true;
    s.kbWV2 = true;
  }
  if (!s.activeMode || !s.modes.find(m => m.id === s.activeMode)) {
    s.activeMode = s.modes[0]?.id;
  }
  return s;
}

export async function load(): Promise<void> {
  const loaded = await storage.load();
  state = normalizeState(loaded);
}

export function save(): void {
  storage.save(state).catch(() => {
    toast('Storage full or blocked');
  });
}

/* Transient UI state (not persisted). */
export const ui: UiState = {
  ill: null,
  tab: 'train',
  htab: 'prog',
  open: null,
  edit: false,
  summary: false,
  exView: null,
  cm: 'e1',
  cp: null,
  fp: null,
  openLog: null,
  editLog: null,
  rest: null,
};

/* ---------- HELPERS ---------- */
export const $ = <T extends Element = HTMLElement>(s: string): T | null =>
  document.querySelector<T>(s);

export const esc = (s: unknown): string =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

export const mode = (): ProgramMode | undefined =>
  state.modes.find(m => m.id === state.activeMode);

export const dayOf = (m: ProgramMode): WorkoutDay | undefined =>
  m.days.find(d => d.id === state.sel[m.id]) || m.days[0];

export const UNITS: Unit[] = ['kg', 'lbs', 'res'];
export const unitLabel = (u?: Unit): string => (u === 'res' ? 'resistance' : u || 'kg');
export const stepFor = (u?: Unit): number => (u === 'lbs' ? 5 : 1);
export const fmtN = (n: number | string | null | undefined): string =>
  n === '' || n == null || Number.isNaN(Number(n))
    ? ''
    : String(Math.round(Number(n) * 100) / 100);

export const mmss = (s: number): string => {
  const clamped = Math.max(0, Math.ceil(s));
  return `${Math.floor(clamped / 60)}:${String(clamped % 60).padStart(2, '0')}`;
};

export const e1rm = (w: number, r: number): number => (w > 0 && r > 0 ? w * (1 + r / 30) : 0);
export const key = (n: string): string => n.trim().toLowerCase();

export const dateStr = (ts: number): string => {
  const d = new Date(ts);
  return (
    d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' }) +
    (d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : '')
  );
};

export const firstRep = (r?: string): number =>
  parseInt(String(r ?? '').replace(/[^\d–-].*$/, ''), 10) || 8;

let toastT: number | undefined;
export function toast(msg: string): void {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  window.clearTimeout(toastT);
  toastT = window.setTimeout(() => t.classList.remove('show'), 1800);
}

/* Previous performance for an exercise: latest history match, else seed. */
export function lastFor(ex: Exercise): LastPerformance | null {
  for (let i = state.history.length - 1; i >= 0; i--) {
    const h = state.history[i];
    if (h.type !== 'strength') continue;
    const e = h.entries.find(entry => key(entry.name) === key(ex.name));
    const workSets = e ? e.sets.filter(s => !s.warmup) : [];
    if (e && workSets.length) {
      return {
        sets: workSets.map(s => [s.w, s.r]),
        unit: e.unit,
        note: e.note,
        ts: h.ts,
      };
    }
  }
  return ex.seed
    ? { sets: ex.seed.sets, unit: ex.unit || 'kg', note: ex.seed.note || '', ts: null }
    : null;
}

export function lastAmrap(day: WorkoutDay): AmrapHistoryEntry | null {
  for (let i = state.history.length - 1; i >= 0; i--) {
    const h = state.history[i];
    if (h.type === 'amrap' && (h.dayId === day.id || key(h.dayName) === key(day.name))) return h;
  }
  return null;
}

export function lastAmrapWeight(
  m: ProgramMode | undefined,
  day: WorkoutDay,
): { w: number; unit: 'kg' | 'lbs' } | null {
  const parse = (h: AmrapHistoryEntry) => {
    const pm = h.weight ? String(h.weight).match(/([\d.]+)\s*(lbs|kg)?/i) : null;
    if (!pm) return null;
    const w = parseFloat(pm[1]);
    if (!w) return null;
    return { w, unit: (pm[2] ? pm[2].toLowerCase() : 'kg') as 'kg' | 'lbs' };
  };
  const amraps = state.history.filter((h): h is AmrapHistoryEntry => h.type === 'amrap');
  // 1. Same day, 2. Same program, 3. Any AMRAP workout
  for (const matcher of [
    (h: AmrapHistoryEntry) => h.dayId === day.id || key(h.dayName) === key(day.name),
    (h: AmrapHistoryEntry) => !!m && (h.modeId === m.id || key(h.modeName) === key(m.name)),
    () => true,
  ]) {
    for (let i = amraps.length - 1; i >= 0; i--) {
      if (!matcher(amraps[i])) continue;
      const hit = parse(amraps[i]);
      if (hit) return hit;
    }
  }
  return null;
}

/* Session = in-progress workout for a day. Auto-created, persisted on every change. */
export function strengthSession(d: WorkoutDay): StrengthSession {
  let s = state.sessions[d.id] as StrengthSession | undefined;
  if (!s || !('ex' in s)) {
    s = { started: Date.now(), ex: {} };
    state.sessions[d.id] = s;
  }
  const allExercises = [...d.exercises, ...(s.extra || [])];
  allExercises.forEach(ex => {
    if (s!.ex[ex.id]) return;
    const l = lastFor(ex);
    const rows = [];
    const setCount = ex.sets || 3;
    for (let i = 0; i < setCount; i++) {
      const p = l ? l.sets[i] || l.sets[l.sets.length - 1] : null;
      rows.push({
        w: p ? p[0] : ex.weight || 0,
        r: p ? p[1] : firstRep(ex.reps),
        done: false,
      });
    }
    s!.ex[ex.id] = {
      unit: ex.unit || 'kg',
      note: l && l.note && ex.seed ? ex.note || l.note : ex.note || '',
      rest: ex.rest || 90,
      rows,
    };
  });
  return s;
}

export function amrapSession(d: WorkoutDay, m?: ProgramMode): AmrapSession {
  let s = state.sessions[d.id] as AmrapSession | undefined;
  const lastW = lastAmrapWeight(m || mode(), d);
  if (!s || 'ex' in s) {
    const dur = (d.dur || 20) * 60;
    const l = lastAmrap(d);
    s = {
      started: Date.now(),
      dur,
      left: dur,
      endAt: null,
      fired: {},
      rounds: 0,
      checks: {},
      partial: '',
      w: lastW ? lastW.w : 0,
      unit: lastW ? lastW.unit : 'kg',
      note: (l && l.note) || '',
    };
    state.sessions[d.id] = s;
  }
  if (s.w == null) {
    const pm = s.weight ? String(s.weight).match(/([\d.]+)\s*(lbs|kg)?/i) : null;
    s.w = pm ? parseFloat(pm[1]) : lastW ? lastW.w : 0;
    s.unit = (pm && pm[2] ? pm[2].toLowerCase() : lastW ? lastW.unit : 'kg') as 'kg' | 'lbs';
    s.note = s.note || '';
  } else if (s.w === 0 && !s.rounds && !s.activeAt && lastW) {
    s.w = lastW.w;
    s.unit = lastW.unit;
  }
  return s;
}
