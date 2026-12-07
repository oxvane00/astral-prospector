// World generation: the Veridian Reach, built once from a fixed seed.
// Positions of planets and belt rocks are orbital: angle advances with time.

import { CONFIG, STAR, PLANETS, BELT, STATION, WRECK, ANOMALIES, MITES } from './config.js';
import { mulberry32, hashSeed, range } from './random.js';

export function createWorld() {
  const rng = mulberry32(hashSeed('VERIDIAN-7'));

  const planets = PLANETS.map((p) => ({
    ...p,
    angle: p.angle,
    charted: false,
    scanProgress: 0,
    x: 0, y: 0,
  }));

  // Asteroid belt rocks: orbit the star at their own radius and speed.
  const rocks = [];
  for (let i = 0; i < BELT.count; i++) {
    const orbitR = range(rng, BELT.inner, BELT.outer);
    rocks.push({
      orbitR,
      angle: rng() * Math.PI * 2,
      speed: 0.028 * (3000 / orbitR),
      radius: range(rng, 9, 26),
      ore: Math.floor(range(rng, 3, 9)),
      verts: Array.from({ length: 7 }, () => range(rng, 0.7, 1.15)),
      rot: rng() * Math.PI * 2,
      rotSpeed: range(rng, -0.3, 0.3),
      x: 0, y: 0,
    });
  }
  // A few stray rocks outside the belt for early mining.
  for (let i = 0; i < 26; i++) {
    const orbitR = range(rng, 1100, 6800);
    rocks.push({
      orbitR,
      angle: rng() * Math.PI * 2,
      speed: 0.028 * (3000 / orbitR),
      radius: range(rng, 8, 20),
      ore: Math.floor(range(rng, 2, 6)),
      verts: Array.from({ length: 7 }, () => range(rng, 0.7, 1.15)),
      rot: rng() * Math.PI * 2,
      rotSpeed: range(rng, -0.3, 0.3),
      x: 0, y: 0,
    });
  }

  const station = { ...STATION, angle: 0.8, x: 0, y: 0 };
  const wreck = { ...WRECK, salvaged: false };
  const anomalies = ANOMALIES.map((a) => ({ ...a, scanned: false, scanProgress: 0 }));
  const mites = MITES.map((m) => ({ ...m, r: 16, angle: rng() * Math.PI * 2, pulse: rng() * 6 }));

  // Starfield: three parallax layers of stars, fixed in world space.
  const starfield = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const n = [260, 170, 90][layer];
    for (let i = 0; i < n; i++) {
      stars.push({
        x: range(rng, -CONFIG.WORLD_RADIUS, CONFIG.WORLD_RADIUS),
        y: range(rng, -CONFIG.WORLD_RADIUS, CONFIG.WORLD_RADIUS),
        r: range(rng, 0.6, 1.4 + layer * 0.5),
        tw: range(rng, 0, Math.PI * 2),
      });
    }
    starfield.push({ depth: [0.25, 0.5, 0.8][layer], stars });
  }

  return {
    time: 0,
    star: STAR,
    planets,
    rocks,
    station,
    wreck,
    anomalies,
    mites,
    starfield,
    flare: { active: false, warn: false, timer: CONFIG.FLARE_EVERY * 0.6, angle: 0, t: 0 },
  };
}

// Advance all orbital positions by dt seconds.
export function updateWorld(world, dt) {
  world.time += dt;
  for (const p of world.planets) {
    p.angle += p.speed * dt;
    p.x = Math.cos(p.angle) * p.orbitR;
    p.y = Math.sin(p.angle) * p.orbitR;
  }
  for (const r of world.rocks) {
    r.angle += r.speed * dt;
    r.rot += r.rotSpeed * dt;
    r.x = Math.cos(r.angle) * r.orbitR;
    r.y = Math.sin(r.angle) * r.orbitR;
  }
  const vp = world.planets[world.station.orbitPlanet];
  world.station.angle += world.station.orbitSpeed * dt;
  world.station.x = vp.x + Math.cos(world.station.angle) * world.station.orbitR;
  world.station.y = vp.y + Math.sin(world.station.angle) * world.station.orbitR;
  for (const m of world.mites) {
    m.pulse += dt;
    m.angle += dt * 0.4;
  }

  // Solar flare cycle: warn, then fire a cone from the star.
  const f = world.flare;
  if (!f.active && !f.warn) {
    f.timer -= dt;
    if (f.timer <= 0) {
      f.warn = true;
      f.t = CONFIG.FLARE_WARN;
      f.angle = Math.random() * Math.PI * 2;
    }
  } else if (f.warn) {
    f.t -= dt;
    if (f.t <= 0) { f.warn = false; f.active = true; f.t = 2.6; }
  } else if (f.active) {
    f.t -= dt;
    if (f.t <= 0) { f.active = false; f.timer = CONFIG.FLARE_EVERY; }
  }
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
