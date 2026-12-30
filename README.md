# Bell & Bar

A minimalist, offline-first personal gym workout tracker Progressive Web App built with Vite, vanilla TypeScript, IndexedDB, and Workbox (`vite-plugin-pwa`) — zero runtime framework overhead, no login, and no backend required.

**Live App & Install:** **https://zapata131.github.io/bell-and-bar/**

---

## Install on Your Phone

Bell & Bar runs completely offline after your first visit via its Workbox Service Worker and stores all workouts, custom programs, and settings locally in **IndexedDB** (with automatic one-time migration from legacy `localStorage` `bellbar.v1`).

- **Android (Chrome):** Open https://zapata131.github.io/bell-and-bar/ → tap **⋮ → Install app** (or **Add to Home screen**).
- **iPhone / iPad (Safari):** Open https://zapata131.github.io/bell-and-bar/ → tap **Share → Add to Home Screen**.

When a new release is deployed, an **Update available — Reload** banner appears so installed phones can pick up updates immediately.

---

## Philosophy

- **One-handed gym use:** Large ≥44×44px tap targets, `+/−` weight and rep steppers, and a thumb-friendly `+1 / −1` round counter.
- **Zero clutter:** True-black dark theme (`#0b0b0a`), crisp monospace numbers, and a single muted sage accent (`#b9c46a`) reserved for active timers and completed sets.
- **No bloat:** No accounts, no social feeds, no streaks, and no gamification.

---

## Pre-loaded Programs

You can switch between programs at the top of the **Train** tab or tap **+ New Program** / **Edit program** to build your own:

1. **Full Body (A/B)** *(Strength)* — Balanced barbell/dumbbell/cable A/B split.
2. **Lower Power (A/B)** *(Strength)* — Full-body A/B split with lower-body emphasis (Barbell Hip Thrust, Goblet Squats, Cable Glute Kickbacks, Romanian Deadlift, Bulgarian Split Squats, Sumo Deadlift, plus balanced upper-body work).
3. **Kettlebell M** *(AMRAP / Timed)* — 20-minute Lower Body and Upper Body kettlebell circuits.
4. **Kettlebell W** *(AMRAP / Timed)* — Women-focused 20-minute Lower Body and Upper Body kettlebell circuits with full female form illustrations.

---

## Features

### Strength Tracking
- Shows your **previous session** sets/reps right above the active inputs for progressive overload.
- Large `+/−` steppers and numeric inputs for weight and reps, barbell plate math, per-exercise unit toggle (`kg`, `lbs`, `resistance`), and per-exercise notes.
- One-tap set completion starts a compact **auto rest timer** (`60s`, `90s`, `120s`, `150s`, `180s`) with Web Audio API beeps and optional vibration.

### AMRAP / Timed Circuits
- Editable countdown clock with **Start / Pause / Reset** and audio/vibration cues at the **halfway**, **1-minute**, and **0:00** marks.
- Interactive exercise checklist, large **+1 Round / −1** counter, weight stepper (`kg`/`lbs`), and fields for partial reps and notes.
- Uses the Screen Wake Lock API while timers are running so your phone stays awake between sets.

### Exercise Illustrations
- Tap **? Form** (or **?**) next to any exercise to view a clean, offline ink-style illustration showing start and end positions.
- Illustrations in `ill/img/` are bundled as individual content-hashed JPEG assets and precached by the Service Worker, so UI/code updates never re-download unchanged images.

### History & Progression
- Chronological log of all Strength and AMRAP sessions with PR badges and an **8-week sessions bar chart**.
- Tap any Strength or AMRAP exercise in History to view sparklines and interactive progression charts (**e1RM (Epley)**, **Top weight**, **Volume**, **Best reps**, **Rounds**, **Weight**).

### Offline Storage & Data Portability
- **IndexedDB (`bellbar-db`):** Asynchronous offline storage with automatic migration from legacy `localStorage` (`bellbar.v1`) and a `StorageAdapter` interface (`src/storage.ts`) ready for optional future cloud sync.
- **Export JSON / CSV & Import JSON:** Full backup/restore and spreadsheet export.

---

## Repository Structure

```text
├── index.html                  # Lean HTML shell (~1.8 KB)
├── public/
│   └── icon.svg                # App icon
├── src/
│   ├── main.ts                 # Boot, IndexedDB hydration, PWA update prompt
│   ├── styles.css              # App styles
│   ├── types.ts                # TypeScript domain models
│   ├── storage.ts              # IndexedDB adapter + localStorage migration
│   ├── state.ts                # Seed data, state normalization, helpers
│   ├── illustrations.ts        # Regex map & hashed static JPEG resolver
│   ├── audio.ts                # Web Audio cues & vibration
│   ├── timers.ts               # Rest timer, AMRAP clock, Wake Lock
│   ├── charts.ts               # Sparklines & SVG progression charts
│   ├── views.ts                # View renderers
│   └── actions.ts              # Event handlers & JSON/CSV export/import
├── ill/
│   ├── map.json                # Ordered regex-to-illustration slug mapping
│   └── img/                    # Source 480×480 exercise illustrations (JPEG)
├── tests/
│   └── smoke.spec.ts           # Playwright E2E smoke tests
├── .github/workflows/
│   ├── ci.yml                  # Typecheck, build & Playwright tests on PRs
│   └── deploy.yml              # GitHub Pages deployment on push to main
├── vite.config.ts              # Vite + vite-plugin-pwa configuration
└── playwright.config.ts        # Playwright test runner configuration
```

---

## Local Development

```bash
npm install
npm run dev
```

### Build & Preview Production PWA

```bash
npm run build
npm run preview
```

### Automated Tests (Playwright)

```bash
npx playwright install chromium
npm run test:e2e
```

### Branching & Deployment (GitHub Flow)

1. Create a feature branch from `main` (`git checkout -b feat/<name>`).
2. Open a Pull Request to `main` — CI runs TypeScript typechecking, the Vite PWA build, and Playwright smoke tests.
3. Merging to `main` triggers `.github/workflows/deploy.yml` to build and publish `dist/` to GitHub Pages (ensure **Settings → Pages → Source** is set to **GitHub Actions**).
