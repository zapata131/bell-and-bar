import rawMap from '../ill/map.json';
import type { Exercise, ProgramMode } from './types';
import { esc, ui } from './state';

type MapEntry = [string, string | string[]];

const ILL_MAP: Array<[RegExp, string | string[]]> = (rawMap as MapEntry[]).map(
  ([pattern, slug]) => [new RegExp(pattern), slug],
);

// Vite resolves each JPEG as a hashed static asset URL (never base64-inlined)
// and vite-plugin-pwa precaches them individually so code edits don't re-download images.
const rawModules = import.meta.glob<string>('../ill/img/*.jpg', {
  eager: true,
  import: 'default',
});

const ILL_IMG: Record<string, string> = {};
for (const [path, url] of Object.entries(rawModules)) {
  const match = path.match(/\/([^/]+)\.jpg$/);
  if (match) ILL_IMG[match[1]] = url;
}

export function qBtn(id: string): string {
  return `<button class="qm ${ui.ill === id ? 'on' : ''}" data-a="ill" data-e="${id}" aria-label="Show illustration">?</button>`;
}

export function illPanel(ex: Exercise, m?: ProgramMode): string {
  if (ui.ill !== ex.id) return '';
  const hit = ILL_MAP.find(([rx]) => rx.test(ex.name.toLowerCase()));
  const slug = hit && (Array.isArray(hit[1]) ? hit[1][0] : hit[1]);
  const img = slug && ((m?.female && ILL_IMG[`${slug}-f`]) || ILL_IMG[slug]);
  if (!img) return '<div class="ill"><div class="none">No illustration</div></div>';
  return `<div class="ill"><img src="${img}" alt="${esc(ex.name)}" width="360" height="360" decoding="async" loading="lazy"></div>`;
}
