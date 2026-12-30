# Bell & Bar

[![Live App](https://img.shields.io/badge/Live_App-Bell_%26_Bar-b9c46a?style=flat&logo=googlechrome&logoColor=12140a)](https://zapata131.github.io/bell-and-bar/)
[![CI](https://github.com/zapata131/bell-and-bar/actions/workflows/ci.yml/badge.svg)](https://github.com/zapata131/bell-and-bar/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/zapata131/bell-and-bar/actions/workflows/deploy.yml/badge.svg)](https://github.com/zapata131/bell-and-bar/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-262622.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite PWA](https://img.shields.io/badge/Vite-PWA-646cff?logo=vite&logoColor=white)](https://vite.dev/)

Bell & Bar is a minimalist, offline-first personal gym workout tracker built as a Progressive Web App (PWA) with Vite, vanilla TypeScript, IndexedDB, and Workbox. It requires no account, no login, and no backend server.

Open the [Bell & Bar live app](https://zapata131.github.io/bell-and-bar/) to start logging workouts immediately.

## Screenshots

The following table shows the core screens of Bell & Bar on a mobile device, including strength tracking, kettlebell circuits, the post-workout summary, and progression history.

| Strength training | Kettlebell AMRAP | Workout summary | History and progression |
| :---: | :---: | :---: | :---: |
| ![Strength training screen showing Barbell Squat with a warm-up set, working set, form illustration, and rest timer](docs/screenshots/train-strength.png) | ![Kettlebell W AMRAP screen showing a 20-minute countdown clock and female Kettlebell Swings illustration](docs/screenshots/train-amrap.png) | ![Workout summary screen showing exercise stats, five monochrome barbell feel icons, and a workout note](docs/screenshots/summary.png) | ![History progression screen showing the How you felt trend graph and exercise sparklines](docs/screenshots/history.png) |

## Design principles

* **One-handed gym use:** Large 44×44 px tap targets, **−** and **+** weight and rep steppers (1 kg or 5 lb increments), and a thumb-friendly **+1 Round** counter reduce typing between sets.
* **Zero clutter:** A true-black dark theme (`#0b0b0a`), tabular monospace numbers, and a single dried-sage accent (`#b9c46a`) keep focus on the active set or timer.
* **No bloat:** No accounts, no social feeds, no streaks, and no gamification.
* **Offline-first storage:** All workouts, custom programs, and settings live locally in IndexedDB, and all assets are precached by a Workbox Service Worker.

## Install on your phone

Bell & Bar works offline after your first visit and notifies you with an **Update available** banner whenever a release is published.

### Android (Chrome)

1. Open the [Bell & Bar live app](https://zapata131.github.io/bell-and-bar/) in Chrome.
2. Tap the browser menu (**⋮**).
3. Select **Install app** or **Add to Home screen**.

### iPhone or iPad (Safari)

1. Open the [Bell & Bar live app](https://zapata131.github.io/bell-and-bar/) in Safari.
2. Tap the **Share** button.
3. Select **Add to Home Screen**.

## Use Bell & Bar

### Track a strength workout

1. Select a strength program pill at the top of the **Train** tab, such as **Full Body (A/B)** or **Lower Power (A/B)**.
2. Tap an exercise to expand it and view your previous session sets above the active inputs.
3. Optional: Tap **+ Warm-up** to add dashed **W** ramp-up sets (automatically set to 50%, 75%, and 85% of your first working set) that display barbell plate math without triggering the rest timer or affecting working-set stats.
4. Adjust weight and reps with the **−** and **+** steppers or type values directly. For barbell lifts, tap the plate math line to cycle bar weights (20 kg, 15 kg, or 10 kg; 45 lb, 35 lb, or 15 lb).
5. Tap a set number to mark it complete and start the automatic rest timer.
6. Optional: Tap **+ Add exercise for today** at the bottom of the list to log a one-off exercise or swap without changing your saved program template.
7. Tap **Finish & log workout** to open the **Workout Summary**, select how the session felt using the five barbell icons (**Gassed** through **Peak**), add an optional note, and tap **Save workout**.

### Track a kettlebell AMRAP workout

1. Select **Kettlebell M** or **Kettlebell W** at the top of the **Train** tab, then choose **20-MIN Lower Body** or **20-MIN Upper Body**.
2. Tap **Start** to begin the countdown clock. Audio and vibration cues fire at the halfway mark, the one-minute mark, and 0:00.
3. Tap **?** next to any exercise to view its offline ink form illustration.
4. Tap **+1 Round** after each completed circuit. Your last used kettlebell weight is remembered automatically.
5. Tap **Finish & log AMRAP** to review the **Workout Summary**, rate how it felt, add an optional note, and tap **Save AMRAP**.

### Review and edit history

* **Progression view:** Open the **History** tab to view your **How you felt** trend graph and exercise sparklines. Tap any exercise to inspect interactive charts for estimated 1RM (Epley), top weight, volume, and best reps, or rounds and weight for AMRAP circuits.
* **Edit a logged workout:** Switch to **Log** at the top of the **History** tab, tap a workout to expand it, and tap **Edit entry**. Update weights, reps, sets, units, feel rating, or notes, then tap **Done**. All charts, estimated 1RM values, and PR badges recalculate immediately.

### Back up or transfer your data

Open the **Data** tab to export or restore your workout history:

* **Export JSON:** Downloads a complete backup of all programs, active sessions, settings, and history.
* **Export CSV:** Downloads your workout history in spreadsheet format.
* **Import JSON:** Restores a previously exported JSON backup on any device.

In the **Settings** section of the **Data** tab, you can also toggle **Keep screen awake while training** (Screen Wake Lock API), **Timer sounds**, **Vibration**, and default barbell weights for kilograms and pounds.

## Pre-loaded programs

You can switch programs on the **Train** tab, edit any program with **Edit program**, or create your own with **+ New Program**. The following four programs are included by default:

1. **Full Body (A/B):** Balanced barbell, dumbbell, and cable strength split.
2. **Lower Power (A/B):** Full-body strength split with lower-body emphasis (Barbell Hip Thrust, Goblet Squats, Cable Glute Kickbacks, Romanian Deadlift, Bulgarian Split Squats, Sumo Deadlift, and balanced upper-body work) and female form illustrations.
3. **Kettlebell M:** 20-minute Lower Body and Upper Body kettlebell AMRAP circuits.
4. **Kettlebell W:** Women-focused 20-minute Lower Body and Upper Body kettlebell AMRAP circuits with full female form illustrations.

## Repository structure

The following directory tree outlines the project layout:

```text
├── index.html                  # Application HTML shell
├── public/
│   └── icon.svg                # App icon
├── src/
│   ├── main.ts                 # Boot, IndexedDB hydration, and PWA update prompt
│   ├── styles.css              # Design tokens and component styles
│   ├── types.ts                # TypeScript domain models
│   ├── storage.ts              # IndexedDB adapter and localStorage migration
│   ├── state.ts                # Seed programs, normalization, and helpers
│   ├── illustrations.ts        # Regex map and hashed static JPEG resolver
│   ├── audio.ts                # Web Audio API cues and vibration
│   ├── timers.ts               # Rest timer, AMRAP countdown, and Wake Lock
│   ├── charts.ts               # Barbell feel icons, sparklines, and SVG charts
│   ├── views.ts                # View renderers
│   └── actions.ts              # Event handlers and JSON or CSV import and export
├── ill/
│   ├── map.json                # Ordered regex-to-illustration slug mapping
│   └── img/                    # Source 480×480 exercise illustrations (JPEG)
├── docs/screenshots/           # README mobile screenshots
├── tests/
│   └── smoke.spec.ts           # Playwright end-to-end smoke tests
├── .github/workflows/
│   ├── ci.yml                  # Typecheck, build, and Playwright CI workflow
│   └── deploy.yml              # GitHub Pages deployment workflow
├── vite.config.ts              # Vite and vite-plugin-pwa configuration
└── playwright.config.ts        # Playwright test runner configuration
```

## Local development

Prerequisites: Node.js 22 or later and npm.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Build and preview the production PWA bundle:

   ```bash
   npm run build
   npm run preview
   ```

4. Run the Playwright end-to-end smoke tests:

   ```bash
   npx playwright install chromium
   npm run test:e2e
   ```

## Branching and deployment

This repository follows GitHub Flow:

1. Create a feature branch from `main` (for example, `git checkout -b feat/FEATURE_NAME`, where `FEATURE_NAME` is a short descriptive slug).
2. Open a pull request against `main`. The `.github/workflows/ci.yml` workflow runs TypeScript typechecking, builds the production bundle, and executes all Playwright smoke tests.
3. Merge the pull request into `main`. The `.github/workflows/deploy.yml` workflow builds `dist/` and publishes it to GitHub Pages automatically.

## Privacy and install analytics

All workout history, programs, and settings stay strictly on your device in IndexedDB and are never sent to any server.

The hosted [Bell & Bar live app](https://zapata131.github.io/bell-and-bar/) uses [GoatCounter](https://www.goatcounter.com/) (`https://zapata131.goatcounter.com`), an open-source, cookie-free analytics tool, solely to count anonymous pageviews and one-time home-screen installs (`/install/browser` on Android and desktop, and `/install/standalone` on iOS Safari). It sets no cookies, collects no personal data, and fails silently when you are offline.

If you fork this repository and want to use your own GoatCounter dashboard:

1. Create a free GoatCounter site and note your site code (for example, `bell-and-bar`).
2. In your GitHub repository, open **Settings > Secrets and variables > Actions > Variables** and add a repository variable named `GOATCOUNTER_SITE` set to your site code.
3. Re-run the **Deploy to GitHub Pages** workflow.

When `GOATCOUNTER_SITE` is unset, no analytics script is loaded.

## License

Bell & Bar is licensed under the [MIT License](LICENSE).
