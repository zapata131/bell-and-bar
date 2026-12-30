import { dateStr, esc, getState, ui } from './state';
import type { FeelScore } from './types';

export const FEELS: ReadonlyArray<{ v: FeelScore; l: string }> = [
  { v: 1, l: 'Gassed' },
  { v: 2, l: 'Heavy' },
  { v: 3, l: 'Solid' },
  { v: 4, l: 'Strong' },
  { v: 5, l: 'Peak' },
];

export const feelMeta = (v?: FeelScore) => FEELS.find(f => f.v === v);

/** Minimalist monochrome barbell-plate SVG icon for each feel level (1–5). */
export function feelIcon(v?: FeelScore, size = 24): string {
  if (!v) return '';
  const w = Math.round(size * 1.4);
  const h = size;
  let inner = '';
  switch (v) {
    case 1: // Bare bar (gassed)
      inner = `<line x1="3" y1="12" x2="25" y2="12" stroke-width="1.6"/>
        <line x1="7" y1="9.5" x2="7" y2="14.5" stroke-width="1.6"/>
        <line x1="21" y1="9.5" x2="21" y2="14.5" stroke-width="1.6"/>`;
      break;
    case 2: // 1 plate per side (heavy)
      inner = `<line x1="2" y1="12" x2="26" y2="12" stroke-width="1.6"/>
        <rect x="5" y="7" width="3" height="10" rx="1" fill="currentColor" stroke="none"/>
        <rect x="20" y="7" width="3" height="10" rx="1" fill="currentColor" stroke="none"/>`;
      break;
    case 3: // 2 plates per side (solid)
      inner = `<line x1="2" y1="12" x2="26" y2="12" stroke-width="1.6"/>
        <rect x="4" y="8" width="2.4" height="8" rx="0.8" fill="currentColor" stroke="none"/>
        <rect x="7.4" y="6" width="2.8" height="12" rx="0.8" fill="currentColor" stroke="none"/>
        <rect x="17.8" y="6" width="2.8" height="12" rx="0.8" fill="currentColor" stroke="none"/>
        <rect x="21.6" y="8" width="2.4" height="8" rx="0.8" fill="currentColor" stroke="none"/>`;
      break;
    case 4: // 3 plates per side (strong)
      inner = `<line x1="1.5" y1="12" x2="26.5" y2="12" stroke-width="1.6"/>
        <rect x="3" y="8.5" width="2.1" height="7" rx="0.7" fill="currentColor" stroke="none"/>
        <rect x="5.9" y="6.8" width="2.3" height="10.4" rx="0.7" fill="currentColor" stroke="none"/>
        <rect x="9" y="5" width="2.6" height="14" rx="0.8" fill="currentColor" stroke="none"/>
        <rect x="16.4" y="5" width="2.6" height="14" rx="0.8" fill="currentColor" stroke="none"/>
        <rect x="19.8" y="6.8" width="2.3" height="10.4" rx="0.7" fill="currentColor" stroke="none"/>
        <rect x="22.9" y="8.5" width="2.1" height="7" rx="0.7" fill="currentColor" stroke="none"/>`;
      break;
    case 5: // 3 plates per side + peak spark
      inner = `<path d="M14 1.5 L15.1 4.2 L17.8 5.2 L15.1 6.2 L14 8.9 L12.9 6.2 L10.2 5.2 L12.9 4.2 Z" fill="currentColor" stroke="none"/>
        <line x1="1.5" y1="14" x2="26.5" y2="14" stroke-width="1.6"/>
        <rect x="3" y="10.8" width="2.1" height="6.4" rx="0.7" fill="currentColor" stroke="none"/>
        <rect x="5.9" y="9.2" width="2.3" height="9.6" rx="0.7" fill="currentColor" stroke="none"/>
        <rect x="9" y="7.8" width="2.6" height="12.4" rx="0.8" fill="currentColor" stroke="none"/>
        <rect x="16.4" y="7.8" width="2.6" height="12.4" rx="0.8" fill="currentColor" stroke="none"/>
        <rect x="19.8" y="9.2" width="2.3" height="9.6" rx="0.7" fill="currentColor" stroke="none"/>
        <rect x="22.9" y="10.8" width="2.1" height="6.4" rx="0.7" fill="currentColor" stroke="none"/>`;
      break;
  }
  return `<svg class="feel-ico" width="${w}" height="${h}" viewBox="0 0 28 22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

export interface ChartItem {
  lab: string;
  v: number;
  tip?: string;
  t?: number;
}

const niceStep = (r: number): number => {
  const e = Math.pow(10, Math.floor(Math.log10(r)));
  const f = r / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
};

export const fmtV = (v: number): string => String(Math.round(v * 10) / 10);

export function miniSpark(vs: number[]): string {
  if (vs.length < 2) return '<span class="dim small num" style="text-align:right">1×</span>';
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const rg = hi - lo || 1;
  const W = 64;
  const H = 24;
  const pts = vs
    .map(
      (v, i) =>
        `${(3 + (i * (W - 6)) / (vs.length - 1)).toFixed(1)},${(H - 4 - ((v - lo) / rg) * (H - 8)).toFixed(1)}`,
    )
    .join(' ');
  const last = pts.split(' ').pop()!.split(',');
  return `<svg class="msp" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/><circle cx="${last[0]}" cy="${last[1]}" r="2.2" fill="var(--acc)"/></svg>`;
}

export function chartSvg(
  items: ChartItem[],
  type: 'line' | 'bar',
  sel: number,
  act: string | null,
  int = false,
): string {
  const W = 320;
  const H = 170;
  const L = 38;
  const R = 10;
  const T = 10;
  const B = 24;
  const n = items.length;
  const vs = items.map(i => i.v);
  let lo = type === 'bar' ? 0 : Math.min(...vs);
  let hi = Math.max(...vs);
  if (hi === lo) {
    if (type === 'bar') hi = lo + 1;
    else {
      lo = Math.max(0, lo - 1);
      hi = hi + 1;
    }
  }
  let st = niceStep((hi - lo) / 4);
  if (int) st = Math.max(1, Math.round(st));
  lo = Math.floor(lo / st) * st;
  hi = Math.ceil(hi / st) * st;
  const y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const cw = (W - L - R) / n;
  const x = (i: number) =>
    type === 'bar'
      ? L + cw * (i + 0.5)
      : n === 1
        ? L + (W - L - R) / 2
        : L + (i * (W - L - R)) / (n - 1);

  let g = '';
  for (let v = lo; v <= hi + st / 2; v += st) {
    g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 3}" text-anchor="end">${fmtV(v)}</text>`;
  }
  const maxLab = Math.min(n, 4);
  const idx = new Set<number>();
  for (let j = 0; j < maxLab; j++) {
    idx.add(maxLab === 1 ? 0 : Math.round((j * (n - 1)) / (maxLab - 1)));
  }
  idx.forEach(i => {
    const anchor = i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle';
    const dx = n > 1 && i === 0 ? `dx="-${type === 'bar' ? 0 : 4}"` : '';
    g += `<text x="${x(i)}" y="${H - 8}" text-anchor="${anchor}" ${dx}>${esc(items[i].lab)}</text>`;
  });

  if (type === 'bar') {
    const bw = Math.min(26, cw * 0.62);
    items.forEach((it, i) => {
      const h = Math.max(it.v > 0 ? 1.5 : 0, y(0) - y(it.v));
      g += `<rect class="bar ${i === sel ? 'sel' : ''}" x="${x(i) - bw / 2}" y="${y(0) - h}" width="${bw}" height="${h}" rx="2"/>`;
    });
  } else {
    if (n > 1) {
      g += `<polyline class="ln1" points="${items.map((it, i) => `${x(i)},${y(it.v)}`).join(' ')}"/>`;
    }
    if (sel >= 0) {
      g += `<line class="selx" x1="${x(sel)}" x2="${x(sel)}" y1="${T}" y2="${H - B}"/>`;
    }
    items.forEach((it, i) => {
      g += `<circle class="pt ${i === sel ? 'sel' : ''}" cx="${x(i)}" cy="${y(it.v)}" r="${i === sel ? 4 : 3}"/>`;
    });
  }

  if (act) {
    items.forEach((_it, i) => {
      g += `<rect class="hit" data-a="${act}" data-i="${i}" x="${x(i) - Math.max(cw / 2, 12)}" y="0" width="${Math.max(cw, 24)}" height="${H - B}"/>`;
    });
  }
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart">${g}</svg>`;
}

const wkStart = (ts: number): number => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

export function weekChart(): string {
  const S = getState();
  const w0 = wkStart(Date.now());
  const items: ChartItem[] = [];
  for (let i = 7; i >= 0; i--) {
    const d = new Date(w0);
    d.setDate(d.getDate() - i * 7);
    items.push({
      t: d.getTime(),
      lab: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
      v: 0,
    });
  }
  S.history.forEach(h => {
    const t = wkStart(h.ts);
    const it = items.find(i => i.t === t);
    if (it) it.v++;
  });
  if (!items.some(i => i.v)) return '';
  return `<div class="wk"><div class="label">Sessions per week · last 8 weeks</div>${chartSvg(items, 'bar', 7, null, true)}</div>`;
}

export function feelChart(): string {
  const S = getState();
  const rated = S.history.filter(h => h.feel != null).slice(-16);
  if (!rated.length) return '';
  const items = rated.map(h => ({
    lab: dateStr(h.ts).replace(/ \d{4}$/, ''),
    v: h.feel!,
    tip: dateStr(h.ts),
  }));
  const sel = Math.min(ui.fp == null ? items.length - 1 : ui.fp, items.length - 1);
  const picked = rated[sel];
  const meta = feelMeta(picked.feel);
  const pickedNote = picked.type === 'amrap' ? picked.note || picked.sessionNote : picked.sessionNote;
  const noteHtml = pickedNote ? `<div class="feel-note">“${esc(pickedNote)}”</div>` : '';
  return `<div class="wk" style="margin-bottom:12px">
    <div class="label">How you felt · last ${rated.length} rated</div>
    <div class="rd"><span class="dim">${items[sel].tip} · ${esc(picked.dayName)}</span><span class="feel-rd">${meta ? `${feelIcon(picked.feel, 16)}<b>${meta.l}</b>` : ''}</span></div>
    ${noteHtml}
    ${chartSvg(items, 'line', sel, 'fpt', true)}
  </div>`;
}
