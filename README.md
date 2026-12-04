# Focus Garden

A focus timer where every finished session grows a plant in your 3D garden. Built with [Three.js](https://threejs.org), TypeScript and Vite.

## How it works

- Pick 15, 25 or 50 minutes and start. A seed is planted and grows as the timer runs.
- Finish the session and the plant stays, with a little pop and a chime.
- Give up (it asks you to tap twice) and the plant wilts and stays as a reminder.
- Your garden, streak and focus minutes are saved in the browser (`localStorage`). A running session survives a refresh.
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
