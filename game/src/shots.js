// Staged scenes for screenshots (?shot=...). Deterministic setups so the
// entry's screenshots show the game at its best, every time.

import { CONFIG } from './config.js';
import { dist } from './world.js';

function seedLog(G, entries) {
  for (const [t, text] of entries) {
    G.missionTime = t;
    const mm = String(Math.floor(t / 60)).padStart(2, '0');
    const ss = String(Math.floor(t % 60)).padStart(2, '0');
    G.logEntries.push(`[${mm}:${ss}] ${text}`);
  }
}

export function stageShot(G, name) {
  const w = G.world;
  const s = G.ship;
  // No random flares during a staged shot.
  w.flare.timer = 9999;
  w.flare.active = false;
  w.flare.warn = false;

  if (name === 'title') {
    G.state = 'title';
    G.camera.x = 0;
    G.camera.y = 0;
    return;
  }

  if (name === 'map') {
    G.state = 'map';
    s.x = 2500; s.y = 800;
    w.planets[0].charted = true;
    w.planets[1].charted = true;
    s.xeno = 1; s.science = 75; s.ore = 14; s.credits = 132;
    seedLog(G, [
      [42, 'Charted Cinder (Lava world). +25 science.'],
      [128, 'Charted Verdant (Ocean world). +25 science.'],
      [210, 'Docked at Haven Port. Refuelled.'],
    ]);
    return;
  }

  if (name === 'win') {
    for (const p of w.planets) p.charted = true;
    s.xeno = CONFIG.XENO_NEEDED;
    s.science = 240; s.ore = 18; s.credits = 310;
    G.missionTime = 754;
    seedLog(G, [
      [42, 'Charted Cinder (Lava world). +25 science.'],
      [300, 'Xenocrystal veins found on Umbra! +2 Xenocrystal.'],
      [742, 'Charted Umbra (Twilight world). +40 science.'],
      [754, 'Jump drive charged. The Reach is mapped.'],
    ]);
    G.state = 'playing';
    // Trigger the victory screen through the normal path.
    s.x = 0; s.y = 0;
    return;
  }

  if (name === 'mine') {
    G.state = 'playing';
    const rock = w.rocks.find((r) => r.ore >= 6 && r.orbitR > 2900 && r.orbitR < 3200);
    s.x = rock.x + rock.radius + 46;
    s.y = rock.y;
    s.vx = 0; s.vy = 0;
    s.angle = Math.atan2(rock.y - s.y, rock.x - s.x);
    s.ore = 23; s.credits = 86; s.science = 75; s.xeno = 1;
    w.planets[0].charted = true;
    w.planets[1].charted = true;
    G.camera.x = s.x; G.camera.y = s.y;
    G.missionTime = 318;
    seedLog(G, [
      [42, 'Charted Cinder (Lava world). +25 science.'],
      [128, 'Charted Verdant (Ocean world). +25 science.'],
      [300, 'Mining the belt — ore veins are rich here.'],
    ]);
    // Hold the mining key so the shot shows mining live.
    // (main.js sets Input.keys['e'] for the mine shot at boot.)
    return;
  }

  // Default: 'play' — mid-flight near Verdant, rich HUD, waypoint set.
  G.state = 'playing';
  const v = w.planets[1];
  s.x = v.x + v.radius + 150;
  s.y = v.y - 110;
  s.vx = -40; s.vy = 30;
  s.angle = Math.atan2(v.y - s.y, v.x - s.x);
  s.ore = 12; s.credits = 120; s.science = 50; s.xeno = 1;
  s.fuel = 78;
  w.planets[0].charted = true;
  w.planets[1].charted = true;
  // Fly by Verdant, not away from it, so the planet stays in frame.
  G.waypoint = { x: v.x + 420, y: v.y - 160 };
  G.camera.x = s.x; G.camera.y = s.y;
  G.missionTime = 265;
  seedLog(G, [
    [42, 'Charted Cinder (Lava world). +25 science.'],
    [128, 'Charted Verdant (Ocean world). +25 science.'],
    [205, 'Waypoint set: Glaciem. Autopilot engaged.'],
    [260, 'Asteroid mined. +1 ore.'],
  ]);
  // A few engine-trail particles for life.
  for (let i = 0; i < 14; i++) {
    G.particles.push({
      x: s.x - Math.cos(s.angle) * (16 + i * 6),
      y: s.y - Math.sin(s.angle) * (16 + i * 6) + (Math.random() - 0.5) * 10,
      vx: -Math.cos(s.angle) * 40, vy: -Math.sin(s.angle) * 40,
      life: 0.5, maxLife: 0.5, color: '#ff9d5c', size: 2.5,
    });
  }
}
