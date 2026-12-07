// All canvas drawing: space, star, planets, ship, effects, minimap, star map.
// Art is drawn in code — no image files are loaded.

import { CONFIG } from './config.js';

let nebulaCanvas = null;

function buildNebula() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  const blobs = [
    [300, 300, 420, 'rgba(64, 40, 140, 0.20)'],
    [750, 220, 360, 'rgba(16, 90, 110, 0.16)'],
    [600, 750, 460, 'rgba(120, 40, 80, 0.14)'],
    [200, 800, 300, 'rgba(20, 60, 130, 0.16)'],
    [850, 650, 300, 'rgba(90, 30, 120, 0.12)'],
  ];
  for (const [x, y, r, col] of blobs) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 1024);
  }
  nebulaCanvas = c;
}

function drawBackground(ctx, cam, W, H, time) {
  if (!nebulaCanvas) buildNebula();
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, W, H);
  // Nebula, slow parallax.
  const nx = -((cam.x * 0.12) % 1024);
  const ny = -((cam.y * 0.12) % 1024);
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      ctx.drawImage(nebulaCanvas, nx + ix * 1024, ny + iy * 1024);
    }
  }
}

function drawStarfield(ctx, cam, W, H, world, time) {
  for (const layer of world.starfield) {
    ctx.fillStyle = '#ffffff';
    for (const s of layer.stars) {
      const sx = (((s.x - cam.x * layer.depth) % (W + 80)) + W + 80) % (W + 80) - 40;
      const sy = (((s.y - cam.y * layer.depth) % (H + 80)) + H + 80) % (H + 80) - 40;
      const tw = 0.5 + 0.5 * Math.sin(time * 1.5 + s.tw);
      ctx.globalAlpha = 0.35 + 0.55 * tw * layer.depth;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, cam, world, time) {
  const s = world.star;
  const sx = 0, sy = 0; // star sits at the world origin; context is already translated
  const pulse = 1 + 0.02 * Math.sin(time * 0.8);
  const R = s.radius * pulse;
  // Corona.
  let g = ctx.createRadialGradient(sx, sy, R * 0.4, sx, sy, R * 3.2);
  g.addColorStop(0, 'rgba(255, 150, 60, 0.35)');
  g.addColorStop(0.4, 'rgba(255, 90, 40, 0.12)');
  g.addColorStop(1, 'rgba(255, 60, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, R * 3.2, 0, Math.PI * 2); ctx.fill();
  // Body.
  g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
  g.addColorStop(0, '#fff8d0');
  g.addColorStop(0.55, '#ffb347');
  g.addColorStop(1, '#ff5e3a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, R, 0, Math.PI * 2); ctx.fill();
  // Flare cone.
  const f = world.flare;
  if (f.warn || f.active) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(f.angle);
    const len = CONFIG.FLARE_RANGE;
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, f.active ? 'rgba(255, 120, 40, 0.85)' : 'rgba(255, 120, 40, 0.25)');
    grad.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, len, -CONFIG.FLARE_ARC, CONFIG.FLARE_ARC);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Star label.
  ctx.fillStyle = 'rgba(255, 200, 120, 0.9)';
  ctx.font = '12px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER', sx, sy - R - 12);
}

function drawPlanet(ctx, p, cam, time) {
  const lx = -p.x, ly = -p.y; // light direction: from star (origin) toward planet
  const ll = Math.hypot(lx, ly) || 1;
  const hx = (lx / ll) * p.radius * 0.35, hy = (ly / ll) * p.radius * 0.35;
  // Atmosphere.
  ctx.strokeStyle = p.atmo;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 5, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  // Body.
  const g = ctx.createRadialGradient(p.x - hx, p.y - hy, p.radius * 0.15, p.x, p.y, p.radius);
  g.addColorStop(0, p.color);
  g.addColorStop(0.75, p.color);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
  // Surface bands for variety.
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.clip();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = p.dark;
  ctx.fillRect(p.x - p.radius, p.y - p.radius * 0.3, p.radius * 2, p.radius * 0.22);
  ctx.fillRect(p.x - p.radius, p.y + p.radius * 0.35, p.radius * 2, p.radius * 0.16);
  ctx.restore();
  ctx.globalAlpha = 1;
  // Rings for Zephyr.
  if (p.rings) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.35);
    ctx.strokeStyle = 'rgba(240, 210, 150, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, 0, p.radius * 1.9, p.radius * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 210, 150, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, p.radius * 2.2, p.radius * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Charted marker.
  if (p.charted) {
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 12, 0, Math.PI * 2); ctx.stroke();
  }
  // Label.
  ctx.fillStyle = p.charted ? '#7dffb0' : 'rgba(220, 235, 255, 0.9)';
  ctx.font = 'bold 13px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), p.x, p.y - p.radius - 16);
  ctx.font = '11px ui-monospace, Consolas, monospace';
  ctx.fillStyle = 'rgba(180, 200, 230, 0.75)';
  ctx.fillText(p.charted ? 'CHARTED · ' + p.resource : p.kind, p.x, p.y - p.radius - 30);
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  ctx.fillStyle = '#8a7f74';
  ctx.strokeStyle = '#5c534a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < r.verts.length; i++) {
    const a = (i / r.verts.length) * Math.PI * 2;
    const rr = r.radius * r.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (r.ore > 0) {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(-r.radius * 0.25, -r.radius * 0.2, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r.radius * 0.3, r.radius * 0.25, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawStation(ctx, st, time) {
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(time * 0.2);
  ctx.fillStyle = '#c8d4e0';
  ctx.strokeStyle = '#7fa0b8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a5a78';
  ctx.fillRect(-30, -4, 60, 8);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(-34, -3, 6, 6);
  ctx.fillRect(28, -3, 6, 6);
  ctx.restore();
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HAVEN PORT', st.x, st.y - 42);
  ctx.font = '11px ui-monospace, Consolas, monospace';
  ctx.fillStyle = 'rgba(160, 200, 230, 0.75)';
  ctx.fillText('dock · refuel · trade', st.x, st.y - 56);
}

function drawWreck(ctx, w, time) {
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(-0.5);
  ctx.globalAlpha = w.salvaged ? 0.45 : 1;
  ctx.fillStyle = '#6a5a48';
  ctx.strokeStyle = '#453a2c';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-34, -10); ctx.lineTo(30, -14); ctx.lineTo(40, 0); ctx.lineTo(28, 12); ctx.lineTo(-30, 10); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff5e3a';
  ctx.beginPath(); ctx.arc(8, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(220, 210, 190, 0.9)';
  ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(w.salvaged ? 'MERIDIAN — SALVAGED' : 'WRECK OF THE MERIDIAN', w.x, w.y - 30);
}

function drawAnomaly(ctx, a, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 2.2);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = a.scanned ? 'rgba(125, 255, 176, 0.9)' : `rgba(190, 140, 255, ${0.5 + 0.5 * pulse})`;
  ctx.lineWidth = 2;
  const s = 12 + 3 * pulse;
  ctx.strokeRect(-s, -s, s * 2, s * 2);
  ctx.strokeRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
  ctx.restore();
  ctx.fillStyle = a.scanned ? '#7dffb0' : '#c9a6ff';
  ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText((a.scanned ? '✓ ' : '? ') + a.name.toUpperCase(), a.x, a.y - 26);
}

function drawShip(ctx, ship, time, thrusting) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame.
  if (thrusting) {
    const fl = 16 + Math.random() * 12;
    const grad = ctx.createLinearGradient(-12, 0, -12 - fl, 0);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    grad.addColorStop(0.5, 'rgba(255, 120, 40, 0.8)');
    grad.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-10, -5); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-10, 5); ctx.closePath();
    ctx.fill();
  }
  // Hull: sleek dart.
  const grad = ctx.createLinearGradient(-14, 0, 18, 0);
  grad.addColorStop(0, '#5a7a96');
  grad.addColorStop(0.6, '#c8d8e8');
  grad.addColorStop(1, '#eef6ff');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#2a4a66';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-8, -11); ctx.lineTo(-14, -5); ctx.lineTo(-14, 5); ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#59d8ff';
  ctx.beginPath(); ctx.arc(7, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  // Wing lights.
  ctx.fillStyle = '#ff5e3a';
  ctx.beginPath(); ctx.arc(-10, -9, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-10, 9, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Shield ring when recently hurt.
  if (ship.hurtT > 0) {
    ctx.strokeStyle = `rgba(255, 70, 60, ${ship.hurtT})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 24, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWaypoint(ctx, wp, time) {
  const pulse = 10 + 3 * Math.sin(time * 4);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(wp.x, wp.y, pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(wp.x - pulse - 6, wp.y); ctx.lineTo(wp.x - pulse + 2, wp.y);
  ctx.moveTo(wp.x + pulse - 2, wp.y); ctx.lineTo(wp.x + pulse + 6, wp.y);
  ctx.moveTo(wp.x, wp.y - pulse - 6); ctx.lineTo(wp.x, wp.y - pulse + 2);
  ctx.moveTo(wp.x, wp.y + pulse - 2); ctx.lineTo(wp.x, wp.y + pulse + 6);
  ctx.stroke();
}

function drawMinimap(ctx, G, W, H) {
  const size = 132;
  const x0 = W - size - 16, y0 = H - size - 16;
  const scale = size / (CONFIG.WORLD_RADIUS * 2);
  ctx.save();
  ctx.fillStyle = 'rgba(4, 10, 22, 0.72)';
  ctx.strokeStyle = 'rgba(120, 180, 230, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x0 + size / 2, y0 + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  const px = (wx) => x0 + size / 2 + wx * scale;
  const py = (wy) => y0 + size / 2 + wy * scale;
  // Star.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(px(0), py(0), 4, 0, Math.PI * 2); ctx.fill();
  // Planets.
  for (const p of G.world.planets) {
    ctx.fillStyle = p.charted ? '#7dffb0' : p.color;
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), p.charted ? 3 : 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // Station, wreck, anomalies.
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(px(G.world.station.x) - 2, py(G.world.station.y) - 2, 4, 4);
  ctx.fillStyle = '#c9a6ff';
  for (const a of G.world.anomalies) {
    ctx.beginPath(); ctx.arc(px(a.x), py(a.y), 2, 0, Math.PI * 2); ctx.fill();
  }
  // Waypoint.
  if (G.waypoint) {
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(px(G.waypoint.x), py(G.waypoint.y), 4, 0, Math.PI * 2); ctx.stroke();
  }
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px(G.ship.x), py(G.ship.y), 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Full-system star map overlay. Uses a sqrt radius scale so the inner
// planets spread out enough for their labels to read.
function drawStarMap(ctx, G, W, H) {
  ctx.fillStyle = 'rgba(2, 5, 14, 0.88)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  const R = Math.min(W, H) * 0.44;
  const mapPos = (wx, wy) => {
    const d = Math.hypot(wx, wy);
    const r = R * Math.sqrt(Math.max(0, d) / CONFIG.WORLD_RADIUS);
    const a = Math.atan2(wy, wx);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  };
  ctx.strokeStyle = 'rgba(120, 180, 230, 0.25)';
  ctx.lineWidth = 1;
  for (const p of G.world.planets) {
    ctx.beginPath(); ctx.arc(cx, cy, R * Math.sqrt(p.orbitR / CONFIG.WORLD_RADIUS), 0, Math.PI * 2); ctx.stroke();
  }
  // Star.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 13px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER', cx, cy - 18);
  // Planets with names.
  for (const p of G.world.planets) {
    const pos = mapPos(p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.charted ? '#7dffb0' : '#dfeaff';
    ctx.font = 'bold 13px ui-monospace, Consolas, monospace';
    ctx.fillText((p.charted ? '✓ ' : '') + p.name.toUpperCase(), pos.x, pos.y - 14);
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.fillStyle = 'rgba(170, 195, 225, 0.8)';
    ctx.fillText(p.charted ? 'CHARTED' : p.kind, pos.x, pos.y + 20);
  }
  // Station (label to the right so it never sits on Verdant's label).
  const st = mapPos(G.world.station.x, G.world.station.y);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('◆ HAVEN PORT', st.x + 10, st.y + 4);
  ctx.textAlign = 'center';
  // Anomalies and wreck — labels below their markers so they never
  // collide with the planet names drawn above theirs.
  ctx.fillStyle = '#c9a6ff';
  for (const a of G.world.anomalies) {
    const pos = mapPos(a.x, a.y);
    ctx.fillText('◇ ' + a.name.toUpperCase(), pos.x, pos.y + 22);
  }
  const wk = mapPos(G.world.wreck.x, G.world.wreck.y);
  ctx.fillStyle = '#d8c8a8';
  ctx.fillText('✦ WRECK OF THE MERIDIAN', wk.x, wk.y + 22);
  // Ship + waypoint.
  const sh = mapPos(G.ship.x, G.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sh.x, sh.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('KESTREL', sh.x + 9, sh.y + 4);
  ctx.textAlign = 'center';
  if (G.waypoint) {
    const wp = mapPos(G.waypoint.x, G.waypoint.y);
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(wp.x, wp.y, 8, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200, 220, 245, 0.85)';
  ctx.font = '13px ui-monospace, Consolas, monospace';
  ctx.fillText('STAR MAP — click a world to set a waypoint · M or Esc to close', cx, H - 22);
}

// HUD drawn on the canvas itself, so the resource figures, log and
// objectives are part of every render — including screenshots.
function drawHUD(ctx, G, W, H) {
  const s = G.ship;
  const mono = 'ui-monospace, Consolas, monospace';
  if (G.state === 'title') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 44px ${mono}`;
    ctx.shadowColor = 'rgba(89, 216, 255, 0.8)';
    ctx.shadowBlur = 24;
    ctx.fillText('ASTRAL PROSPECTOR', W / 2, H * 0.30);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#59d8ff';
    ctx.font = `15px ${mono}`;
    ctx.fillText('A  S U R V E Y  O F  T H E  V E R I D I A N  R E A C H', W / 2, H * 0.30 + 32);
    ctx.fillStyle = '#b8cce4';
    ctx.font = `13px ${mono}`;
    ctx.fillText('Pilot the survey ship Kestrel. Chart all six planets, mine the belt,', W / 2, H * 0.30 + 66);
    ctx.fillText('scan the anomalies, and gather Xenocrystal to charge the jump drive home.', W / 2, H * 0.30 + 86);
    ctx.fillStyle = '#8fa8c8';
    ctx.font = `12px ${mono}`;
    ctx.fillText('WASD / arrows — fly      E — scan / mine / dock      Click — autopilot      M — star map', W / 2, H * 0.30 + 122);
    const blink = 0.55 + 0.45 * Math.sin(G.world.time * 3);
    ctx.fillStyle = `rgba(89, 216, 255, ${blink})`;
    ctx.font = `bold 15px ${mono}`;
    ctx.fillText('— CLICK OR PRESS ENTER TO LAUNCH —', W / 2, H * 0.30 + 158);
    return;
  }
  if (G.state === 'won' || G.state === 'lost') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(2, 6, 14, 0.72)';
    ctx.fillRect(W / 2 - 330, H / 2 - 92, 660, 184);
    ctx.strokeStyle = 'rgba(120, 180, 230, 0.4)';
    ctx.strokeRect(W / 2 - 330, H / 2 - 92, 660, 184);
    ctx.fillStyle = G.state === 'won' ? '#7dffb0' : '#ff6a5a';
    ctx.font = `bold 30px ${mono}`;
    ctx.fillText(G.endTitle || '', W / 2, H / 2 - 48);
    ctx.fillStyle = '#b8cce4';
    ctx.font = `13px ${mono}`;
    wrapText(ctx, G.endText || '', W / 2, H / 2 - 16, 600, 20);
    ctx.fillStyle = '#ffd76a';
    ctx.font = `12px ${mono}`;
    ctx.fillText(G.endStats || '', W / 2, H / 2 + 62);
    return;
  }
  if (G.state === 'map') return; // the star map has its own labels

  // Top resource bar.
  ctx.fillStyle = 'rgba(2, 6, 14, 0.72)';
  ctx.fillRect(0, 0, W, 34);
  ctx.textAlign = 'left';
  ctx.font = `bold 13px ${mono}`;
  ctx.fillStyle = '#59d8ff';
  ctx.fillText('ASTRAL PROSPECTOR', 14, 22);
  ctx.font = `13px ${mono}`;
  const stats = [
    ['FUEL', `${Math.floor(s.fuel)} / ${s.fuelMax}`, '#59d8ff'],
    ['HULL', `${Math.floor(s.hull)} / ${s.hullMax}`, s.hull < 30 ? '#ff5e3a' : '#59d8a0'],
    ['ORE', `${s.ore}`, '#ffd76a'],
    ['CREDITS', `${s.credits} cr`, '#ffd76a'],
    ['SCIENCE', `${s.science}`, '#c9a6ff'],
    ['XENO', `${s.xeno} / 4`, '#7dffb0'],
    ['CHARTED', `${G.world.planets.filter((p) => p.charted).length} / 6`, '#7dffb0'],
  ];
  let x = 218;
  for (const [label, val, col] of stats) {
    ctx.fillStyle = '#8fa8c8';
    ctx.fillText(label, x, 22);
    ctx.fillStyle = col;
    ctx.fillText(val, x + ctx.measureText(label).width + 6, 22);
    x += ctx.measureText(label).width + ctx.measureText(val).width + 34;
  }
  // Fuel / hull mini bars.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(218, 26, 60, 4);
  ctx.fillStyle = '#59d8ff';
  ctx.fillRect(218, 26, 60 * (s.fuel / s.fuelMax), 4);

  // Survey log, top right.
  const logW = 360;
  const entries = G.logEntries.slice(-6);
  const logH = 26 + entries.length * 17;
  ctx.fillStyle = 'rgba(4, 12, 24, 0.78)';
  ctx.strokeStyle = 'rgba(120, 180, 230, 0.35)';
  ctx.beginPath(); ctx.roundRect(W - logW - 14, 44, logW, logH, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#59d8ff';
  ctx.font = `11px ${mono}`;
  ctx.fillText('— SURVEY LOG —', W - logW, 62);
  ctx.font = `12px ${mono}`;
  entries.forEach((e, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#ffffff' : '#b8cce4';
    ctx.fillText(e.length > 44 ? e.slice(0, 44) + '…' : e, W - logW, 82 + i * 17);
  });

  // Objective, bottom left.
  ctx.fillStyle = 'rgba(4, 12, 24, 0.78)';
  ctx.strokeStyle = 'rgba(120, 180, 230, 0.35)';
  const obj = G.objectiveText || '';
  const objW = ctx.measureText(obj).width + 24;
  ctx.beginPath(); ctx.roundRect(14, H - 44, objW, 30, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = `12px ${mono}`;
  ctx.fillText(obj, 26, H - 24);

  // Context prompt, bottom centre.
  if (G.promptVisible && G.promptText) {
    ctx.fillStyle = 'rgba(4, 12, 24, 0.85)';
    ctx.strokeStyle = '#7dffb0';
    const pw = ctx.measureText(G.promptText).width + 28;
    ctx.beginPath(); ctx.roundRect(W / 2 - pw / 2, H - 78, pw, 30, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7dffb0';
    ctx.textAlign = 'center';
    ctx.fillText(G.promptText, W / 2, H - 58);
    ctx.textAlign = 'left';
  }
  // Toast, top centre.
  if (G.toastT > 0 && G.toastText) {
    ctx.fillStyle = 'rgba(4, 12, 24, 0.85)';
    ctx.strokeStyle = '#ffd76a';
    const tw = ctx.measureText(G.toastText).width + 28;
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 44, tw, 30, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.textAlign = 'center';
    ctx.fillText(G.toastText, W / 2, 64);
    ctx.textAlign = 'left';
  }
  if (G.state === 'paused') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = `bold 22px ${mono}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', W / 2, H / 2);
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lh;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, cx, yy);
}

export function draw(G, W, H) {
  const ctx = G.ctx;
  const cam = G.camera;
  const time = G.world.time;
  ctx.clearRect(0, 0, W, H);

  if (G.state === 'map') {
    drawBackground(ctx, { x: 0, y: 0 }, W, H, time);
    drawStarMap(ctx, G, W, H);
    return;
  }

  drawBackground(ctx, cam, W, H, time);
  drawStarfield(ctx, cam, W, H, G.world, time);
  ctx.save();
  ctx.translate(W / 2 - cam.x, H / 2 - cam.y);
  // Reach boundary.
  ctx.strokeStyle = 'rgba(120, 180, 230, 0.18)';
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, CONFIG.WORLD_RADIUS, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  drawStar(ctx, cam, G.world, time);
  for (const p of G.world.planets) drawPlanet(ctx, p, cam, time);
  for (const r of G.world.rocks) {
    // Cheap culling: only draw rocks near the camera.
    if (Math.abs(r.x - cam.x) < W * 0.75 && Math.abs(r.y - cam.y) < H * 0.75) drawRock(ctx, r);
  }
  drawStation(ctx, G.world.station, time);
  drawWreck(ctx, G.world.wreck, time);
  for (const a of G.world.anomalies) drawAnomaly(ctx, a, time);
  // Void mites.
  for (const m of G.world.mites) {
    const pulse = 0.5 + 0.5 * Math.sin(m.pulse * 2);
    ctx.fillStyle = `rgba(255, 70, 90, ${0.5 + 0.4 * pulse})`;
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff8090';
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 4 * pulse, 0, Math.PI * 2); ctx.stroke();
  }
  if (G.waypoint) drawWaypoint(ctx, G.waypoint, time);
  // Scan ring.
  if (G.scanTarget) {
    const t = G.scanTarget;
    const prog = t.scanProgress / (t.scanTime || CONFIG.SCAN_TIME);
    ctx.strokeStyle = '#7dffb0';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(t.x, t.y, (t.radius || 20) + 18 + 6 * Math.sin(time * 5), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(t.x, t.y, (t.radius || 20) + 26, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke();
  }
  drawParticles(ctx, G.particles);
  drawShip(ctx, G.ship, time, G.thrusting);
  ctx.restore();

  drawMinimap(ctx, G, W, H);
  drawHUD(ctx, G, W, H);

  // Hurt vignette.
  if (G.ship.hurtT > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8);
    g.addColorStop(0, 'rgba(255, 0, 0, 0)');
    g.addColorStop(1, `rgba(255, 30, 20, ${0.45 * G.ship.hurtT})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}
