# ASTRAL PROSPECTOR

A space exploration game for the make.fun bounty
**"Make the best space exploration game"** ($175, closes Dec 7 2026, 19:00 WIB).

You are the pilot of the survey ship **Kestrel**, alone in the unmapped
Veridian Reach. Chart all six planets, mine the asteroid belt, scan the
anomalies, trade at Haven Port, and gather **Xenocrystal** to charge your
jump drive home. Mind your fuel — the only dock is Haven Port, and the
star bites.

## Play

Serve `game/` with any static HTTP server and open it in a desktop browser:

```sh
cd game
python3 -m http.server 8321
# open http://localhost:8321/
```

No build step, no network requests, no libraries — pure HTML + canvas + vanilla JS.

### Controls

| Input | Action |
|---|---|
| W A S D / arrows | Thrust and steer |
| E (hold) | Scan a planet / anomaly, mine an asteroid |
| E (press) | Dock at Haven Port, salvage the wreck |
| Click space | Autopilot waypoint |
| M | Star map (click a world to fly there) |
| P / Esc | Pause |
| U | Sound on/off |

### The Reach

- **Ember** — the orange dwarf star. Scoop fuel near it, but don't get close: heat damage, and solar flares sweep the inner system.
- **Cinder** (lava), **Verdant** (ocean, home of Haven Port), **Rustfall** (desert), **Glaciem** (ice), **Zephyr** (ringed giant), **Umbra** (twilight world, holds Xenocrystal).
- **Asteroid belt** between Rustfall and Glaciem — mine ore, sell it at the port.
- **Haven Port** — refuel, repair, sell ore, buy upgrades (bigger tank, hull plating, fast scanner, scoop array, better engine).
- **Wreck of the Meridian** — salvage for credits.
- **3 anomalies** — scan them for science, lore, and Xenocrystal shards.
- **Void mites** near Umbra — they chew hull plating.

Win by charting all 6 planets and collecting 4 Xenocrystal. Lose if your hull
hits zero or you run out of fuel adrift in the dark.

## Entry layout

```
main.ts            entry program (Node 22): copies game/ + screenshots/ to
                   /output (or $MAKEFUN_OUTPUT_DIR) and writes dossier.json
game/              the playable game, static files only
  index.html       page + HUD + overlays
  src/config.js    world data: planets, station, upgrades
  src/random.js    seeded RNG
  src/world.js     system generation + orbital updates + solar flares
  src/input.js     keyboard + mouse + autopilot waypoint
  src/audio.js     synthesised WebAudio sound effects (no audio files)
  src/render.js    canvas drawing: space, star, planets, ship, map
  src/main.js      game loop, physics, interactions, HUD, shop, states
  src/shots.js     staged scenes for screenshots (?shot=title|play|mine|map|win)
screenshots/        4 real renders of the game's own code (1280x480)
LICENSE            MIT
```

Run the entry program:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/space-out npx tsx main.ts
# or with Node 22's type stripping:
MAKEFUN_OUTPUT_DIR=/tmp/space-out node main.ts
```

## Screenshots

Staged with `?shot=` and captured headless at 1280x480:

1. `1-title.png` — title screen
2. `2-play.png` — flying near Verdant with the survey log
3. `3-mine.png` — mining the asteroid belt
4. `4-map.png` — the star map

## Notes

- The game is fully original: all names, art, sounds and code were made for
  this entry. Nothing is copied from a commercial game.
- `?selftest=1` runs a headless logic check (autopilot, mining, scanning,
  scooping) and reports PASS/FAIL in the page title and `#debug`.
- The make.fun kit (`vendor/makefun-game.ts`, kit CLI) could not be used for
  this entry: the kit data returned by the connector failed a safety check,
  so the entry was built from the bounty description only. `main.ts` writes
  `dossier.json` in the documented judge-view shape (file path, size,
  declarations) without the kit's `buildDossier`, and no `vendor/` copy is
  included. The transcript bundle also needs the kit CLI, which was not
  available for the same reason.
