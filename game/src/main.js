// ASTRAL PROSPECTOR — game logic: physics, interactions, HUD, states.
// Original game written for the make.fun space exploration bounty.

import { CONFIG, UPGRADES } from './config.js';
import { createWorld, updateWorld, dist } from './world.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const $ = (id) => document.getElementById(id);
const hud = {
  title: $('title-screen'), shop: $('shop'), end: $('end-screen'),
  endTitle: $('end-title'), endText: $('end-text'), endStats: $('end-stats'),
  debug: $('debug'),
};

function newShip() {
  return {
    x: 1750, y: 350, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: 100, fuelMax: CONFIG.FUEL_MAX,
    hull: 100, hullMax: CONFIG.HULL_MAX,
    ore: 0, credits: 40, science: 0, xeno: 0,
    thrustMul: 1, scanMul: 1, scoopMul: 1,
    hurtT: 0, collideT: 0, adriftT: 0, mineT: 0,
    upgrades: {},
  };
}

let G = null;

function initGame() {
  const world = createWorld();
  updateWorld(world, 0); // place everything once
  G = {
    state: 'title',
    ctx,
    world,
    ship: newShip(),
    camera: { x: 1750, y: 350 },
    particles: [],
    waypoint: null,
    scanTarget: null,
    thrusting: false,
    logEntries: [],
    missionTime: 0,
    toastT: 0,
    toastText: '',
    promptText: '',
    promptVisible: false,
    objectiveText: '',
    endTitle: '', endText: '', endStats: '',
    flareAlarmT: 0,
    shotMode: null,
    startTime: 0,
  };
  window.__game = G;
  addLog('Survey ship Kestrel launched. Chart the Veridian Reach.');
  addLog('Objective: chart all 6 planets and gather ' + CONFIG.XENO_NEEDED + ' Xenocrystal.');
}

function addLog(text) {
  const t = G.missionTime;
  const mm = String(Math.floor(t / 60)).padStart(2, '0');
  const ss = String(Math.floor(t % 60)).padStart(2, '0');
  G.logEntries.push(`[${mm}:${ss}] ${text}`);
  if (G.logEntries.length > 40) G.logEntries.shift();
}

function toast(text, dur = 3) {
  G.toastText = text;
  G.toastT = dur;
}

function burst(x, y, color, n, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.7, maxLife: 0.7, color, size: 2 + Math.random() * 2.5,
    });
  }
}

function chartedCount() {
  return G.world.planets.filter((p) => p.charted).length;
}

function checkWin() {
  if (chartedCount() === 6 && G.ship.xeno >= CONFIG.XENO_NEEDED) {
    endGame(true);
  }
}

function endGame(won, reason) {
  if (G.state === 'won' || G.state === 'lost') return;
  G.state = won ? 'won' : 'lost';
  AudioSys.thrust(false);
  const s = G.ship;
  const mins = Math.floor(G.missionTime / 60);
  const secs = Math.floor(G.missionTime % 60);
  hud.endTitle.textContent = won ? 'THE REACH IS MAPPED' : 'MISSION LOST';
  hud.endTitle.style.color = won ? '#7dffb0' : '#ff6a5a';
  hud.endText.textContent = won
    ? 'Jump drive charged. The Kestrel turns for home with a full survey log — the Veridian Reach is no longer uncharted.'
    : (reason || 'The Kestrel is gone, and the Reach keeps its secrets.');
  hud.endStats.textContent =
    `Time ${mins}:${String(secs).padStart(2, '0')}  ·  Planets charted ${chartedCount()}/6  ·  ` +
    `Xenocrystal ${s.xeno}/${CONFIG.XENO_NEEDED}  ·  Science ${s.science}  ·  Ore mined ${s.ore}  ·  Credits ${s.credits}`;
  G.endTitle = hud.endTitle.textContent;
  G.endText = hud.endText.textContent;
  G.endStats = hud.endStats.textContent;
  hud.end.classList.remove('hidden');
  if (won) AudioSys.chime();
  else AudioSys.alarm();
}

// ---------- interactions ----------

function nearestInteractable() {
  const s = G.ship;
  const w = G.world;
  for (const p of w.planets) {
    if (!p.charted && dist(s.x, s.y, p.x, p.y) < p.radius + CONFIG.SCAN_RANGE_PAD) {
      return { kind: 'planet', target: p, label: `Hold E — scan ${p.name}` };
    }
  }
  for (const a of w.anomalies) {
    if (!a.scanned && dist(s.x, s.y, a.x, a.y) < 120) {
      return { kind: 'anomaly', target: a, label: `Hold E — scan ${a.name}` };
    }
  }
  for (const r of w.rocks) {
    if (r.ore > 0 && dist(s.x, s.y, r.x, r.y) < r.radius + CONFIG.MINE_RANGE) {
      return { kind: 'rock', target: r, label: `Hold E — mine asteroid (${r.ore} ore)` };
    }
  }
  if (!w.wreck.salvaged && dist(s.x, s.y, w.wreck.x, w.wreck.y) < 130) {
    return { kind: 'wreck', target: w.wreck, label: 'Press E — salvage the Meridian' };
  }
  if (dist(s.x, s.y, w.station.x, w.station.y) < 95) {
    return { kind: 'station', target: w.station, label: 'Press E — dock at Haven Port' };
  }
  return null;
}

// Orbital velocity of a planet or rock (anomalies are static).
function targetVelocity(t) {
  if (t.orbitR === undefined || t.speed === undefined) return { vx: 0, vy: 0 };
  return {
    vx: -Math.sin(t.angle) * t.speed * t.orbitR,
    vy: Math.cos(t.angle) * t.speed * t.orbitR,
  };
}

// Tractor assist: while the pilot holds E near a moving target, the ship
// gently matches its orbital velocity so scanning/mining stays in range.
function matchVelocity(t, dt) {
  const s = G.ship;
  const tv = targetVelocity(t);
  const k = Math.min(1, dt * 3);
  s.vx += (tv.vx - s.vx) * k;
  s.vy += (tv.vy - s.vy) * k;
}

function doInteract(dt) {
  const s = G.ship;
  const it = nearestInteractable();
  if (!it) { G.scanTarget = null; return; }
  if (it.kind === 'planet' || it.kind === 'anomaly') {
    const t = it.target;
    const scanTime = (it.kind === 'planet' ? CONFIG.SCAN_TIME : CONFIG.ANOMALY_SCAN_TIME) / s.scanMul;
    t.scanTime = scanTime;
    G.scanTarget = t;
    if (Input.interact) {
      matchVelocity(t, dt);
      t.scanProgress += dt;
      if (Math.random() < dt * 8) {
        burst(t.x + (Math.random() - 0.5) * 40, t.y + (Math.random() - 0.5) * 40, '#7dffb0', 1, 30);
      }
      if (t.scanProgress >= scanTime) {
        if (it.kind === 'planet') {
          t.charted = true;
          s.science += t.science;
          addLog(`Charted ${t.name} (${t.kind}). +${t.science} science. ${t.desc}`);
          if (t.xeno) {
            s.xeno += t.xeno;
            addLog(`Xenocrystal veins found on ${t.name}! +${t.xeno} Xenocrystal.`);
          }
          toast(`${t.name} charted — ${t.resource} noted`);
          AudioSys.chime();
        } else {
          t.scanned = true;
          s.science += 40;
          addLog(`${t.name} scanned. ${t.lore}`);
          if (t.name === 'The Shimmer' || t.name === 'Echo Buoy') {
            s.xeno += 1;
            addLog('A Xenocrystal shard recovered! +1 Xenocrystal.');
          } else {
            s.science += 20;
            addLog('Signal decoded — partial star charts. +20 science.');
          }
          toast(`${t.name} scanned`);
          AudioSys.chime();
        }
        t.scanProgress = 0;
        G.scanTarget = null;
        checkWin();
      }
    } else {
      t.scanProgress = Math.max(0, t.scanProgress - dt * 2);
      if (t.scanProgress === 0) G.scanTarget = null;
    }
    return;
  }
  if (it.kind === 'rock') {
    G.scanTarget = null;
    if (Input.interact) {
      matchVelocity(it.target, dt);
      s.mineT += dt;
      if (s.mineT >= CONFIG.MINE_TICK) {
        s.mineT = 0;
        it.target.ore -= 1;
        s.ore += 1;
        burst(it.target.x, it.target.y, '#ffd76a', 5, 60);
        AudioSys.blip(520 + Math.random() * 120, 0.06, 'square', 0.06);
        if (it.target.ore === 0) addLog('Asteroid depleted. Ore veins run dry here.');
      }
    }
    return;
  }
  if (it.kind === 'wreck') {
    G.scanTarget = null;
    return; // handled on key press
  }
  if (it.kind === 'station') {
    G.scanTarget = null;
    return; // handled on key press
  }
}

// ---------- physics & hazards ----------

function step(dt) {
  const s = G.ship;
  const w = G.world;
  G.missionTime += dt;
  updateWorld(w, dt);

  // Steering: manual keys cancel the waypoint.
  const manual = Input.up || Input.down || Input.left || Input.right;
  if (manual) G.waypoint = null;

  let thrust = 0;
  if (G.state === 'playing') {
    if (Input.left) s.angle -= CONFIG.SHIP_TURN * dt;
    if (Input.right) s.angle += CONFIG.SHIP_TURN * dt;
    if (Input.up && s.fuel > 0) thrust = 1;
    if (Input.down) {
      // Brake: damp velocity, small fuel cost.
      s.vx *= Math.max(0, 1 - 2.2 * dt);
      s.vy *= Math.max(0, 1 - 2.2 * dt);
      if (s.fuel > 0) s.fuel = Math.max(0, s.fuel - CONFIG.FUEL_BURN_BRAKE * dt);
    }
    // Autopilot to waypoint.
    if (G.waypoint && s.fuel > 0) {
      const dx = G.waypoint.x - s.x, dy = G.waypoint.y - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 70) {
        G.waypoint = null;
      } else {
        const want = Math.atan2(dy, dx);
        let diff = want - s.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.angle += Math.max(-CONFIG.SHIP_TURN * dt, Math.min(CONFIG.SHIP_TURN * dt, diff));
        if (Math.abs(diff) < 0.5) thrust = 0.8;
      }
    }
  }

  G.thrusting = thrust > 0;
  if (thrust > 0) {
    const a = CONFIG.SHIP_THRUST * s.thrustMul * thrust;
    s.vx += Math.cos(s.angle) * a * dt;
    s.vy += Math.sin(s.angle) * a * dt;
    s.fuel = Math.max(0, s.fuel - CONFIG.FUEL_BURN_THRUST * thrust * dt);
    if (Math.random() < dt * 30) {
      G.particles.push({
        x: s.x - Math.cos(s.angle) * 14, y: s.y - Math.sin(s.angle) * 14,
        vx: -Math.cos(s.angle) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(s.angle) * 60 + (Math.random() - 0.5) * 30,
        life: 0.4, maxLife: 0.4, color: '#ff9d5c', size: 2.5,
      });
    }
  }
  AudioSys.thrust(G.thrusting && G.state === 'playing');

  // Drag + speed cap.
  const drag = Math.max(0, 1 - CONFIG.SHIP_DRAG * dt);
  s.vx *= drag; s.vy *= drag;
  const spd = Math.hypot(s.vx, s.vy);
  if (spd > CONFIG.SHIP_MAX_SPEED) {
    s.vx = (s.vx / spd) * CONFIG.SHIP_MAX_SPEED;
    s.vy = (s.vy / spd) * CONFIG.SHIP_MAX_SPEED;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;

  // World boundary: soft push back.
  const dc = Math.hypot(s.x, s.y);
  if (dc > CONFIG.WORLD_RADIUS) {
    const nx = s.x / dc, ny = s.y / dc;
    s.x = nx * CONFIG.WORLD_RADIUS;
    s.y = ny * CONFIG.WORLD_RADIUS;
    s.vx -= nx * Math.abs(s.vx) * 0.5 + nx * 40;
    s.vy -= ny * Math.abs(s.vy) * 0.5 + ny * 40;
    toast('Edge of the Reach — nothing charted out there.');
  }

  // Solar scoop + heat near the star.
  const dStar = Math.hypot(s.x, s.y);
  const heatRange = s.upgrades.scoop ? 450 : CONFIG.HEAT_RANGE;
  if (dStar < CONFIG.SCOOP_RANGE && s.fuel < s.fuelMax) {
    s.fuel = Math.min(s.fuelMax, s.fuel + CONFIG.SCOOP_RATE * s.scoopMul * dt);
  }
  if (dStar < heatRange) {
    hurt(CONFIG.HEAT_DPS * dt, 'heat');
  }
  if (dStar < CONFIG.STAR_RADIUS + 24) {
    // Bounced off the star itself.
    const nx = s.x / (dStar || 1), ny = s.y / (dStar || 1);
    s.x = nx * (CONFIG.STAR_RADIUS + 24);
    s.y = ny * (CONFIG.STAR_RADIUS + 24);
    s.vx = nx * 220; s.vy = ny * 220;
    hurt(18, 'star');
  }

  // Planet collisions (soft bump + damage if fast).
  for (const p of w.planets) {
    const d = dist(s.x, s.y, p.x, p.y);
    if (d < p.radius + CONFIG.SHIP_RADIUS) {
      const nx = (s.x - p.x) / (d || 1), ny = (s.y - p.y) / (d || 1);
      s.x = p.x + nx * (p.radius + CONFIG.SHIP_RADIUS);
      s.y = p.y + ny * (p.radius + CONFIG.SHIP_RADIUS);
      const into = -(s.vx * nx + s.vy * ny);
      if (into > 60) hurt(into * 0.03, 'planet');
      s.vx = Math.abs(s.vx) * nx * 0.4 + s.vx * 0.4;
      s.vy = Math.abs(s.vy) * ny * 0.4 + s.vy * 0.4;
    }
  }
  // Rock collisions.
  s.collideT -= dt;
  for (const r of w.rocks) {
    if (r.ore < 0) continue;
    const d = dist(s.x, s.y, r.x, r.y);
    if (d < r.radius + CONFIG.SHIP_RADIUS) {
      const nx = (s.x - r.x) / (d || 1), ny = (s.y - r.y) / (d || 1);
      s.x = r.x + nx * (r.radius + CONFIG.SHIP_RADIUS);
      s.y = r.y + ny * (r.radius + CONFIG.SHIP_RADIUS);
      if (s.collideT <= 0 && spd > 90) {
        hurt(4, 'rock');
        s.collideT = 0.6;
        AudioSys.blip(140, 0.15, 'square', 0.1);
      }
      s.vx = nx * 120 + s.vx * 0.3;
      s.vy = ny * 120 + s.vy * 0.3;
    }
  }
  // Void mites near Umbra.
  for (const m of w.mites) {
    const d = dist(s.x, s.y, m.x, m.y);
    if (d < m.r + CONFIG.SHIP_RADIUS) {
      const nx = (s.x - m.x) / (d || 1), ny = (s.y - m.y) / (d || 1);
      s.vx = nx * 260; s.vy = ny * 260;
      if (s.collideT <= 0) {
        hurt(8, 'mite');
        s.collideT = 0.8;
        toast('Void mites! They chew through hull plating.');
      }
    }
  }
  // Solar flare cone.
  const f = w.flare;
  if (f.active) {
    const ang = Math.atan2(s.y, s.x);
    let diff = ang - f.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (dStar < CONFIG.FLARE_RANGE && Math.abs(diff) < CONFIG.FLARE_ARC) {
      hurt(CONFIG.FLARE_DPS * dt, 'flare');
      G.flareAlarmT -= dt;
      if (G.flareAlarmT <= 0) { AudioSys.alarm(); G.flareAlarmT = 1.2; }
    }
  } else if (f.warn) {
    G.flareAlarmT -= dt;
    if (G.flareAlarmT <= 0) { AudioSys.alarm(); G.flareAlarmT = 1.0; }
  }

  // Particles.
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
  if (G.particles.length > 400) G.particles.splice(0, G.particles.length - 400);

  s.hurtT = Math.max(0, s.hurtT - dt * 1.5);

  // Adrift: no fuel, barely moving, nowhere to scoop or dock.
  const nearHelp = dStar < CONFIG.SCOOP_RANGE || dist(s.x, s.y, w.station.x, w.station.y) < 300;
  if (s.fuel <= 0 && spd < 25 && !nearHelp) {
    s.adriftT += dt;
    if (s.adriftT > 10) endGame(false, 'Out of fuel and out of reach. The Kestrel drifts silent in the dark.');
  } else {
    s.adriftT = 0;
  }

  // Interactions (only while playing).
  if (G.state === 'playing') doInteract(dt);

  // Camera follows the ship.
  const cam = G.camera;
  cam.x += (s.x - cam.x) * Math.min(1, dt * 4);
  cam.y += (s.y - cam.y) * Math.min(1, dt * 4);

  // Clicks: set a waypoint while playing.
  const click = Input.consumeClick();
  if (click && G.state === 'playing') {
    const wx = cam.x + (click.x - canvas.width / 2);
    const wy = cam.y + (click.y - canvas.height / 2);
    G.waypoint = { x: wx, y: wy };
    AudioSys.blip(700, 0.06, 'sine', 0.07);
  }

  if (G.toastT > 0) G.toastT -= dt;
}

function hurt(amount, kind) {
  const s = G.ship;
  if (G.state !== 'playing') return;
  s.hull -= amount;
  s.hurtT = 1;
  if (s.hull <= 0) {
    s.hull = 0;
    burst(s.x, s.y, '#ff6a5a', 40, 200);
    burst(s.x, s.y, '#ffd76a', 25, 140);
    endGame(false, kind === 'flare'
      ? 'Caught in a solar flare. The Kestrel burned bright and brief.'
      : 'Hull breach. The Kestrel broke apart over the Reach.');
  }
}

// HUD values are stashed on G; render.js draws them on the canvas.
function updateHUD() {
  const s = G.ship;
  G.objectiveText =
    `Chart planets ${chartedCount()}/6  ·  Xenocrystal ${s.xeno}/${CONFIG.XENO_NEEDED}  ·  ` +
    (chartedCount() === 6 && s.xeno >= CONFIG.XENO_NEEDED
      ? 'Jump drive ready!'
      : s.xeno > 0 ? 'Umbra and the anomalies hold Xenocrystal'
      : 'Scan planets (hold E) · Mine asteroids · Dock at Haven Port');
  const it = G.state === 'playing' ? nearestInteractable() : null;
  if (it) {
    G.promptText = it.label;
    G.promptVisible = true;
  } else if (s.fuel < 20) {
    G.promptText = 'LOW FUEL — scoop near Ember or dock at Haven Port';
    G.promptVisible = true;
  } else {
    G.promptVisible = false;
  }
}

// ---------- shop ----------

function openShop() {
  G.state = 'docked';
  AudioSys.thrust(false);
  renderShop();
  hud.shop.classList.remove('hidden');
}

function closeShop() {
  hud.shop.classList.add('hidden');
  if (G.state === 'docked') G.state = 'playing';
}

function renderShop() {
  const s = G.ship;
  $('shop-credits').textContent = `${s.credits} cr  ·  Ore ${s.ore}  ·  Fuel ${Math.floor(s.fuel)}/${s.fuelMax}  ·  Hull ${Math.floor(s.hull)}/${s.hullMax}`;
  const list = $('shop-list');
  list.innerHTML = '';
  const mkBtn = (label, cost, disabled, fn) => {
    const b = document.createElement('button');
    b.className = 'shop-btn';
    b.textContent = label;
    b.disabled = disabled;
    b.onclick = () => { fn(); renderShop(); updateHUD(); };
    list.appendChild(b);
  };
  const refuelCost = Math.ceil((s.fuelMax - s.fuel) * 0.4);
  mkBtn(`Refuel to full — ${refuelCost} cr`, s.credits < refuelCost || s.fuel >= s.fuelMax, () => {
    s.credits -= refuelCost; s.fuel = s.fuelMax;
    addLog('Refuelled at Haven Port.');
  });
  mkBtn('Repair hull to full — 25 cr', s.credits < 25 || s.hull >= s.hullMax, () => {
    s.credits -= 25; s.hull = s.hullMax;
    addLog('Hull repaired at Haven Port.');
  });
  mkBtn(`Sell all ore (${s.ore} × ${CONFIG.ORE_PRICE} cr)`, s.ore === 0, () => {
    s.credits += s.ore * CONFIG.ORE_PRICE;
    addLog(`Sold ${s.ore} ore for ${s.ore * CONFIG.ORE_PRICE} credits.`);
    s.ore = 0;
  });
  for (const u of UPGRADES) {
    const owned = !!s.upgrades[u.id];
    mkBtn(`${u.name} — ${owned ? 'INSTALLED' : u.cost + ' cr · ' + u.desc}`, owned || s.credits < u.cost, () => {
      s.credits -= u.cost;
      s.upgrades[u.id] = true;
      if (u.id === 'tank') { s.fuelMax += 50; s.fuel += 50; }
      if (u.id === 'hull') { s.hullMax += 50; s.hull = s.hullMax; }
      if (u.id === 'scanner') s.scanMul = 2;
      if (u.id === 'scoop') s.scoopMul = 2;
      if (u.id === 'engine') s.thrustMul = 1.35;
      addLog(`${u.name} installed on the Kestrel.`);
      AudioSys.chime();
    });
  }
}

// ---------- actions ----------

function onAction(key) {
  if (G.state === 'title') {
    if (key === 'enter' || key === ' ') startGame();
    return;
  }
  if (key === 'm') {
    if (G.state === 'playing') { G.state = 'map'; AudioSys.blip(600, 0.06, 'sine', 0.07); }
    else if (G.state === 'map') G.state = 'playing';
    return;
  }
  if (key === 'escape' || key === 'p') {
    if (G.state === 'map') G.state = 'playing';
    else if (G.state === 'docked') closeShop();
    else if (G.state === 'playing') { G.state = 'paused'; toast('Paused — P to resume'); }
    else if (G.state === 'paused') G.state = 'playing';
    return;
  }
  if (key === 'u') {
    const muted = AudioSys.toggleMute();
    toast(muted ? 'Sound off' : 'Sound on');
    return;
  }
  if (G.state === 'playing' && key === 'e') {
    const it = nearestInteractable();
    if (it && it.kind === 'wreck') {
      G.world.wreck.salvaged = true;
      G.ship.credits += G.world.wreck.salvage;
      addLog(`Salvaged the Meridian: +${G.world.wreck.salvage} credits of sealed cargo.`);
      toast(`Salvaged +${G.world.wreck.salvage} credits`);
      AudioSys.chime();
    } else if (it && it.kind === 'station') {
      openShop();
    }
  }
  if ((G.state === 'won' || G.state === 'lost') && (key === 'enter' || key === 'r')) {
    restart();
  }
}

function startGame() {
  G.state = 'playing';
  hud.title.classList.add('hidden');
  AudioSys.ensure();
  AudioSys.chime();
  toast('Fly with WASD or arrows — click space to set a waypoint');
}

function restart() {
  initGame();
  hud.end.classList.add('hidden');
  hud.shop.classList.add('hidden');
  hud.title.classList.remove('hidden');
  G.state = 'title';
}

// ---------- main loop ----------

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (G.state === 'playing') step(dt);
  else if (G.state === 'title') {
    // Slow drift behind the title screen.
    updateWorld(G.world, dt);
    G.camera.x = Math.cos(G.world.time * 0.02) * 1400;
    G.camera.y = Math.sin(G.world.time * 0.02) * 900;
    G.missionTime += dt;
  } else if (G.state === 'map') {
    updateWorld(G.world, dt * 0.2);
    // Clicking the star map sets a waypoint and returns to flight.
    // Inverse of the sqrt radius scale used to draw the map.
    const click = Input.consumeClick();
    if (click) {
      const R = Math.min(canvas.width, canvas.height) * 0.44;
      const dx = click.x - canvas.width / 2;
      const dy = click.y - canvas.height / 2;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const worldR = CONFIG.WORLD_RADIUS * Math.pow(Math.min(1, r / R), 2);
      G.waypoint = { x: Math.cos(a) * worldR, y: Math.sin(a) * worldR };
      G.state = 'playing';
      AudioSys.blip(700, 0.06, 'sine', 0.07);
    }
  }
  draw(G, canvas.width, canvas.height);
  updateHUD();
  requestAnimationFrame(frame);
}

// ---------- self-test (headless verification) ----------

function selfTest() {
  const results = {};
  try {
    initGame();
    G.state = 'playing';
    // Fly to Verdant on autopilot for 40 simulated seconds.
    const v = G.world.planets[1];
    G.waypoint = { x: v.x, y: v.y };
    for (let i = 0; i < 2400; i++) step(1 / 60);
    results.autopilot = {
      shipX: Math.round(G.ship.x), shipY: Math.round(G.ship.y),
      distToVerdant: Math.round(dist(G.ship.x, G.ship.y, v.x, v.y)),
      fuel: Math.round(G.ship.fuel),
    };
    // Park next to a rock and mine it (track it: rocks drift on their orbit).
    const rock = G.world.rocks.find((r) => r.ore > 0);
    Input.keys['e'] = true;
    for (let i = 0; i < 600; i++) {
      G.ship.x = rock.x + rock.radius + 40; G.ship.y = rock.y;
      G.ship.vx = 0; G.ship.vy = 0;
      step(1 / 60);
    }
    Input.keys['e'] = false;
    results.mining = { ore: G.ship.ore, rockOreLeft: rock.ore };
    // Park next to Verdant and scan it (track it: planets orbit the star).
    G.ship.vx = 0; G.ship.vy = 0;
    Input.keys['e'] = true;
    for (let i = 0; i < 400; i++) {
      G.ship.x = v.x + v.radius + 60; G.ship.y = v.y;
      G.ship.vx = 0; G.ship.vy = 0;
      step(1 / 60);
    }
    Input.keys['e'] = false;
    results.scanning = { verdantCharted: v.charted, science: G.ship.science, logLen: G.logEntries.length };
    // Scoop near the star.
    G.ship.x = 700; G.ship.y = 0; G.ship.vx = 0; G.ship.vy = 0; G.ship.fuel = 10;
    for (let i = 0; i < 300; i++) step(1 / 60);
    results.scoop = { fuel: Math.round(G.ship.fuel) };
    results.ok = results.mining.ore > 0 && results.scanning.verdantCharted && results.scoop.fuel > 10;
    // Win path: chart every planet and scan every anomaly.
    for (const p of G.world.planets) {
      Input.keys['e'] = true;
      for (let i = 0; i < 500 && !p.charted; i++) {
        G.ship.x = p.x + p.radius + 60; G.ship.y = p.y;
        G.ship.vx = 0; G.ship.vy = 0;
        step(1 / 60);
      }
      Input.keys['e'] = false;
    }
    for (const a of G.world.anomalies) {
      Input.keys['e'] = true;
      for (let i = 0; i < 500 && !a.scanned; i++) {
        G.ship.x = a.x + 60; G.ship.y = a.y;
        G.ship.vx = 0; G.ship.vy = 0;
        step(1 / 60);
      }
      Input.keys['e'] = false;
    }
    results.winPath = {
      charted: G.world.planets.filter((p) => p.charted).length,
      anomalies: G.world.anomalies.filter((a) => a.scanned).length,
      xeno: G.ship.xeno,
      state: G.state,
    };
    results.ok = results.ok
      && results.winPath.charted === 6
      && results.winPath.anomalies === 3
      && G.ship.xeno >= CONFIG.XENO_NEEDED
      && G.state === 'won';
  } catch (e) {
    results.ok = false;
    results.error = String(e && e.stack || e);
  }
  hud.debug.textContent = 'SELFTEST ' + JSON.stringify(results);
  document.title = 'SELFTEST ' + (results.ok ? 'PASS' : 'FAIL');
}

// ---------- boot ----------

initGame();
Input.init(canvas, onAction);
$('title-start').addEventListener('click', () => { AudioSys.ensure(); startGame(); });
$('shop-close').addEventListener('click', closeShop);
$('end-restart').addEventListener('click', restart);
$('mute-btn').addEventListener('click', () => {
  const muted = AudioSys.toggleMute();
  $('mute-btn').textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
});

const params = new URLSearchParams(location.search);
if (params.get('selftest') === '1' || params.get('shot')) AudioSys.muted = true;
if (params.get('selftest') === '1') {
  selfTest();
} else if (params.get('shot')) {
  const shot = params.get('shot');
  stageShot(G, shot);
  if (shot === 'win') endGame(true);
  if (shot === 'mine') Input.keys['e'] = true;
}
requestAnimationFrame(frame);
