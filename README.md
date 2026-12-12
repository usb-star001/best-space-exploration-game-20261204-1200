[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/usb-star001/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/usb-star001/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**[▶ Play Starfall Prospector in your browser](https://usb-star001.github.io/best-space-exploration-game-20261204-1200/)** — no install, works on phone and desktop.

[![Starfall Prospector cover](screenshots/1-title.jpg)](https://usb-star001.github.io/best-space-exploration-game-20261204-1200/)

# Starfall Prospector — Survey the Aurelia System

A complete space exploration game: pilot the survey ship **Starfall** across a living star system, survey all **9 planets**, and bring home **4 resource types**. No libraries, no network requests — plain static files that open in desktop Chrome.

## What is in the game

- **9 planets, all different**: Cinder, Vesk, Thalea, Korvus (ringed gas giant), Meridian, Ostara, Pyrrhus, Selene and Halcyon (with a moon). Each has its own orbit, size, surface style (scorched, rocky, ocean, banded, ice, crystal), colours and resource.
- **4 resources to collect**: Helium-3 (88 max on Korvus), Titanium, Xenocrystal and Water Ice — **512 units** in total across the system, counted live in the HUD.
- **A real ship to fly**: thrust, steering, inertia, braking, fuel that burns on thrust and refills at Aurelia Station, an engine flame and a particle trail.
- **Surveys**: fly into range and press **E** (or click SURVEY) — a 2-second survey beam with a progress ring, then the resource lands and the discovery is logged.
- **A discovery log**: every survey, refuel and warning is timestamped and listed in the log panel.
- **A living map**: planets travel their orbits, the station circles the sun, asteroids drift, 340 twinkling stars in 3 layers, a 5-cloud nebula and a spiral galaxy.
- **Sounds, synthesized**: thrust hum, survey chime, collection arpeggio, refuel blip, completion fanfare — all WebAudio, no audio files. **M** mutes.
- **Click-to-fly autopilot**: click any planet and the ship flies itself there; manual steering overrides it.
- **Win condition**: survey all 9 planets — the completion screen totals every resource and keeps a best survey in the browser.

## Controls

| Input | Action |
|---|---|
| WASD / Arrow keys | Thrust and steer |
| Space | Brake |
| E | Survey a planet in range |
| Click a planet | Autopilot to it |
| M | Mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## How it is built

- `game/` — the game: `index.html` plus ES modules under `game/src/` (`config`, `random`, `world`, `render`, `audio`, `input`, `ui`, `main`).
- `main.ts` — the Node 22 entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (the dossier describes the game, it does not contain it).
- `screenshots/` — 4 real renders of the game's own code (title, mid-game, survey, complete), each stamped with a seed.
- `shots.json` — the four screenshot scenes (`?shot=start|play|survey|complete&seed=1`).

## Verify it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT. See [LICENSE](LICENSE).
