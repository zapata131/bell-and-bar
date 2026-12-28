# Bell & Bar

A minimalist, offline-first personal gym workout tracker built as a single-file Progressive Web App (HTML, CSS, vanilla JavaScript) with zero external dependencies, no login, and no backend.

**Live App & Install:** **https://zapata131.github.io/bell-and-bar/**

---

## Install on Your Phone

Bell & Bar runs completely offline after your first visit via its Service Worker (`sw.js`) and stores all workouts, custom programs, and settings locally in `localStorage`.

- **Android (Chrome):** Open https://zapata131.github.io/bell-and-bar/ → tap **⋮ → Install app** (or **Add to Home screen**).
- **iPhone / iPad (Safari):** Open https://zapata131.github.io/bell-and-bar/ → tap **Share → Add to Home Screen**.

---

## Philosophy

- **One-handed gym use:** Large ≥44×44px tap targets, `+/−` weight and rep steppers, and a thumb-friendly `+1 / −1` round counter.
- **Zero clutter:** True-black dark theme (`#0b0b0a`), crisp monospace numbers, and a single muted sage accent (`#b9c46a`) reserved for active timers and completed sets.
- **No bloat:** No accounts, no social feeds, no streaks, and no gamification.

---

## Pre-loaded Programs

You can switch between programs at the top of the **Train** tab or tap **+ New Program** / **Edit program** to build your own:

1. **Full Body (A/B)** *(Strength)* — Balanced barbell/dumbbell/cable A/B split.
2. **Laura A/B** *(Strength)* — Full-body A/B split with extra glute and lower-body emphasis (Barbell Hip Thrust, Goblet Squats, Cable Glute Kickbacks, Romanian Deadlift, Bulgarian Split Squats, Sumo Goblet Squats, plus balanced upper-body work).
3. **Kettlebell (AMRAP)** *(AMRAP / Timed)* — 20-minute Lower Body and Upper Body kettlebell circuits.

---

## Features

### Strength Tracking
- Shows your **previous session** sets/reps right above the active inputs for progressive overload.
- Large `+/−` steppers and numeric inputs for weight and reps, per-exercise unit toggle (`kg`, `lbs`, `resistance`), and per-exercise notes.
- One-tap set completion starts a compact **auto rest timer** (`60s`, `90s`, `120s`, `180s`) with Web Audio API beeps and optional vibration.

### AMRAP / Timed Circuits
- Editable countdown clock with **Start / Pause / Reset** and audio/vibration cues at the **halfway**, **1-minute**, and **0:00** marks.
- Interactive exercise checklist, large **+1 Round / −1** counter, and fields for partial reps and weights used.
- Uses the Screen Wake Lock API while timers are running so your phone stays awake between sets.

### Exercise Illustrations
- Tap **?** next to any exercise to view a clean, offline ink-style illustration showing start and end positions.
- All 27 illustrations are embedded directly in `index.html` as base64 JPEGs so they load instantly offline.

### History & Progression
- Chronological log of all Strength and AMRAP sessions with an **8-week sessions bar chart**.
- Tap any Strength exercise in History to view its progression across **e1RM (Epley)**, **Top weight**, **Volume (`weight × reps`)**, and **Best reps**, with interactive chart points and summary stats.

### Data Portability
- **Export JSON:** Full backup of all programs, active sessions, settings, and history.
- **Export CSV:** Workout history spreadsheet export.
- **Import JSON:** Restore or transfer your data between devices.

---

## Repository Structure

```text
├── index.html      # Complete single-file app (HTML, CSS, JS, embedded illustrations)
├── manifest.json   # Web App Manifest for home-screen installation
├── sw.js           # Cache-first Service Worker for offline use
├── icon.svg        # App icon
└── ill/
    ├── build.py    # Re-embeds ill/img/*.jpg and ill/map.json into index.html
    ├── map.json    # Ordered regex-to-illustration slug mapping
    └── img/        # Source 480×480 exercise illustrations (JPEG)
```

---

## Local Development

Service Workers require HTTP(S) rather than `file://`:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

To update or add illustrations in `ill/img/` and `ill/map.json`, run:

```bash
python3 ill/build.py
```

Bump the `CACHE` version in `sw.js` before deploying so installed clients pick up the update.
