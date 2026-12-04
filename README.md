# 🌱 Focus Garden

**A focus timer that turns your time into a 3D garden.** Pick something to do, start the timer, and a plant grows while you stay with it. Finish the session and the plant stays in your garden. Quit early and it wilts.

**[▶ Try it live](https://nikitha922.github.io/focus-garden/)** · [See a demo garden](https://nikitha922.github.io/focus-garden/?demo)

![Focus Garden: the timer and stats on the left, the 3D garden on the right](docs/screenshot.png)

## What is it?

Focus Garden is a Pomodoro-style timer for everyday life, not only desk work. You choose an activity (a workout, cooking, reading, studying and more), choose how long, and start. A seed is planted in your garden and grows a little every second. When the timer ends, the plant is fully grown and stays there. Over days and weeks your garden fills up and becomes a visual record of the time you gave to things that matter to you.

## Why does it exist?

Working without a clear start and end makes it easy to drift, check your phone and never really begin. Timed blocks fix that, but a plain countdown is easy to ignore. Focus Garden adds a small, friendly stake:

- **Something grows.** Every minute you stay, the plant gets bigger. That is satisfying to watch.
- **Quitting costs a little.** Giving up (it asks you to tap twice) leaves a wilted plant. You do not lose anything real, but you do not want that brown plant in your garden either.
- **Your garden remembers.** The streak, the daily goal and the garden itself show you whether you are being consistent.

It works for any habit that needs a block of uninterrupted time.

## Who is it for, and what can you use it for?

| If you want to... | Use it for |
| --- | --- |
| Get deep work done | **Study / Deep work** sessions of 25, 50 or 90 minutes, with optional strict mode |
| Build an exercise habit | **Workout** or **Walk or run** blocks: start the timer, put the phone down and go |
| Learn a skill | **Language practice** and **Music practice**: short daily sessions beat long rare ones |
| Read more | **Reading** sessions that stop you from scrolling instead |
| Calm down | **Meditation** from 5 minutes |
| Get chores done | **Cleaning** with a timer to beat, and **Cooking** so the meal gets your attention |
| Make things | **Drawing / Creative** time protected from distractions |
| Anything else | **Other** for anything that deserves your full attention |

Students, remote workers, people building a fitness or practice habit, and anyone who wants a gentler alternative to a bare countdown can all use it.

## How to use it, day to day

1. **Open the app** and pick an activity. Click the green bar at the top to see all 11 and choose one.
2. **Pick a length.** Each activity has its own presets, for example 20 / 30 / 45 minutes for a workout.
3. **Optionally write what you are doing** ("Leg day", "Chapter 4", "Write the report").
4. **Press Start.** A seed appears in the next empty box of your garden and grows while the ring fills.
5. **Do the thing.** For phone-free activities (workout, cooking, reading and so on), leave the tab open and go. It chimes, and sends a browser notification, when time is up. For screen activities, stay on the page.
6. **Take the break it suggests** (5 minutes). Breaks grow nothing and can be skipped.
7. **Come back tomorrow.** Finish at least one session a day to keep your streak. Try to hit your daily goal.

Nothing needs committing, uploading or syncing. Everything happens in your browser.

## Features

- **11 everyday activities**, each with its own plant, session lengths and a short tip: workout, cooking, reading, study / deep work, meditation, walk or run, cleaning, language practice, music practice, drawing / creative, and other
- **A living 3D garden**: 40 plots, 8 kinds of low-poly plants (sunflower, mushroom, tulip, berry bush, lotus, pine, bamboo, flowering cactus), springy growth animation, drag to look around and scroll to zoom
- **Timer ring** that fills as the session progresses, plus a title-bar countdown so you can see it in another tab
- **Breaks** of 5, 10 or 15 minutes between sessions
- **Daily goal** with a progress ring (change it with + and −)
- **Stats**: sessions today, day streak, total minutes focused and plants grown
- **Weekly chart** of focus minutes, a **week by activity** summary and a list of **recent sessions**
- **Strict mode** (optional): for screen-based activities, leaving the tab for more than 30 seconds wilts the plant. It is switched off for phone-free activities, where you are meant to leave the screen
- **Sound and notifications**: a soft chime when a session ends, and a browser notification if you are in another tab
- **Saved automatically** in your browser, and a running session survives a page refresh
- **Responsive**: sidebar and garden side by side on a computer, garden on top and controls below on a phone

## What it does *not* do

- It cannot tell whether you really worked out or read. For phone-free activities it trusts you.
- Your garden lives in the browser you used (`localStorage`). It is not synced between devices, and clearing site data erases it.
- It does not read your GitHub commits or any other account. It is a standalone timer.

## Tech stack

- [Three.js](https://threejs.org) for the 3D garden, plants, lighting and shadows
- TypeScript and [Vite](https://vitejs.dev) for the app and the build
- Plain HTML and CSS for the interface (no UI framework)
- Web Audio for the chime, the Notifications API for alerts, `localStorage` for saving

## Run it on your computer

```bash
git clone https://github.com/nikitha922/focus-garden.git
cd focus-garden
npm install
npm run dev
```

Open the address it prints. Add `?demo` to the URL to see a filled-in garden without any saved data (nothing is saved in demo mode).

## Deploy

`npm run deploy` builds the project and publishes `dist/` to the `gh-pages` branch. In the repo settings, set **Pages** to serve from that branch.

## Project layout

- `src/garden.ts`: the lawn, soil plots and the plants
- `src/activities.ts`: the list of activities with their plants, lengths and tips
- `src/store.ts`: saved state, sessions, streak and statistics
- `src/main.ts`: scene, camera, timer, interface and the main loop
- `index.html` and `src/style.css`: layout and styling
