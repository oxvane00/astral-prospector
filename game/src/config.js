// ASTRAL PROSPECTOR — configuration and world data.
// Original game: all names, art and numbers are invented for this entry.

export const CONFIG = {
  WORLD_RADIUS: 9200,
  STAR_RADIUS: 320,
  SHIP_RADIUS: 15,
  SHIP_THRUST: 300,        // px/s^2
  SHIP_TURN: 3.6,          // rad/s
  SHIP_MAX_SPEED: 430,
  SHIP_DRAG: 0.14,         // velocity damping per second
  SHIP_BRAKE: 240,
  FUEL_BURN_THRUST: 2.0,   // per second while thrusting
  FUEL_BURN_BRAKE: 0.8,
  FUEL_MAX: 100,
  HULL_MAX: 100,
  SCOOP_RANGE: 950,        // distance from star centre where scooping works
  SCOOP_RATE: 7,           // fuel per second
  HEAT_RANGE: 620,         // closer than this to the star centre: hull damage
  HEAT_DPS: 3,
  SCAN_RANGE_PAD: 130,     // extra range beyond a planet's radius for scanning
  SCAN_TIME: 2.6,          // seconds to chart a planet
  ANOMALY_SCAN_TIME: 2.0,
  MINE_RANGE: 110,
  MINE_TICK: 0.8,          // seconds per ore chunk
  ORE_PRICE: 6,            // credits per ore at the port
  XENO_NEEDED: 4,          // xenocrystal to charge the jump drive
  FLARE_EVERY: 42,         // seconds between solar flares
  FLARE_WARN: 3,           // seconds of warning before a flare fires
  FLARE_RANGE: 1900,
  FLARE_ARC: 0.55,         // half-angle of the flare cone (radians)
  FLARE_DPS: 14,
};

// The star of the Veridian Reach.
export const STAR = {
  name: 'Ember',
  radius: 320,
  colorCore: '#fff3b0',
  colorMid: '#ffb347',
  colorEdge: '#ff5e3a',
};

// Six planets, from innermost to outermost orbit.
export const PLANETS = [
  {
    name: 'Cinder', kind: 'Lava world', orbitR: 950, angle: 0.6, speed: 0.055,
    radius: 62, color: '#ff7a3c', dark: '#7a2a08', atmo: '#ff9d5c',
    desc: 'A scorched ball of basalt and lava flows. Rich in rare earths, hostile to everything else.',
    resource: 'Rare earths', science: 25,
  },
  {
    name: 'Verdant', kind: 'Ocean world', orbitR: 1650, angle: 2.4, speed: 0.04,
    radius: 88, color: '#2fae7d', dark: '#0d4d38', atmo: '#7fe0b2',
    desc: 'Endless teal seas under a thin sky. Haven Port hangs in orbit here — the only friendly dock in the Reach.',
    resource: 'Water ice', science: 25,
  },
  {
    name: 'Rustfall', kind: 'Desert world', orbitR: 2500, angle: 4.4, speed: 0.03,
    radius: 74, color: '#c96f3f', dark: '#6e3418', atmo: '#e8a06a',
    desc: 'Iron-red dunes and ancient riverbeds. Old rover tracks, older than any colony record.',
    resource: 'Iron ore', science: 25,
  },
  {
    name: 'Glaciem', kind: 'Ice world', orbitR: 3600, angle: 1.2, speed: 0.022,
    radius: 80, color: '#a8d8f0', dark: '#3d6a8a', atmo: '#d8f0ff',
    desc: 'A frozen mirror. Something glints under the ice at the southern pole — worth a closer look.',
    resource: 'Helium-3', science: 25,
  },
  {
    name: 'Zephyr', kind: 'Ringed giant', orbitR: 5100, angle: 5.4, speed: 0.015,
    radius: 150, color: '#d8b06a', dark: '#7a5a28', atmo: '#f0d090',
    desc: 'A banded gas giant wearing a glittering ring of ice. Its storms could swallow a fleet.',
    resource: 'Hydrogen', science: 25, rings: true,
  },
  {
    name: 'Umbra', kind: 'Twilight world', orbitR: 7000, angle: 3.1, speed: 0.011,
    radius: 68, color: '#6a5a9a', dark: '#241d45', atmo: '#9a8ad0',
    desc: 'A dim world at the edge of the light. Xenocrystal veins glow in its canyons — the key to getting home.',
    resource: 'Xenocrystal', science: 40, xeno: 2,
  },
];

// The asteroid belt sits between Rustfall and Glaciem.
export const BELT = { inner: 2850, outer: 3350, count: 130 };

export const STATION = {
  name: 'Haven Port',
  desc: 'The only friendly dock in the Reach. Refuel, repair, sell ore, buy upgrades.',
  orbitPlanet: 1, // Verdant
  orbitR: 190,
  orbitSpeed: 0.25,
  radius: 34,
};

export const WRECK = {
  name: 'Wreck of the Meridian',
  x: 4300, y: -1900,
  desc: 'A colony ship that never made it. Its cargo hold is still sealed.',
  salvage: 90, // credits
};

export const ANOMALIES = [
  { name: 'Signal Alpha', x: -2600, y: 2400, lore: 'A repeating signal in a dead language. It counts down from something. Nobody knows what.' },
  { name: 'The Shimmer', x: 1800, y: -4200, lore: 'A patch of space that refracts starlight wrong. Inside it: a Xenocrystal shard, floating free.' },
  { name: 'Echo Buoy', x: -5400, y: -2600, lore: 'An old survey buoy, still broadcasting its finder\'s name. A Xenocrystal shard is lodged in its frame.' },
];

export const UPGRADES = [
  { id: 'tank', name: 'Tank Mk II', cost: 60, desc: '+50 max fuel' },
  { id: 'hull', name: 'Hull Plating', cost: 80, desc: '+50 max hull, full repair' },
  { id: 'scanner', name: 'Fast Scanner', cost: 70, desc: 'Scan twice as fast' },
  { id: 'scoop', name: 'Scoop Array', cost: 90, desc: 'Scoop twice as fast, no heat to 450' },
  { id: 'engine', name: 'Engine Mk II', cost: 100, desc: '+35% thrust' },
];

export const MITES = [
  { x: 6600, y: 1500 }, { x: 7300, y: -900 }, { x: 6400, y: -1600 }, { x: 7600, y: 900 },
];
