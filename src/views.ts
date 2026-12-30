import { FEELS, chartSvg, feelChart, feelIcon, feelMeta, fmtV, miniSpark, weekChart } from './charts';
import { illPanel, qBtn } from './illustrations';
import {
  $,
  UNITS,
  amrapSession,
  dateStr,
  dayOf,
  e1rm,
  esc,
  fmtN,
  getState,
  key,
  lastAmrap,
  lastFor,
  mmss,
  mode,
  strengthSession,
  ui,
  unitLabel,
} from './state';
import { storage } from './storage';
import { syncRestBar, syncWakeLock } from './timers';
import type { Exercise, ExerciseSessionState, ProgramMode, WorkoutDay } from './types';

export function render(): void {
  (['train', 'history', 'data'] as const).forEach(t =>
    $('#n-' + t)?.classList.toggle('on', ui.tab === t),
  );
  const scroll = window.scrollY;
  const app = $('#app');
  if (app) {
    app.innerHTML =
      head() +
      (ui.tab === 'train'
        ? ui.edit
          ? editor()
          : ui.summary
            ? summary()
            : train()
        : ui.tab === 'history'
          ? ui.exView
            ? exDetail()
            : history()
          : data());
  }
  syncRestBar();
  syncWakeLock();
  window.scrollTo(0, scroll);
}

export function platesFor(ex: Exercise, st: ExerciseSessionState): string {
  if (
    (st.unit !== 'kg' && st.unit !== 'lbs') ||
    !/barbell|squat|deadlift|hip thrust|bench press/i.test(ex.name) ||
    /goblet|db|dumbbell|bulgarian|air|romanian/i.test(ex.name)
  ) {
    return '';
  }
  const S = getState();
  const isLbs = st.unit === 'lbs';
  const bar = isLbs ? (S.settings.barLbs ?? 45) : (S.settings.barKg ?? 20);
  const unitTxt = isLbs ? 'lb' : 'kg';
  const r = st.rows.find(x => !x.done) || st.rows[0];
  const w = +(r && r.w) || 0;
  if (w < bar) return '';
  let side = Math.round(((w - bar) / 2) * 100) / 100;
  if (side === 0) return `${bar} ${unitTxt} bar · empty`;
  const plates = isLbs ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
  const out: number[] = [];
  plates.forEach(p => {
    while (side + 1e-6 >= p) {
      out.push(p);
      side -= p;
    }
  });
  return out.length && side < 0.01 ? `${bar} ${unitTxt} bar · ${out.join('+')} /side` : '';
}

function feelSection(feel?: number, note?: string): string {
  return `<div class="feel-box">
    <span class="label">How did it feel?</span>
    <div class="feel-row">${FEELS.map(
      f =>
        `<button class="feel-btn ${feel === f.v ? 'on' : ''}" data-a="feel" data-v="${f.v}" aria-label="${f.l}">${feelIcon(f.v, 20)}<span class="fl">${f.l}</span></button>`,
    ).join('')}</div>
    <input placeholder="Note (sleep, energy, weights...)" value="${esc(note || '')}" data-in="snote" aria-label="Workout note">
  </div>`;
}

function summary(): string {
  const m = mode();
  const d = m && dayOf(m);
  if (!m || !d) return '';
  if (m.type === 'strength') {
    const s = strengthSession(d);
    const allEx = [...d.exercises, ...(s.extra || [])];
    const doneEntries = allEx
      .map(ex => {
        const st = s.ex[ex.id];
        const sets = st ? st.rows.filter(r => r.done) : [];
        return sets.length ? { ex, st, sets } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const totalSets = doneEntries.reduce((a, e) => a + e.sets.filter(r => !r.warmup).length, 0);
    const elapsedSec = s.activeAt ? Math.max(0, Math.round((Date.now() - s.activeAt) / 1000)) : 0;
    const rows = doneEntries
      .map(
        ({ ex, st, sets }) =>
          `<div class="sum-row"><span class="nm">${esc(ex.name)}</span><span class="num dim">${sets.map(r => `${r.warmup ? 'W ' : ''}${fmtN(r.w)}×${r.r}`).join('  ')} ${st.unit === 'res' ? 'res' : st.unit}</span></div>`,
      )
      .join('');
    return `<button class="link" data-a="sumback">← Back to workout</button>
      <div class="h2" style="margin-top:4px">Workout Summary</div>
      <div class="label">${esc(m.name)} · ${esc(d.name)}</div>
      <div class="stats">
        <div><span class="label">Exercises</span><span class="v">${doneEntries.length}</span></div>
        <div><span class="label">Sets</span><span class="v">${totalSets}</span></div>
        <div><span class="label">Elapsed</span><span class="v">${elapsedSec ? mmss(elapsedSec) : '–'}</span></div>
      </div>
      <div class="sum-list">${rows}</div>
      ${feelSection(s.feel, s.sessionNote)}
      <div class="finish"><button class="btn acc block" data-a="confirmlog">Save workout</button></div>`;
  } else {
    const s = amrapSession(d, m);
    const elapsed = Math.max(0, s.dur - s.left);
    const wStr = s.w > 0 ? `${fmtN(s.w)} ${s.unit || 'kg'}` : '–';
    const rStr = `${s.rounds}${s.partial ? '+' + esc(s.partial) : ''}`;
    const items = d.exercises.map(ex => `<div class="sum-row"><span class="dim">${esc(ex.name)}</span></div>`).join('');
    return `<button class="link" data-a="sumback">← Back to workout</button>
      <div class="h2" style="margin-top:4px">Workout Summary</div>
      <div class="label">${esc(m.name)} · ${esc(d.name)}</div>
      <div class="stats">
        <div><span class="label">Rounds</span><span class="v">${rStr}</span></div>
        <div><span class="label">Time</span><span class="v">${mmss(elapsed)}</span></div>
        <div><span class="label">Weight</span><span class="v">${esc(wStr)}</span></div>
      </div>
      <div class="sum-list">${items}</div>
      ${feelSection(s.feel, s.note)}
      <div class="finish"><button class="btn acc block" data-a="confirmlog">Save AMRAP</button></div>`;
  }
}

function head(): string {
  const S = getState();
  const pills = S.modes
    .map(
      m =>
        `<button class="pill ${m.id === S.activeMode ? 'on' : ''}" data-a="mode" data-id="${m.id}">${esc(m.name)}</button>`,
    )
    .join('');
  const m = mode();
  const d = m && dayOf(m);
  const sess = d && S.sessions[d.id];
  const elap =
    ui.tab === 'train' && !ui.edit && !ui.summary && sess && sess.activeAt
      ? `<span class="elap" id="elap">${mmss((Date.now() - sess.activeAt) / 1000)}</span>`
      : '';
  return (
    `<div class="mast"><span class="mark">Bell<i>&amp;</i>Bar</span><span><span class="label">${new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>${elap}</span></div>` +
    (ui.tab === 'train' && !ui.summary
      ? `<div class="pills">${pills}<button class="pill add" data-a="newmode">+ New Program</button></div>`
      : '')
  );
}

function train(): string {
  const m = mode();
  if (!m) return '<div class="empty">No programs yet.</div>';
  const d = dayOf(m);
  const bar = `<div class="modebar"><span class="label">${m.type === 'strength' ? (m.days.length === 2 ? 'Strength · ABA / BAB' : 'Strength') : 'AMRAP / Timed'}</span><button class="link" data-a="edit">Edit program</button></div>`;
  if (!d) return bar + '<div class="empty">This program has no days. Edit it to add one.</div>';
  const days = `<div class="days">${m.days.map(x => `<button class="day ${x.id === d.id ? 'on' : ''}" data-a="day" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>`;
  return bar + days + (m.type === 'strength' ? strength(m, d) : amrap(m, d));
}

function strength(m: ProgramMode, d: WorkoutDay): string {
  const s = strengthSession(d);
  const allItems: Array<{ ex: Exercise; isExtra: boolean }> = [
    ...d.exercises.map(ex => ({ ex, isExtra: false })),
    ...(s.extra || []).map(ex => ({ ex, isExtra: true })),
  ];
  if (!allItems.length) {
    return '<div class="empty">No exercises. Edit the program or add one for today.</div>' +
      '<button class="btn block" data-a="addextra">+ Add exercise for today</button>';
  }
  const list = allItems
    .map(({ ex, isExtra }) => {
      const st = s.ex[ex.id];
      const workRows = st.rows.filter(r => !r.warmup);
      const done = workRows.filter(r => r.done).length;
      const open = ui.open === ex.id;
      const full = workRows.length > 0 && done === workRows.length;
      const hasWarm = st.rows.some(r => r.warmup);
      let body = '';
      if (open) {
        const l = lastFor(ex);
        const pl = platesFor(ex, st);
        const lastTxt = l
          ? l.sets.map(p => `${fmtN(p[0])}×${p[1]}`).join('  ') +
            ' ' +
            unitLabel(l.unit || ex.unit) +
            (l.note ? ' · ' + esc(l.note) : '')
          : 'no previous session';
        const extraHead = isExtra
          ? `<div class="field" style="margin:0 0 10px"><span class="label">Exercise name (today only)</span><input value="${esc(ex.name)}" placeholder="Exercise name" data-in="extraname" data-e="${ex.id}" aria-label="One-off exercise name"></div>`
          : '';
        let workIdx = 0;
        const rowHtml = st.rows
          .map((r, i) => {
            const label = r.warmup ? 'W' : String(++workIdx);
            const aria = r.warmup ? `Complete warm-up set ${i + 1}` : `Complete set ${workIdx}`;
            return `<div class="set ${r.done ? 'done' : !r.edited ? 'prefill' : ''}">
          <button class="chk ${r.warmup ? 'warm' : ''} ${r.done ? 'on' : ''}" data-a="chk" data-e="${ex.id}" data-i="${i}" aria-label="${aria}">${label}</button>
          <div class="stp"><button data-a="adj" data-e="${ex.id}" data-i="${i}" data-f="w" data-s="-1">−</button><input class="num" inputmode="decimal" value="${fmtN(r.w)}" data-in="set" data-e="${ex.id}" data-i="${i}" data-f="w"><button data-a="adj" data-e="${ex.id}" data-i="${i}" data-f="w" data-s="1">+</button></div>
          <div class="stp"><button data-a="adj" data-e="${ex.id}" data-i="${i}" data-f="r" data-s="-1">−</button><input class="num" inputmode="numeric" value="${r.r}" data-in="set" data-e="${ex.id}" data-i="${i}" data-f="r"><button data-a="adj" data-e="${ex.id}" data-i="${i}" data-f="r" data-s="1">+</button></div>
        </div>`;
          })
          .join('');
        body = `<div class="exb">
        ${extraHead}
        <div class="last"><span class="label">Last</span><span class="num">${lastTxt}</span>${l && l.ts ? `<span class="dim small">${dateStr(l.ts)}</span>` : ''}<button class="qpill ${ui.ill === ex.id ? 'on' : ''}" data-a="ill" data-e="${ex.id}" aria-label="Show illustration">? Form</button></div>
        ${illPanel(ex, m)}
        <div class="cols"><span></span><span class="label" style="text-align:center">${unitLabel(st.unit)}</span><span class="label" style="text-align:center">reps</span></div>
        ${rowHtml}
        <button class="plates" id="pl-${ex.id}" data-a="cyclebar" data-u="${st.unit}" title="Tap to switch bar weight" ${pl ? '' : 'style="display:none"'}>${pl}</button>
        <div class="row2">
          <div class="seg">${UNITS.map(u => `<button class="${st.unit === u ? 'on' : ''}" data-a="unit" data-e="${ex.id}" data-u="${u}">${u}</button>`).join('')}</div>
          <select data-in="rest" data-e="${ex.id}" aria-label="Rest">${[60, 90, 120, 150, 180].map(v => `<option value="${v}" ${st.rest == v ? 'selected' : ''}>Rest ${v}s</option>`).join('')}</select>
        </div>
        <input placeholder="Note (e.g. 2×20 kg)" value="${esc(st.note)}" data-in="note" data-e="${ex.id}">
        <div class="tools" style="flex-wrap:wrap"><button class="btn" data-a="addwarm" data-e="${ex.id}">+ Warm-up</button>${hasWarm ? `<button class="btn" data-a="rmwarm" data-e="${ex.id}">− Warm-up</button>` : ''}<button class="btn" data-a="addset" data-e="${ex.id}">+ Set</button><button class="btn" data-a="rmset" data-e="${ex.id}">− Set</button>${isExtra ? `<button class="link" data-a="rmextra" data-e="${ex.id}" style="margin-left:auto;color:var(--danger)">Remove</button>` : ''}</div>
      </div>`;
      }
      return `<div class="ex ${full ? 'full' : ''}"><div class="exh"><button class="exo" data-a="open" data-e="${ex.id}"><span class="nm">${esc(ex.name)}${isExtra ? '<span class="ex-extra-tag">today</span>' : ''}</span><span class="tg num">${ex.sets}×${esc(ex.reps)}</span><span class="pg num">${done}/${workRows.length}</span></button></div>${body}</div>`;
    })
    .join('');

  const any = allItems.some(({ ex }) => s.ex[ex.id].rows.some(r => r.done));
  return (
    list +
    `<button class="btn block" data-a="addextra" style="margin-top:12px">+ Add exercise for today</button>` +
    `<div class="finish"><button class="btn fill block" data-a="finish" ${any ? '' : 'style="opacity:.4"'}>Finish &amp; log workout</button><div class="tools"><button class="link" data-a="discard">Discard session</button></div></div>`
  );
}

function amrap(m: ProgramMode, d: WorkoutDay): string {
  const S = getState();
  const s = amrapSession(d, m);
  const run = !!s.endAt;
  const over = !!s.fired.end && !s.left;
  const l = lastAmrap(d);
  const items = d.exercises
    .map(
      ex =>
        `<li><div class="trow"><button class="tk ${s.checks[ex.id] ? 'on' : ''}" data-a="tick" data-e="${ex.id}"><span class="bx"></span>${esc(ex.name)}</button>${qBtn(ex.id)}</div>${illPanel(ex, m)}</li>`,
    )
    .join('');

  return `<div class="clock ${run ? 'run' : ''} ${over ? 'end' : ''}" id="clock" data-id="${d.id}">${mmss(s.left)}</div>
  <div class="ctrl">
    <button class="btn ${run ? '' : 'acc'}" data-a="${run ? 'pause' : 'start'}">${run ? 'Pause' : s.left < s.dur && s.left > 0 ? 'Resume' : 'Start'}</button>
    <button class="btn" data-a="reset">Reset</button>
    <button class="btn" data-a="mute">${S.settings.sound ? 'Sound' : 'Muted'}</button>
  </div>
  ${run ? '' : `<div class="dur"><span class="label">Duration (min)</span><input class="num" inputmode="numeric" value="${Math.round(s.dur / 60)}" data-in="dur"></div>`}
  <ul class="todo">${items}</ul>
  <div class="rounds"><button class="round" data-a="round"><span class="big">${s.rounds}</span><span class="sub">+1 Round</span></button>
  <button class="minus" data-a="unround" aria-label="Remove one round" ${s.rounds ? '' : 'disabled'}>−1</button></div>
  ${l ? `<div class="dim small">Last: <span class="num">${l.rounds}${l.partial ? ' + ' + esc(l.partial) : ''}</span> rounds${l.weight ? ' · ' + esc(l.weight) : ''}${l.note ? ' · ' + esc(l.note) : ''} · ${dateStr(l.ts)}</div>` : ''}
  <div class="row2" style="margin-top:16px;align-items:center">
    <div class="stp"><button data-a="awadj" data-s="-1">−</button><input class="num" inputmode="decimal" placeholder="0" value="${s.w ? fmtN(s.w) : ''}" data-in="aw" aria-label="Weight"><button data-a="awadj" data-s="1">+</button></div>
    <div class="seg">${(['kg', 'lbs'] as const).map(u => `<button class="${(s.unit || 'kg') === u ? 'on' : ''}" data-a="awunit" data-u="${u}">${u}</button>`).join('')}</div>
  </div>
  <div class="field" style="margin-top:0"><input class="num" inputmode="numeric" placeholder="Partial reps" value="${esc(s.partial)}" data-in="partial"></div>
  <div class="finish"><button class="btn fill block" data-a="finish">Finish &amp; log AMRAP</button><div class="tools"><button class="link" data-a="discard">Discard session</button></div></div>`;
}

function progList(): string {
  const S = getState();
  const exMap = new Map<
    string,
    { k: string; n: string; unit: string; pts: Array<{ ts: number; e1: number; w: number; r: number }> }
  >();
  const amMap = new Map<
    string,
    {
      k: string;
      n: string;
      m: string;
      pts: Array<{ ts: number; r: number; raw: number; part: string; wt: string }>;
    }
  >();

  S.history.forEach(h => {
    if (h.type === 'amrap') {
      const k = h.dayId || key(h.dayName);
      if (!amMap.has(k)) amMap.set(k, { k, n: h.dayName, m: h.modeName, pts: [] });
      amMap.get(k)!.pts.push({
        ts: h.ts,
        r: h.rounds + (parseInt(h.partial, 10) ? 0.5 : 0),
        raw: h.rounds,
        part: h.partial,
        wt: h.weight,
      });
    } else {
      h.entries.forEach(e => {
        const workSets = e.sets.filter(s => !s.warmup);
        if (!workSets.length) return;
        const k = key(e.name);
        const best = workSets.reduce(
          (b, s) => (e1rm(s.w, s.r) > e1rm(b.w, b.r) ? s : b),
          workSets[0],
        );
        if (!exMap.has(k)) exMap.set(k, { k, n: e.name, unit: e.unit, pts: [] });
        const o = exMap.get(k)!;
        o.unit = e.unit;
        o.pts.push({ ts: h.ts, e1: e1rm(best.w, best.r), w: best.w, r: best.r });
      });
    }
  });

  const exRows = [...exMap.values()]
    .sort(
      (a, b) =>
        b.pts.length - a.pts.length || b.pts[b.pts.length - 1].ts - a.pts[a.pts.length - 1].ts,
    )
    .map(o => {
      const f = o.pts[0].e1;
      const l = o.pts[o.pts.length - 1];
      const pct = o.pts.length > 1 && f > 0 ? Math.round(((l.e1 - f) / f) * 100) : null;
      const u = o.unit === 'res' ? '' : ' ' + o.unit;
      const dl = pct == null ? '–' : pct > 0 ? `+${pct}%` : pct < 0 ? `${pct}%` : '0%';
      return `<button class="prog" data-a="exview" data-k="${esc(o.k)}" data-n="${esc(o.n)}"><span>${esc(o.n)}<div class="d num">${fmtN(l.w)}×${l.r}${u} · e1RM ${fmtV(l.e1)}${u} · ${o.pts.length}×</div></span><span class="dl ${pct && pct > 0 ? 'up' : ''}">${dl}</span>${miniSpark(o.pts.map(p => p.e1))}</button>`;
    })
    .join('');

  const amRows = [...amMap.values()]
    .map(o => {
      const f = o.pts[0].raw;
      const l = o.pts[o.pts.length - 1];
      const d = l.raw - f;
      const dl = o.pts.length > 1 ? (d > 0 ? `+${d} rds` : d < 0 ? `${d} rds` : '0') : '–';
      return `<button class="prog" data-a="amview" data-k="${esc(o.k)}" data-n="${esc(o.n)}"><span>${esc(o.n)}<div class="d num">${l.raw}${l.part ? '+' + esc(l.part) : ''} rds${l.wt ? ' · ' + esc(l.wt) : ''} · ${o.pts.length}×</div></span><span class="dl ${d > 0 ? 'up' : ''}">${dl}</span>${miniSpark(o.pts.map(p => p.raw))}</button>`;
    })
    .join('');

  return (
    (exRows ? `<div class="label" style="margin:14px 0 4px">Strength · tap for full chart</div>${exRows}` : '') +
    (amRows ? `<div class="label" style="margin:18px 0 4px">AMRAP Circuits</div>${amRows}` : '')
  );
}

function history(): string {
  const S = getState();
  if (!S.history.length) {
    return '<div class="empty">Nothing logged yet.<br>Finish a workout and it shows up here.</div>';
  }
  const sw = `<div class="seg" style="margin-bottom:12px"><button class="${ui.htab === 'prog' ? 'on' : ''}" data-a="htab" data-t="prog">Progression</button><button class="${ui.htab === 'log' ? 'on' : ''}" data-a="htab" data-t="log">Log</button></div>`;
  if (ui.htab === 'prog') return `<div class="h2">History</div>${sw}${feelChart()}${progList()}`;

  const bestSoFar: Record<string, number> = {};
  const prs = new Set<string>();
  S.history.forEach(h => {
    if (h.type !== 'strength') return;
    h.entries.forEach(e => {
      const workSets = e.sets.filter(s => !s.warmup);
      if (!workSets.length) return;
      const k = key(e.name);
      const mx = Math.max(0, ...workSets.map(s => e1rm(s.w, s.r)));
      if (mx > (bestSoFar[k] || 0)) {
        if (bestSoFar[k]) prs.add(`${h.id}:${k}`);
        bestSoFar[k] = mx;
      }
    });
  });

  const rows = S.history
    .slice()
    .reverse()
    .map(h => {
      const open = ui.openLog === h.id;
      const editing = open && ui.editLog === h.id;
      let sum: string;
      let body = '';
      if (h.type === 'amrap') {
        sum = `${h.rounds}${h.partial ? '+' + esc(h.partial) : ''} rds`;
        if (editing) {
          body = `<div class="log-ed">
            <div class="modebar" style="padding-top:0"><span class="label">Edit AMRAP entry</span><button class="link acc" data-a="editlogdone">Done</button></div>
            <div class="field" style="margin-top:6px"><span class="label">Rounds</span>
              <div class="stp"><button data-a="hlramrap" data-id="${h.id}" data-s="-1">−</button><input class="num" inputmode="numeric" value="${h.rounds}" data-in="hlamrap" data-id="${h.id}" data-f="rounds" aria-label="Rounds"><button data-a="hlramrap" data-id="${h.id}" data-s="1">+</button></div>
            </div>
            <div class="row2" style="margin-top:8px">
              <div><span class="label" style="display:block;margin-bottom:4px">Partial reps</span><input class="num" inputmode="numeric" placeholder="0" value="${esc(h.partial)}" data-in="hlamrap" data-id="${h.id}" data-f="partial" aria-label="Partial reps"></div>
              <div><span class="label" style="display:block;margin-bottom:4px">Weight</span><input placeholder="e.g. 16 kg" value="${esc(h.weight || '')}" data-in="hlamrap" data-id="${h.id}" data-f="weight" aria-label="Weight"></div>
            </div>
            <div class="field" style="margin-bottom:4px"><span class="label">How did it feel?</span><div class="feel-row">${FEELS.map(f => `<button class="feel-btn ${h.feel === f.v ? 'on' : ''}" data-a="hlfeel" data-id="${h.id}" data-v="${f.v}" aria-label="${f.l}">${feelIcon(f.v, 18)}<span class="fl">${f.l}</span></button>`).join('')}</div><input placeholder="Note" value="${esc(h.note || '')}" data-in="hlamrap" data-id="${h.id}" data-f="note" aria-label="Workout note"></div>
            <div class="tools"><button class="link" data-a="dellog" data-id="${h.id}" style="color:var(--danger)">Delete entry</button></div>
          </div>`;
        } else {
          body =
            `<div class="ln"><span>${mmss(h.elapsed || h.dur)} of ${mmss(h.dur)}</span><span class="dim">${esc(h.weight || '')}</span></div>` +
            (h.note ? `<div class="ln dim">“${esc(h.note)}”</div>` : '') +
            (h.items || []).map(n => `<div class="ln dim">${esc(n)}</div>`).join('');
        }
      } else {
        sum = `${h.entries.reduce((a, e) => a + e.sets.filter(s => !s.warmup).length, 0)} sets`;
        if (editing) {
          const exBlocks = h.entries
            .map(
              (e, ei) => `<div class="log-ed-ex">
              <div class="log-ed-head"><span class="nm">${esc(e.name)}</span></div>
              <div class="cols"><span></span><span class="label" style="text-align:center">${unitLabel(e.unit)}</span><span class="label" style="text-align:center">reps</span></div>
              ${e.sets
                .map(
                  (s, si) => `<div class="set">
                <button class="rm" data-a="hlrmset" data-id="${h.id}" data-ei="${ei}" data-si="${si}" aria-label="Remove set ${si + 1}" ${e.sets.length <= 1 ? 'disabled' : ''}>${e.sets.length > 1 ? '✕' : si + 1}</button>
                <div class="stp"><button data-a="hladj" data-id="${h.id}" data-ei="${ei}" data-si="${si}" data-f="w" data-s="-1">−</button><input class="num" inputmode="decimal" value="${fmtN(s.w)}" data-in="hlset" data-id="${h.id}" data-ei="${ei}" data-si="${si}" data-f="w" aria-label="${esc(e.name)} set ${si + 1} weight"><button data-a="hladj" data-id="${h.id}" data-ei="${ei}" data-si="${si}" data-f="w" data-s="1">+</button></div>
                <div class="stp"><button data-a="hladj" data-id="${h.id}" data-ei="${ei}" data-si="${si}" data-f="r" data-s="-1">−</button><input class="num" inputmode="numeric" value="${s.r}" data-in="hlset" data-id="${h.id}" data-ei="${ei}" data-si="${si}" data-f="r" aria-label="${esc(e.name)} set ${si + 1} reps"><button data-a="hladj" data-id="${h.id}" data-ei="${ei}" data-si="${si}" data-f="r" data-s="1">+</button></div>
              </div>`,
                )
                .join('')}
              <div class="row2" style="margin:8px 0">
                <div class="seg">${UNITS.map(u => `<button class="${e.unit === u ? 'on' : ''}" data-a="hlunit" data-id="${h.id}" data-ei="${ei}" data-u="${u}">${u}</button>`).join('')}</div>
                <button class="btn" data-a="hladdset" data-id="${h.id}" data-ei="${ei}">+ Set</button>
              </div>
              <input placeholder="Note" value="${esc(e.note || '')}" data-in="hlnote" data-id="${h.id}" data-ei="${ei}" aria-label="${esc(e.name)} note">
            </div>`,
            )
            .join('');
          body = `<div class="log-ed">
            <div class="modebar" style="padding-top:0"><span class="label">Edit workout</span><button class="link acc" data-a="editlogdone">Done</button></div>
            ${exBlocks}
            <div class="field" style="margin-bottom:4px"><span class="label">How did it feel?</span><div class="feel-row">${FEELS.map(f => `<button class="feel-btn ${h.feel === f.v ? 'on' : ''}" data-a="hlfeel" data-id="${h.id}" data-v="${f.v}" aria-label="${f.l}">${feelIcon(f.v, 18)}<span class="fl">${f.l}</span></button>`).join('')}</div><input placeholder="Note" value="${esc(h.sessionNote || '')}" data-in="hlsnote" data-id="${h.id}" aria-label="Workout note"></div>
            <div class="tools"><button class="link" data-a="dellog" data-id="${h.id}" style="color:var(--danger)">Delete entry</button></div>
          </div>`;
        } else {
          body =
            (h.sessionNote ? `<div class="ln dim">“${esc(h.sessionNote)}”</div>` : '') +
            h.entries
              .map(
                e =>
                  `<div class="ln"><button data-a="exview" data-k="${esc(key(e.name))}" data-n="${esc(e.name)}">${esc(e.name)}${prs.has(`${h.id}:${key(e.name)}`) ? '<span class="pr">PR</span>' : ''}</button><span class="num dim">${e.sets.map(s => `${s.warmup ? 'W ' : ''}${fmtN(s.w)}×${s.r}`).join(' ')} ${e.unit === 'res' ? 'res' : e.unit}</span></div>`,
              )
              .join('');
        }
      }
      if (open && !editing) {
        body += `<div class="tools"><button class="link acc" data-a="editlog" data-id="${h.id}">Edit entry</button><button class="link" data-a="dellog" data-id="${h.id}" style="color:var(--danger)">Delete entry</button></div>`;
      }
      const d = new Date(h.ts);
      const fm = feelMeta(h.feel);
      return `<div class="log"><button class="logh" data-a="log" data-id="${h.id}"><span class="d">${d.toLocaleDateString(undefined, { day: '2-digit' })}<br>${d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</span><span class="t">${esc(h.dayName)}<br><span class="dim small">${esc(h.modeName)}</span></span><span class="num dim small feel-badge" ${fm ? `title="${fm.l}"` : ''}>${fm ? feelIcon(h.feel, 15) : ''}${sum}</span></button>${open ? `<div class="logb ${editing ? 'editing' : ''}">${body}</div>` : ''}</div>`;
    })
    .join('');

  return `<div class="h2">History</div>${sw}` + weekChart() + rows;
}

const METRICS = [
  ['e1', 'e1RM'],
  ['top', 'Top'],
  ['vol', 'Volume'],
  ['reps', 'Reps'],
] as const;

function exDetail(): string {
  const S = getState();
  const ev = ui.exView!;
  if (ev.amrap) {
    const k = ev.k;
    const pts = S.history.filter(
      (h): h is Extract<typeof h, { type: 'amrap' }> =>
        h.type === 'amrap' && (h.dayId === k || key(h.dayName) === k),
    );
    const numW = (p: (typeof pts)[number]) => {
      const m = p.weight && String(p.weight).match(/[\d.]+/);
      return m ? parseFloat(m[0]) : 0;
    };
    const am = ui.cm === 'aw' ? 'aw' : 'rd';
    const hasW = pts.some(p => numW(p) > 0);
    const items = pts.map(p => ({
      lab: dateStr(p.ts).replace(/ \d{4}$/, ''),
      v: am === 'aw' ? numW(p) : p.rounds,
      tip: dateStr(p.ts),
    }));
    const sel = items.length ? Math.min(ui.cp == null ? items.length - 1 : ui.cp, items.length - 1) : -1;
    const f = items.length ? items[0].v : 0;
    const l = items.length ? items[items.length - 1].v : 0;
    const best = items.length ? Math.max(...items.map(i => i.v)) : 0;
    const d = l - f;
    const unitTxt = am === 'aw' ? 'kg' : 'rds';
    const dTxt =
      items.length > 1 ? `${d > 0 ? '+' : d < 0 ? '−' : ''}${fmtV(Math.abs(d))} ${unitTxt}` : '–';
    const stats = `<div class="stats"><div><span class="label">Change</span><span class="v">${dTxt}</span></div><div><span class="label">Best</span><span class="v">${fmtV(best)} ${unitTxt}</span></div><div><span class="label">Sessions</span><span class="v">${items.length}</span></div></div>`;
    const chart = items.length
      ? `<div class="rd"><span class="dim">${items[sel].tip}</span><span><b>${fmtV(items[sel].v)}</b> <span class="dim">${am === 'aw' ? 'weight' : 'rounds'}</span></span></div>` +
        chartSvg(items, am === 'aw' ? 'line' : 'bar', sel, 'cpt', am !== 'aw')
      : '';
    const rows = pts
      .slice()
      .reverse()
      .map(
        p =>
          `<tr><td>${dateStr(p.ts)}</td><td class="num">${p.rounds}${p.partial ? '+' + esc(p.partial) : ''} rds</td><td class="num">${esc(p.weight || '–')}</td></tr>`,
      )
      .join('');
    return `<button class="link" data-a="exback">← History</button><div class="h2" style="margin-top:0">${esc(ev.n)}</div>
    ${hasW ? `<div class="seg" style="margin-bottom:10px"><button class="${am === 'rd' ? 'on' : ''}" data-a="cm" data-m="rd">Rounds</button><button class="${am === 'aw' ? 'on' : ''}" data-a="cm" data-m="aw">Weight</button></div>` : ''}
    <div class="label">${am === 'aw' ? 'Weight used' : 'Rounds per session'}</div>${stats}${chart}<table><tr><th>Date</th><th>Rounds</th><th>Weight</th></tr>${rows}</table>`;
  }

  const k = ev.k;
  const pts: Array<{
    ts: number;
    unit: string;
    sets: Array<{ w: number; r: number }>;
    e1: number;
    top: number;
    vol: number;
    reps: number;
  }> = [];

  S.history.forEach(h => {
    if (h.type !== 'strength') return;
    h.entries.forEach(e => {
      if (key(e.name) !== k) return;
      const workSets = e.sets.filter(s => !s.warmup);
      if (!workSets.length) return;
      const best = workSets.reduce(
        (b, s) => (e1rm(s.w, s.r) > e1rm(b.w, b.r) ? s : b),
        workSets[0],
      );
      const num = (v: number) => +v || 0;
      pts.push({
        ts: h.ts,
        unit: e.unit,
        sets: workSets,
        e1: e1rm(best.w, best.r),
        top: Math.max(0, ...workSets.map(s => num(s.w))),
        vol: workSets.reduce((a, s) => a + num(s.w) * num(s.r), 0),
        reps: Math.max(0, ...workSets.map(s => num(s.r))),
      });
    });
  });

  const m = (['e1', 'top', 'vol', 'reps'].includes(ui.cm) ? ui.cm : 'e1') as
    | 'e1'
    | 'top'
    | 'vol'
    | 'reps';
  const unit = pts.length ? pts[pts.length - 1].unit : '';
  const line = m === 'e1' || m === 'top';
  const items = pts.map(p => ({
    lab: dateStr(p.ts).replace(/ \d{4}$/, ''),
    v: Math.round(p[m] * 10) / 10,
    tip: dateStr(p.ts),
  }));
  const sel = items.length ? Math.min(ui.cp == null ? items.length - 1 : ui.cp, items.length - 1) : -1;
  const uTxt = m === 'reps' ? 'reps' : unit === 'res' ? '' : unit;
  const name = {
    e1: 'Estimated 1RM · Epley',
    top: 'Top weight',
    vol: 'Volume · weight × reps',
    reps: 'Best reps in a set',
  }[m];

  let chart = '';
  let stats = '';
  if (items.length) {
    const f = items[0].v;
    const l = items[items.length - 1].v;
    const best = Math.max(...items.map(i => i.v));
    const d = l - f;
    const dTxt =
      items.length > 1
        ? `${d > 0 ? '+' : d < 0 ? '−' : ''}${fmtV(Math.abs(d))}${f > 0 ? ` (${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(Math.round((d / f) * 100))}%)` : ''}`
        : '–';
    stats = `<div class="stats"><div><span class="label">Change</span><span class="v">${dTxt}</span></div><div><span class="label">Best</span><span class="v">${fmtV(best)}</span></div><div><span class="label">Sessions</span><span class="v">${items.length}</span></div></div>`;
    chart =
      `<div class="rd"><span class="dim">${items[sel].tip}</span><span><b>${fmtV(items[sel].v)}</b> <span class="dim">${uTxt}</span></span></div>` +
      chartSvg(items, line ? 'line' : 'bar', sel, 'cpt') +
      (items.length < 2 ? '<div class="dim small">Log it again to see a trend.</div>' : '');
  } else {
    chart = '<div class="dim small" style="padding:10px 0">No sessions logged yet.</div>';
  }

  const rows = pts
    .slice()
    .reverse()
    .map(
      p =>
        `<tr><td>${dateStr(p.ts)}</td><td class="num">${p.sets.map(s => `${fmtN(s.w)}×${s.r}`).join(' ')}</td><td class="num">${p.e1 ? Math.round(p.e1 * 10) / 10 : '–'}</td></tr>`,
    )
    .join('');

  return `<button class="link" data-a="exback">← History</button><div class="h2" style="margin-top:0">${esc(ev.n)}</div>
  <div class="seg">${METRICS.map(x => `<button class="${m === x[0] ? 'on' : ''}" data-a="cm" data-m="${x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="label" style="margin-top:12px">${name}</div>${stats}${chart}
  <table><tr><th>Date</th><th>Sets (w×r)</th><th>e1RM</th></tr>${rows}</table>`;
}

function data(): string {
  const S = getState();
  const sw = (k: 'sound' | 'vibrate' | 'wakeLock', label: string) =>
    `<label data-a="set" data-k="${k}"><span>${label}</span><span class="sw ${S.settings[k] ? 'on' : ''}"></span></label>`;
  const backendLabel = storage.backend === 'indexeddb' ? 'IndexedDB' : 'localStorage';
  const barKg = S.settings.barKg ?? 20;
  const barLbs = S.settings.barLbs ?? 45;
  return `<div class="h2">Data</div>
  <p class="dim">Everything lives offline on this device (${backendLabel}). Export to keep your own copy or move devices.</p>
  <div class="btnrow"><button class="btn fill" data-a="expjson">Export JSON</button><button class="btn" data-a="expcsv">Export CSV</button><button class="btn" data-a="impjson">Import JSON</button></div>
  <p class="dim small">JSON contains all programs, sessions and history. CSV contains history only. Import replaces current data.</p>
  <div class="h2">Settings</div><div class="set-list">${sw('wakeLock', 'Keep screen awake while training')}${sw('sound', 'Timer sounds')}${sw('vibrate', 'Vibration')}</div>
  <div class="set-row"><span>Barbell (kg)</span><div class="seg">${[20, 15, 10].map(v => `<button class="${barKg === v ? 'on' : ''}" data-a="barkg" data-v="${v}">${v} kg</button>`).join('')}</div></div>
  <div class="set-row"><span>Barbell (lbs)</span><div class="seg">${[45, 35, 15].map(v => `<button class="${barLbs === v ? 'on' : ''}" data-a="barlbs" data-v="${v}">${v} lb</button>`).join('')}</div></div>
  <div class="btnrow" style="margin-top:24px"><button class="btn warn" data-a="wipe">Erase all data</button></div>`;
}

function editor(): string {
  const m = mode();
  if (!m) return '';
  const days = m.days
    .map(
      (d, di) => `<div class="dayed">
    <div class="field" style="margin-top:0"><span class="label">Day ${di + 1}</span>
      <div class="r1" style="padding-top:6px"><input value="${esc(d.name)}" data-in="dname" data-d="${d.id}"><button class="sq" data-a="dmove" data-d="${d.id}" data-s="-1" aria-label="Move up">↑</button><button class="sq" data-a="dmove" data-d="${d.id}" data-s="1" aria-label="Move down">↓</button><button class="sq" data-a="ddel" data-d="${d.id}" aria-label="Delete day">✕</button></div></div>
    ${m.type === 'amrap' ? `<div class="field"><span class="label">Default timer (min)</span><input class="num" inputmode="numeric" value="${d.dur || 20}" data-in="ddur" data-d="${d.id}"></div>` : ''}
    ${d.exercises
      .map(
        ex => `<div class="exed">
      <div class="r1"><input value="${esc(ex.name)}" placeholder="Exercise" data-in="ename" data-d="${d.id}" data-e="${ex.id}"><button class="sq" data-a="emove" data-d="${d.id}" data-e="${ex.id}" data-s="-1" aria-label="Move up">↑</button><button class="sq" data-a="emove" data-d="${d.id}" data-e="${ex.id}" data-s="1" aria-label="Move down">↓</button><button class="sq" data-a="edel" data-d="${d.id}" data-e="${ex.id}" aria-label="Delete">✕</button></div>
      ${
        m.type === 'strength'
          ? `<div class="r2">
        <div><label>Sets</label><input class="num" inputmode="numeric" value="${ex.sets}" data-in="ef" data-f="sets" data-d="${d.id}" data-e="${ex.id}"></div>
        <div><label>Reps</label><input class="num" value="${esc(ex.reps)}" data-in="ef" data-f="reps" data-d="${d.id}" data-e="${ex.id}"></div>
        <div><label>Weight</label><input class="num" inputmode="decimal" value="${fmtN(ex.weight)}" data-in="ef" data-f="weight" data-d="${d.id}" data-e="${ex.id}"></div>
        <div><label>Unit</label><select data-in="ef" data-f="unit" data-d="${d.id}" data-e="${ex.id}">${UNITS.map(u => `<option ${ex.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div><label>Rest</label><select data-in="ef" data-f="rest" data-d="${d.id}" data-e="${ex.id}">${[60, 90, 120, 150, 180].map(v => `<option ${ex.rest == v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      </div>`
          : ''
      }</div>`,
      )
      .join('')}
    <div class="btnrow"><button class="btn" data-a="eadd" data-d="${d.id}">+ Exercise</button></div></div>`,
    )
    .join('');

  return `<div class="ed"><div class="modebar"><span class="label">Editing program</span><button class="link acc" data-a="editdone">Done</button></div>
  <div class="field"><span class="label">Name</span><input value="${esc(m.name)}" data-in="mname"></div>
  <div class="field"><span class="label">Workout type</span><div class="seg"><button class="${m.type === 'strength' ? 'on' : ''}" data-a="mtype" data-t="strength">Strength</button><button class="${m.type === 'amrap' ? 'on' : ''}" data-a="mtype" data-t="amrap">AMRAP / Timed</button></div></div>
  <div class="field"><span class="label">Illustrations</span><div class="seg"><button class="${!m.female ? 'on' : ''}" data-a="mfemale" data-v="0">Male</button><button class="${m.female ? 'on' : ''}" data-a="mfemale" data-v="1">Female</button></div></div>
  ${days}
  <div class="btnrow"><button class="btn" data-a="dadd">+ Day</button><button class="btn" data-a="mdup">Duplicate program</button><button class="btn warn" data-a="mdel">Delete program</button></div></div>`;
}
