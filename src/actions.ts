import { ctx, cue } from './audio';
import {
  $,
  dayOf,
  e1rm,
  firstRep,
  fmtN,
  getState,
  mmss,
  mode,
  save,
  seedState,
  setState,
  stepFor,
  toast,
  ui,
  uid,
} from './state';
import { startRest, stopRest, syncWakeLock } from './timers';
import type {
  AmrapSession,
  AppState,
  ChartMetric,
  Exercise,
  FeelScore,
  HistoryTabId,
  ProgramMode,
  StrengthSession,
  TabId,
  Unit,
  WorkoutDay,
  WorkoutType,
} from './types';
import { platesFor, render } from './views';

function findDay(m: ProgramMode, did: string): WorkoutDay | undefined {
  return m.days.find(x => x.id === did);
}

function findExercise(m: ProgramMode, did: string, eid: string): Exercise | undefined {
  return findDay(m, did)?.exercises.find(x => x.id === eid);
}

function findSessionExercise(
  m: ProgramMode,
  did: string,
  eid: string,
  sess?: StrengthSession | AmrapSession,
): Exercise | undefined {
  const fromDay = findExercise(m, did, eid);
  if (fromDay) return fromDay;
  if (sess && 'extra' in sess && sess.extra) {
    return sess.extra.find(x => x.id === eid);
  }
  return undefined;
}

function move<T>(arr: T[], i: number, s: number): void {
  const j = i + s;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
}

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;

function download(name: string, text: string, type: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const stamp = (): string => new Date().toISOString().slice(0, 10);

function finish(m: ProgramMode, d: WorkoutDay, rawSess: StrengthSession | AmrapSession): void {
  const S = getState();
  const ts = Date.now();
  if (m.type === 'strength') {
    const s = rawSess as StrengthSession;
    const entries: Array<{
      name: string;
      unit: Unit;
      note: string;
      sets: Array<{ w: number; r: number; warmup?: boolean }>;
    }> = [];
    const allEx = [...d.exercises, ...(s.extra || [])];
    allEx.forEach(ex => {
      const st = s.ex[ex.id];
      if (!st) return;
      const sets = st.rows
        .filter(r => r.done)
        .map(r => ({ w: +r.w || 0, r: +r.r || 0, ...(r.warmup ? { warmup: true } : {}) }));
      if (sets.length) entries.push({ name: ex.name, unit: st.unit, note: st.note || '', sets });
    });
    if (!entries.length) {
      toast('Tick at least one set');
      return;
    }
    S.history.push({
      id: uid(),
      ts,
      type: 'strength',
      modeId: m.id,
      modeName: m.name,
      dayId: d.id,
      dayName: d.name,
      entries,
      ...(s.feel ? { feel: s.feel } : {}),
      ...(s.sessionNote?.trim() ? { sessionNote: s.sessionNote.trim() } : {}),
    });
    if (m.days.length >= 2) {
      S.sel[m.id] = m.days[(m.days.indexOf(d) + 1) % m.days.length].id;
    }
  } else {
    const s = rawSess as AmrapSession;
    const wStr = s.w > 0 ? `${fmtN(s.w)} ${s.unit || 'kg'}` : '';
    S.history.push({
      id: uid(),
      ts,
      type: 'amrap',
      modeId: m.id,
      modeName: m.name,
      dayId: d.id,
      dayName: d.name,
      rounds: s.rounds,
      partial: s.partial,
      weight: wStr,
      note: s.note?.trim() || '',
      dur: s.dur,
      elapsed: s.dur - s.left,
      items: d.exercises.map(x => x.name),
      ...(s.feel ? { feel: s.feel } : {}),
    });
  }
  delete S.sessions[d.id];
  stopRest();
  ui.open = null;
  ui.summary = false;
  save();
  render();
  toast('Logged');
}

function exportCSV(): void {
  const S = getState();
  const q = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const out = [
    ['date', 'program', 'day', 'type', 'exercise', 'set', 'weight', 'unit', 'reps', 'e1rm', 'note'].join(','),
  ];
  S.history.forEach(h => {
    const dt = new Date(h.ts).toISOString();
    if (h.type === 'amrap') {
      out.push(
        [
          dt,
          h.modeName,
          h.dayName,
          'amrap',
          'rounds',
          '',
          h.weight,
          '',
          h.rounds + (h.partial ? '+' + h.partial : ''),
          '',
          'duration ' + mmss(h.dur),
        ]
          .map(q)
          .join(','),
      );
    } else {
      h.entries.forEach(e =>
        e.sets.forEach((s, i) =>
          out.push(
            [
              dt,
              h.modeName,
              h.dayName,
              'strength',
              e.name,
              i + 1,
              s.w,
              e.unit,
              s.r,
              fmtN(e1rm(s.w, s.r)),
              e.note,
            ]
              .map(q)
              .join(','),
          ),
        ),
      );
    }
  });
  download(`bell-and-bar-${stamp()}.csv`, out.join('\n'), 'text/csv');
}

export function bindEvents(): void {
  document.addEventListener('click', e => {
    const target = e.target as Element | null;
    const b = target?.closest<HTMLElement>('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    const D = b.dataset;
    const S = getState();
    const m = mode();
    const d = m && dayOf(m);
    const sess = d && S.sessions[d.id];

    switch (a) {
      case 'tab':
        ui.tab = D.t as TabId;
        ui.exView = null;
        ui.edit = false;
        ui.summary = false;
        ui.editLog = null;
        break;
      case 'mode':
        S.activeMode = D.id;
        ui.open = null;
        ui.edit = false;
        ui.summary = false;
        break;
      case 'newmode': {
        const nm: ProgramMode = {
          id: uid(),
          name: 'New Program',
          type: 'strength',
          days: [
            {
              id: uid(),
              name: 'Day 1',
              exercises: [
                {
                  id: uid(),
                  name: 'Exercise',
                  sets: 3,
                  reps: '8–10',
                  weight: 20,
                  unit: 'kg',
                  rest: 90,
                  note: '',
                  seed: null,
                },
              ],
            },
          ],
        };
        S.modes.push(nm);
        S.activeMode = nm.id;
        ui.tab = 'train';
        ui.edit = true;
        break;
      }
      case 'day':
        if (m && D.id) S.sel[m.id] = D.id;
        ui.open = null;
        break;
      case 'edit':
        ui.edit = true;
        break;
      case 'editdone':
        ui.edit = false;
        break;
      case 'ill':
        ui.ill = ui.ill === D.e ? null : D.e || null;
        save();
        render();
        if (ui.ill) {
          const el = $('.ill');
          if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        return;
      case 'open':
        ui.open = ui.open === D.e ? null : D.e || null;
        break;
      case 'chk': {
        const s = sess as StrengthSession;
        const st = s.ex[D.e!];
        const r = st.rows[+D.i!];
        r.done = !r.done;
        r.edited = true;
        if (r.done) {
          s.activeAt = s.activeAt || Date.now();
          cue('set');
          if (!r.warmup) {
            const ex = findSessionExercise(m!, d!.id, D.e!, s);
            startRest(+st.rest, `${ex?.name || 'Exercise'} · rest`);
          }
        } else if (!r.warmup) {
          stopRest();
        }
        break;
      }
      case 'adj': {
        const s = sess as StrengthSession;
        const st = s.ex[D.e!];
        const idx = +D.i!;
        const r = st.rows[idx];
        const stepDir = +D.s!;
        r.edited = true;
        if (D.f === 'w') {
          r.w = Math.max(0, Math.round(((+r.w || 0) + stepDir * stepFor(st.unit)) * 100) / 100);
          const firstWork = st.rows.findIndex(x => !x.warmup);
          if (!r.warmup && idx === firstWork) {
            st.rows.forEach((x, j) => {
              if (j > idx && !x.warmup && !x.done && !x.edited) x.w = r.w;
            });
          }
        } else {
          r.r = Math.max(0, (+r.r || 0) + stepDir);
        }
        break;
      }
      case 'unit':
        (sess as StrengthSession).ex[D.e!].unit = D.u as Unit;
        break;
      case 'addwarm': {
        const st = (sess as StrengthSession).ex[D.e!];
        const warmCount = st.rows.filter(r => r.warmup).length;
        const firstWork = st.rows.find(r => !r.warmup);
        const workW = firstWork ? +firstWork.w || 0 : 0;
        const step = stepFor(st.unit);
        const pct = warmCount === 0 ? 0.5 : warmCount === 1 ? 0.75 : 0.85;
        const warmW = workW > 0 ? Math.max(0, Math.round((workW * pct) / step) * step) : 0;
        st.rows.splice(warmCount, 0, { w: warmW, r: 5, done: false, warmup: true });
        break;
      }
      case 'rmwarm': {
        const st = (sess as StrengthSession).ex[D.e!];
        let lastWarm = -1;
        st.rows.forEach((r, idx) => {
          if (r.warmup) lastWarm = idx;
        });
        if (lastWarm >= 0) st.rows.splice(lastWarm, 1);
        break;
      }
      case 'addset': {
        const rows = (sess as StrengthSession).ex[D.e!].rows;
        const lastWork = [...rows].reverse().find(r => !r.warmup) || rows[rows.length - 1];
        rows.push({
          w: lastWork ? lastWork.w : 0,
          r: lastWork ? lastWork.r : 8,
          done: false,
        });
        break;
      }
      case 'rmset': {
        const rows = (sess as StrengthSession).ex[D.e!].rows;
        const workCount = rows.filter(r => !r.warmup).length;
        if (workCount > 1) {
          for (let i = rows.length - 1; i >= 0; i--) {
            if (!rows[i].warmup) {
              rows.splice(i, 1);
              break;
            }
          }
        }
        break;
      }
      case 'addextra': {
        if (!d) return;
        const s = sess as StrengthSession;
        s.extra = s.extra || [];
        const ex: Exercise = {
          id: uid(),
          name: 'Extra Exercise',
          sets: 3,
          reps: '8–10',
          weight: 20,
          unit: 'kg',
          rest: 90,
          note: '',
          seed: null,
        };
        s.extra.push(ex);
        s.ex[ex.id] = {
          unit: 'kg',
          note: '',
          rest: 90,
          rows: [
            { w: 20, r: 8, done: false },
            { w: 20, r: 8, done: false },
            { w: 20, r: 8, done: false },
          ],
        };
        ui.open = ex.id;
        break;
      }
      case 'rmextra': {
        const s = sess as StrengthSession;
        if (!s.extra) return;
        s.extra = s.extra.filter(x => x.id !== D.e);
        if (D.e) delete s.ex[D.e];
        if (ui.open === D.e) ui.open = null;
        break;
      }
      case 'cyclebar': {
        if (D.u === 'lbs') {
          const opts = [45, 35, 15];
          const cur = S.settings.barLbs ?? 45;
          S.settings.barLbs = opts[(opts.indexOf(cur) + 1) % opts.length];
          toast(`Barbell: ${S.settings.barLbs} lb`);
        } else {
          const opts = [20, 15, 10];
          const cur = S.settings.barKg ?? 20;
          S.settings.barKg = opts[(opts.indexOf(cur) + 1) % opts.length];
          toast(`Barbell: ${S.settings.barKg} kg`);
        }
        break;
      }
      case 'feel': {
        if (!sess) return;
        const v = +D.v! as FeelScore;
        sess.feel = sess.feel === v ? undefined : v;
        break;
      }
      case 'finish': {
        if (!m || !d || !sess) return;
        if (m.type === 'strength') {
          const s = sess as StrengthSession;
          const allEx = [...d.exercises, ...(s.extra || [])];
          const anyDone = allEx.some(ex => s.ex[ex.id]?.rows.some(r => r.done));
          if (!anyDone) {
            toast('Tick at least one set');
            return;
          }
          stopRest();
        } else {
          const s = sess as AmrapSession;
          s.endAt = null;
          syncWakeLock();
        }
        ui.summary = true;
        window.scrollTo(0, 0);
        break;
      }
      case 'sumback':
        ui.summary = false;
        break;
      case 'confirmlog':
        if (m && d && sess) finish(m, d, sess);
        return;
      case 'discard':
        if (!d || !confirm('Discard current session progress?')) return;
        delete S.sessions[d.id];
        stopRest();
        toast('Session cleared');
        break;

      /* AMRAP */
      case 'start': {
        const s = sess as AmrapSession;
        ctx();
        if (s.left <= 0) {
          s.left = s.dur;
          s.fired = {};
        }
        s.endAt = Date.now() + s.left * 1000;
        s.activeAt = s.activeAt || Date.now();
        syncWakeLock();
        break;
      }
      case 'pause':
        (sess as AmrapSession).endAt = null;
        syncWakeLock();
        break;
      case 'reset': {
        const s = sess as AmrapSession;
        s.endAt = null;
        s.left = s.dur;
        s.fired = {};
        syncWakeLock();
        break;
      }
      case 'mute':
        S.settings.sound = !S.settings.sound;
        break;
      case 'tick': {
        const s = sess as AmrapSession;
        s.checks[D.e!] = !s.checks[D.e!];
        break;
      }
      case 'round': {
        const s = sess as AmrapSession;
        s.rounds++;
        s.checks = {};
        cue('round');
        break;
      }
      case 'unround': {
        const s = sess as AmrapSession;
        s.rounds = Math.max(0, s.rounds - 1);
        break;
      }
      case 'awadj': {
        const s = sess as AmrapSession;
        s.w = Math.max(0, Math.round(((+s.w || 0) + +D.s! * stepFor(s.unit || 'kg')) * 100) / 100);
        break;
      }
      case 'awunit':
        (sess as AmrapSession).unit = D.u as 'kg' | 'lbs';
        break;

      /* rest bar */
      case 'rest+':
        if (ui.rest) {
          ui.rest.end += 15000;
          ui.rest.total += 15;
        }
        return;
      case 'restx':
        stopRest();
        return;

      /* history */
      case 'htab':
        ui.htab = D.t as HistoryTabId;
        ui.editLog = null;
        break;
      case 'log':
        ui.openLog = ui.openLog === D.id ? null : D.id || null;
        if (ui.openLog !== ui.editLog) ui.editLog = null;
        break;
      case 'editlog':
        ui.openLog = D.id || null;
        ui.editLog = D.id || null;
        break;
      case 'editlogdone':
        ui.editLog = null;
        toast('Saved');
        break;
      case 'hladj': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'strength') return;
        const entry = h.entries[+D.ei!];
        const set = entry?.sets[+D.si!];
        if (!entry || !set) return;
        const dir = +D.s!;
        if (D.f === 'w') {
          set.w = Math.max(0, Math.round(((+set.w || 0) + dir * stepFor(entry.unit)) * 100) / 100);
        } else {
          set.r = Math.max(0, (+set.r || 0) + dir);
        }
        break;
      }
      case 'hlunit': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'strength') return;
        const entry = h.entries[+D.ei!];
        if (entry && D.u) entry.unit = D.u as Unit;
        break;
      }
      case 'hladdset': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'strength') return;
        const entry = h.entries[+D.ei!];
        if (!entry) return;
        const last = entry.sets[entry.sets.length - 1];
        entry.sets.push({ w: last ? last.w : 0, r: last ? last.r : 8 });
        break;
      }
      case 'hlrmset': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'strength') return;
        const entry = h.entries[+D.ei!];
        if (entry && entry.sets.length > 1) entry.sets.splice(+D.si!, 1);
        break;
      }
      case 'hlramrap': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'amrap') return;
        h.rounds = Math.max(0, h.rounds + +D.s!);
        break;
      }
      case 'hlfeel': {
        const h = S.history.find(x => x.id === D.id);
        if (!h) return;
        const v = +D.v! as FeelScore;
        h.feel = h.feel === v ? undefined : v;
        break;
      }
      case 'fpt':
        ui.fp = +D.i!;
        break;
      case 'dellog':
        S.history = S.history.filter(h => h.id !== D.id);
        if (ui.editLog === D.id) ui.editLog = null;
        if (ui.openLog === D.id) ui.openLog = null;
        break;
      case 'cm':
        ui.cm = D.m as ChartMetric;
        ui.cp = null;
        break;
      case 'cpt':
        ui.cp = +D.i!;
        break;
      case 'exview':
        ui.cp = null;
        ui.exView = { k: D.k!, n: D.n! };
        window.scrollTo(0, 0);
        break;
      case 'amview':
        ui.cp = null;
        ui.exView = { k: D.k!, n: D.n!, amrap: true };
        window.scrollTo(0, 0);
        break;
      case 'exback':
        ui.exView = null;
        break;

      /* data */
      case 'set': {
        const k = D.k as 'sound' | 'vibrate' | 'wakeLock';
        S.settings[k] = !S.settings[k];
        if (k === 'wakeLock') syncWakeLock();
        break;
      }
      case 'barkg':
        S.settings.barKg = +D.v!;
        break;
      case 'barlbs':
        S.settings.barLbs = +D.v!;
        break;
      case 'expjson':
        download(`bell-and-bar-${stamp()}.json`, JSON.stringify(S, null, 2), 'application/json');
        return;
      case 'expcsv':
        exportCSV();
        return;
      case 'impjson':
        $<HTMLInputElement>('#file')?.click();
        return;
      case 'wipe': {
        if (!confirm('Erase all modes, sessions and history on this device?')) return;
        const fresh = seedState();
        fresh.activeMode = fresh.modes[0]?.id;
        setState(fresh);
        ui.open = null;
        break;
      }

      /* editor */
      case 'mdup': {
        if (!m) return;
        const c = clone(m);
        c.id = uid();
        c.name += ' copy';
        c.days.forEach(day => {
          day.id = uid();
          day.exercises.forEach(x => {
            x.id = uid();
          });
        });
        S.modes.splice(S.modes.indexOf(m) + 1, 0, c);
        S.activeMode = c.id;
        break;
      }
      case 'mdel':
        if (!m || !confirm(`Delete program "${m.name}"? History is kept.`)) return;
        S.modes = S.modes.filter(x => x !== m);
        ui.edit = false;
        if (!S.modes.length) {
          S.modes.push({ id: uid(), name: 'New Program', type: 'strength', days: [] });
        }
        S.activeMode = S.modes[0].id;
        break;
      case 'mtype':
        if (!m) return;
        m.type = D.t as WorkoutType;
        m.days.forEach(day => delete S.sessions[day.id]);
        break;
      case 'mfemale':
        if (!m) return;
        m.female = D.v === '1';
        break;
      case 'dadd':
        if (!m) return;
        m.days.push({ id: uid(), name: `Day ${m.days.length + 1}`, dur: 20, exercises: [] });
        break;
      case 'ddel':
        if (!m || !confirm('Delete this day and its exercises?')) return;
        m.days = m.days.filter(x => x.id !== D.d);
        if (D.d) delete S.sessions[D.d];
        break;
      case 'dmove':
        if (!m) return;
        move(
          m.days,
          m.days.findIndex(x => x.id === D.d),
          +D.s!,
        );
        break;
      case 'eadd': {
        if (!m || !D.d) return;
        const dd = findDay(m, D.d);
        if (!dd) return;
        dd.exercises.push(
          m.type === 'strength'
            ? {
                id: uid(),
                name: 'Exercise',
                sets: 3,
                reps: '8–10',
                weight: 20,
                unit: 'kg',
                rest: 90,
                note: '',
                seed: null,
              }
            : { id: uid(), name: 'New move' },
        );
        break;
      }
      case 'edel': {
        if (!m || !D.d) return;
        const dd = findDay(m, D.d);
        if (!dd) return;
        dd.exercises = dd.exercises.filter(x => x.id !== D.e);
        break;
      }
      case 'emove': {
        if (!m || !D.d) return;
        const dd = findDay(m, D.d);
        if (!dd) return;
        move(
          dd.exercises,
          dd.exercises.findIndex(x => x.id === D.e),
          +D.s!,
        );
        break;
      }
    }
    save();
    render();
  });

  /* Inputs: update state without re-rendering so the keyboard stays open. */
  document.addEventListener('input', e => {
    const t = e.target as HTMLInputElement | HTMLSelectElement;
    const k = t.dataset?.in;
    if (!k) return;
    const S = getState();
    const m = mode();
    const D = t.dataset;
    const d = m && dayOf(m);
    const sess = d && S.sessions[d.id];

    switch (k) {
      case 'set': {
        const s = sess as StrengthSession;
        const st = s.ex[D.e!];
        const idx = +D.i!;
        const r = st.rows[idx];
        r.edited = true;
        t.closest('.set')?.classList.remove('prefill');
        if (D.f === 'w') {
          r.w = parseFloat(t.value.replace(',', '.')) || 0;
          const firstWork = st.rows.findIndex(x => !x.warmup);
          if (!r.warmup && idx === firstWork) {
            st.rows.forEach((x, j) => {
              if (j > idx && !x.warmup && !x.done && !x.edited) {
                x.w = r.w;
                const inp = $<HTMLInputElement>(
                  `input[data-in="set"][data-e="${D.e}"][data-i="${j}"][data-f="w"]`,
                );
                if (inp) inp.value = fmtN(r.w);
              }
            });
          }
          const plEl = $<HTMLElement>('#pl-' + D.e);
          const ex = findSessionExercise(m!, d!.id, D.e!, s);
          const pl = ex ? platesFor(ex, st) : '';
          if (plEl) {
            plEl.textContent = pl;
            plEl.style.display = pl ? 'inline-flex' : 'none';
          }
        } else {
          r.r = parseInt(t.value, 10) || 0;
        }
        break;
      }
      case 'rest':
        (sess as StrengthSession).ex[D.e!].rest = +t.value;
        break;
      case 'note':
        (sess as StrengthSession).ex[D.e!].note = t.value;
        break;
      case 'extraname': {
        const s = sess as StrengthSession;
        const ex = s.extra?.find(x => x.id === D.e);
        if (ex) {
          ex.name = t.value;
          const nmEl = t.closest('.ex')?.querySelector('.nm');
          if (nmEl) {
            nmEl.innerHTML = `${ex.name.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)}<span class="ex-extra-tag">today</span>`;
          }
          const plEl = $<HTMLElement>('#pl-' + D.e);
          const st = s.ex[D.e!];
          if (plEl && st) {
            const pl = platesFor(ex, st);
            plEl.textContent = pl;
            plEl.style.display = pl ? 'inline-flex' : 'none';
          }
        }
        break;
      }
      case 'snote':
        if (sess) {
          if ('ex' in sess) sess.sessionNote = t.value;
          else sess.note = t.value;
        }
        break;
      case 'hlsnote': {
        const h = S.history.find(x => x.id === D.id);
        if (h) h.sessionNote = t.value;
        break;
      }
      case 'dur': {
        const s = sess as AmrapSession;
        const v = Math.max(1, parseInt(t.value, 10) || 20);
        s.dur = v * 60;
        s.left = s.dur;
        s.fired = {};
        if (d) d.dur = v;
        const clk = $('#clock');
        if (clk) clk.textContent = mmss(s.left);
        break;
      }
      case 'partial':
        (sess as AmrapSession).partial = t.value;
        break;
      case 'aw':
        (sess as AmrapSession).w = parseFloat(t.value.replace(',', '.')) || 0;
        break;
      case 'anote':
        (sess as AmrapSession).note = t.value;
        break;
      case 'hlset': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'strength') return;
        const set = h.entries[+D.ei!]?.sets[+D.si!];
        if (!set) return;
        if (D.f === 'w') set.w = parseFloat(t.value.replace(',', '.')) || 0;
        else set.r = parseInt(t.value, 10) || 0;
        break;
      }
      case 'hlnote': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'strength') return;
        const entry = h.entries[+D.ei!];
        if (entry) entry.note = t.value;
        break;
      }
      case 'hlamrap': {
        const h = S.history.find(x => x.id === D.id);
        if (!h || h.type !== 'amrap') return;
        if (D.f === 'rounds') h.rounds = Math.max(0, parseInt(t.value, 10) || 0);
        else if (D.f === 'partial') h.partial = t.value;
        else if (D.f === 'weight') h.weight = t.value;
        else if (D.f === 'note') h.note = t.value;
        break;
      }
      case 'mname':
        if (m) m.name = t.value;
        break;
      case 'dname':
        if (m && D.d) {
          const day = findDay(m, D.d);
          if (day) day.name = t.value;
        }
        break;
      case 'ddur':
        if (m && D.d) {
          const day = findDay(m, D.d);
          if (day) day.dur = Math.max(1, parseInt(t.value, 10) || 20);
          delete S.sessions[D.d];
        }
        break;
      case 'ename':
        if (m && D.d && D.e) {
          const ex = findExercise(m, D.d, D.e);
          if (ex) ex.name = t.value;
        }
        break;
      case 'ef': {
        if (!m || !D.d || !D.e || !D.f) return;
        const ex = findExercise(m, D.d, D.e);
        if (!ex) return;
        const f = D.f;
        if (f === 'sets') ex.sets = parseInt(t.value, 10) || 1;
        else if (f === 'rest') ex.rest = parseInt(t.value, 10) || 1;
        else if (f === 'weight') ex.weight = parseFloat(t.value.replace(',', '.')) || 0;
        else if (f === 'reps') ex.reps = t.value;
        else if (f === 'unit') ex.unit = t.value as Unit;

        const ss = S.sessions[D.d] as StrengthSession | undefined;
        const st = ss && 'ex' in ss ? ss.ex[ex.id] : undefined;
        if (st) {
          if (f === 'unit') st.unit = ex.unit || 'kg';
          else if (f === 'rest') st.rest = ex.rest || 90;
          else if (f === 'weight') {
            st.rows.forEach(r => {
              if (!r.done && !r.edited) r.w = ex.weight || 0;
            });
          } else if (f === 'sets') {
            const targetSets = ex.sets || 1;
            while (st.rows.length < targetSets) {
              const last = st.rows[st.rows.length - 1];
              st.rows.push({
                w: last ? last.w : ex.weight || 0,
                r: last ? last.r : firstRep(ex.reps),
                done: false,
              });
            }
            if (st.rows.length > targetSets) st.rows.length = Math.max(1, targetSets);
          }
        }
        break;
      }
    }
    save();
  });

  $<HTMLInputElement>('#file')?.addEventListener('change', e => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const j = JSON.parse(String(rd.result)) as AppState;
        if (!j || !Array.isArray(j.modes)) throw new Error('Invalid');
        if (!confirm('Replace current data with this file?')) return;
        setState(j);
        save();
        render();
        toast('Imported');
      } catch {
        toast('Not a valid Bell & Bar file');
      }
    };
    rd.readAsText(f);
    input.value = '';
  });
}
