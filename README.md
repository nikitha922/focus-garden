# Focus Garden

A focus timer where every finished session grows a plant in your 3D garden. Built with [Three.js](https://threejs.org), TypeScript and Vite.

## Why

Working with no clear start and end makes it easy to drift. Focus Garden gives you timed focus blocks with breaks, and makes the effort visible: every finished block grows a plant, and giving up wilts it. The streak, daily goal and weekly chart show whether you are being consistent, and the garden is a record of the work you have done.

## How it works

- Pick 15, 25 or 50 minutes and start. A seed is planted and grows as the timer runs.
- Finish the session and the plant stays, with a little pop and a chime.
- Give up (it asks you to tap twice) and the plant wilts and stays as a reminder.
- Your garden, streak and focus minutes are saved in the browser (`localStorage`). A running session survives a refresh.
- Say what each session is for. Your recent sessions are listed beside the garden.
- After a focus block the app suggests a 5 minute break (a break grows nothing, it just gives you a rest).
- Set a daily goal (sessions per day) and watch the ring fill. The weekly chart shows focus minutes per day.
- Optional strict mode: leaving the tab for more than 30 seconds wilts the plant.
- A browser notification tells you when a block ends while you are in another tab.
- The garden holds 40 plants. After that, the oldest one makes room for the next.

## Run

```bash
npm install
npm run dev
```

Add `?demo` to the URL to see a filled-in garden without any saved data.

## Deploy

`npm run deploy` builds the project and publishes `dist/` to the `gh-pages` branch.

## Layout

- `src/garden.ts`: lawn, soil plots and the low-poly plants (tulip, sunflower, bush, pine, cactus, mushroom)
- `src/store.ts`: saved state, sessions, streak and stats
- `src/main.ts`: scene, camera, timer UI and the main loop
