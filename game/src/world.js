// Starfall Prospector — the world: ship physics, planets on their orbits, the
// survey that collects a planet's resource, fuel and refuelling, the discovery
// log, and the win condition (survey every planet). No rendering here, no DOM:
// step() advances the state and returns event flags, and main.js reads the
// state to draw it and to play sounds.

import { ASTEROIDS, FIELD, PLANETS, RESOURCE, SHIP, STATION, STEP, SUN, WIN_TOTAL } from './config.js';
import { makeRandom, range } from './random.js';

export const EVENT_SURVEY_START = 1;
export const EVENT_SURVEY_DONE = 2;
export const EVENT_REFUEL = 4;
export const EVENT_COMPLETE = 8;
export const EVENT_LOW_FUEL = 16;

function planetState(def) {
  return {
    ...def,
    angle: def.angle,
    surveyed: false,
    x: SUN.x + Math.cos(def.angle) * def.orbit,
    y: SUN.y + Math.sin(def.angle) * def.orbit,
  };
}

export function createWorld(seed = 1) {
  const rng = makeRandom(seed);
  // Drifting asteroids, seeded so the same seed draws the same map.
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS; i += 1) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 110, 340);
    asteroids.push({
      x: SUN.x + Math.cos(a) * r,
      y: SUN.y + Math.sin(a) * r,
      size: range(rng, 3, 8),
      rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.3, 0.3),
      vx: range(rng, -6, 6),
      vy: range(rng, -6, 6),
      shade: range(rng, 0.35, 0.7),
    });
  }
  // Star layers, seeded: each star is x, y, size, twinkle phase.
  const stars = { far: [], mid: [], near: [] };
  for (const [layer, count] of [['far', 170], ['mid', 110], ['near', 60]]) {
    for (let i = 0; i < count; i += 1) {
      stars[layer].push({
        x: range(rng, 0, FIELD.width),
        y: range(rng, 0, FIELD.height),
        size: layer === 'far' ? range(rng, 0.6, 1.2) : layer === 'mid' ? range(rng, 1.0, 1.8) : range(rng, 1.6, 2.6),
        phase: range(rng, 0, Math.PI * 2),
        warm: rng() < 0.22,
      });
    }
  }
  const stationAngle = STATION.angle;
  const world = {
    seed,
    time: 0,
    rng,
    stars,
    asteroids,
    planets: PLANETS.map(planetState),
    station: {
      angle: stationAngle,
      x: SUN.x + Math.cos(stationAngle) * STATION.orbit,
      y: SUN.y + Math.sin(stationAngle) * STATION.orbit,
    },
    ship: {
      x: SUN.x + Math.cos(stationAngle) * STATION.orbit + 34,
      y: SUN.y + Math.sin(stationAngle) * STATION.orbit + 18,
      vx: 0,
      vy: 0,
      angle: -0.6,
      fuel: SHIP.fuelMax,
      thrusting: false,
    },
    resources: { helium: 0, titanium: 0, xenocrystal: 0, ice: 0 },
    log: [],
    particles: [],
    survey: null, // { planet, progress } while a survey runs
    surveyed: 0,
    complete: false,
    over: false,
    lowFuelWarned: false,
  };
  log(world, 'Survey ship STARFALL launched from Aurelia Station. 9 planets await survey.');
  log(world, 'Fly to a planet and press E (or click SURVEY) to collect its resource.');
  return world;
}

function log(world, text) {
  world.log.push({ t: world.time, text });
  if (world.log.length > 40) world.log.shift();
}

/** Total resources collected, across all four kinds. */
export function totalResources(world) {
  return world.resources.helium + world.resources.titanium + world.resources.xenocrystal + world.resources.ice;
}

/** The nearest planet the ship is close enough to survey, or null. */
export function surveyTarget(world) {
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const dx = p.x - world.ship.x;
    const dy = p.y - world.ship.y;
    if (Math.hypot(dx, dy) <= p.size + SHIP.surveyRange) return p;
  }
  return null;
}

/** The nearest planet at all (surveyed or not), for the target list and autopilot. */
export function nearestPlanet(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/** Is the ship close enough to the station to refuel? */
export function nearStation(world) {
  return Math.hypot(world.station.x - world.ship.x, world.station.y - world.ship.y) <= STATION.refuelRange;
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7 + Math.random() * 0.5, max: 1.2, size: 1.5 + Math.random() * 2.5, color });
  }
}

/**
 * Advance the world one fixed step. `input` is { thrust, turn (-1/0/1), brake,
 * survey } — thrust and brake are booleans, turn steers. Returns event flags.
 */
export function step(world, input, dt = STEP) {
  let events = 0;
  world.time += dt;
  const ship = world.ship;

  // Planets and station travel their orbits.
  for (const p of world.planets) {
    p.angle += p.spin * dt;
    p.x = SUN.x + Math.cos(p.angle) * p.orbit;
    p.y = SUN.y + Math.sin(p.angle) * p.orbit;
  }
  world.station.angle += STATION.speed * dt;
  world.station.x = SUN.x + Math.cos(world.station.angle) * STATION.orbit;
  world.station.y = SUN.y + Math.sin(world.station.angle) * STATION.orbit;

  // Asteroids drift and wrap around the map edges.
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < -12) a.x = FIELD.width + 12;
    if (a.x > FIELD.width + 12) a.x = -12;
    if (a.y < -12) a.y = FIELD.height + 12;
    if (a.y > FIELD.height + 12) a.y = -12;
  }

  // Survey in progress: the ship holds still, the beam runs, then the resource lands.
  if (world.survey) {
    const s = world.survey;
    s.progress += dt / SHIP.surveyTime;
    // Keep the ship near the planet while surveying.
    ship.vx *= 0.9;
    ship.vy *= 0.9;
    if (Math.random() < 0.5) {
      const a = Math.random() * Math.PI * 2;
      world.particles.push({
        x: s.planet.x + Math.cos(a) * s.planet.size,
        y: s.planet.y + Math.sin(a) * s.planet.size,
        vx: Math.cos(a) * 24, vy: Math.sin(a) * 24,
        life: 0.5, max: 0.5, size: 2, color: RESOURCE[s.planet.resource].color,
      });
    }
    if (s.progress >= 1) {
      const p = s.planet;
      p.surveyed = true;
      world.surveyed += 1;
      const res = RESOURCE[p.resource];
      world.resources[res.key] += p.amount;
      log(world, `Surveyed ${p.name}: +${p.amount} ${res.name}.`);
      burst(world, p.x, p.y, res.color, 26, 90);
      events |= EVENT_SURVEY_DONE;
      world.survey = null;
      if (world.surveyed >= WIN_TOTAL) {
        world.complete = true;
        world.over = true;
        log(world, `SURVEY COMPLETE — all ${WIN_TOTAL} planets mapped. Total ${totalResources(world)} resources.`);
        events |= EVENT_COMPLETE;
      }
    }
  } else {
    // Steering and thrust.
    ship.angle += input.turn * SHIP.turn * dt;
    ship.thrusting = false;
    if (input.thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.thrusting = true;
      // Engine trail.
      const bx = ship.x - Math.cos(ship.angle) * 14;
      const by = ship.y - Math.sin(ship.angle) * 14;
      world.particles.push({
        x: bx, y: by,
        vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        life: 0.4, max: 0.4, size: 2 + Math.random() * 2, color: '#ffb300',
      });
    }
    if (input.brake) {
      ship.vx *= SHIP.brake;
      ship.vy *= SHIP.brake;
    }
    // Drag and speed cap.
    ship.vx *= (1 - SHIP.drag * dt);
    ship.vy *= (1 - SHIP.drag * dt);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The map's edges bounce the ship back in, gently.
    if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - 16) { ship.x = FIELD.width - 16; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 16) { ship.y = 16; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - 16) { ship.y = FIELD.height - 16; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // Start a survey when the player asks and a planet is in range.
    if (input.survey) {
      const target = surveyTarget(world);
      if (target) {
        world.survey = { planet: target, progress: 0 };
        events |= EVENT_SURVEY_START;
      }
    }
  }

  // Refuel at the station. Log "tanks full" only when the ship refuelled from
  // meaningfully low (below 90%), so hovering at the station while thrusting
  // does not spam the log with a top-up every frame.
  if (nearStation(world) && ship.fuel < SHIP.fuelMax) {
    const before = ship.fuel;
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + STATION.refuelRate * dt);
    if (before < SHIP.fuelMax * 0.9 && ship.fuel >= SHIP.fuelMax) {
      log(world, 'Tanks full at Aurelia Station.');
      events |= EVENT_REFUEL;
    }
  }

  // Low-fuel warning, once per dip below a quarter tank.
  if (ship.fuel < SHIP.fuelMax * 0.25 && !world.lowFuelWarned) {
    world.lowFuelWarned = true;
    log(world, 'Fuel low — return to Aurelia Station to refuel.');
    events |= EVENT_LOW_FUEL;
  } else if (ship.fuel > SHIP.fuelMax * 0.5) {
    world.lowFuelWarned = false;
  }

  // Particles age and die.
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  return events;
}

/** Reset the world to a fresh seeded state (same seed, same map). */
export function reset(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}
