// Starfall Prospector — everything drawn on the canvas: the nebula sky, the
// twinkling starfield, the sun, the nine planets with their own surface
// styles, the home station, the ship with its engine flame, asteroids,
// particles and the survey beam. The HUD (resources, targets, log) is DOM,
// drawn by main.js — this file only paints the space itself.

import { FIELD, PALETTE, STATION, SUN } from './config.js';
import { makeRandom, range } from './random.js';

/** Build the nebula backdrop once, on an offscreen canvas, so each frame is cheap. */
function buildNebula(seed) {
  const rng = makeRandom(seed * 7 + 11);
  const c = document.createElement('canvas');
  c.width = FIELD.width;
  c.height = FIELD.height;
  const g = c.getContext('2d');
  g.fillStyle = PALETTE.backdrop;
  g.fillRect(0, 0, FIELD.width, FIELD.height);
  // A few large soft colour clouds.
  const clouds = [
    { x: 210, y: 150, r: 260, c: 'rgba(76, 29, 149, 0.55)' },
    { x: 1050, y: 560, r: 300, c: 'rgba(13, 71, 161, 0.5)' },
    { x: 900, y: 130, r: 220, c: 'rgba(0, 96, 100, 0.45)' },
    { x: 320, y: 580, r: 240, c: 'rgba(136, 14, 79, 0.4)' },
    { x: 640, y: 360, r: 320, c: 'rgba(27, 94, 32, 0.28)' },
  ];
  for (const cl of clouds) {
    const grad = g.createRadialGradient(cl.x, cl.y, 0, cl.x, cl.y, cl.r);
    grad.addColorStop(0, cl.c);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(cl.x - cl.r, cl.y - cl.r, cl.r * 2, cl.r * 2);
  }
  // A distant spiral galaxy, upper right.
  const gx = 1080, gy = 130;
  g.save();
  g.translate(gx, gy);
  g.rotate(-0.5);
  for (let i = 0; i < 5; i += 1) {
    g.strokeStyle = `rgba(187, 222, 251, ${0.28 - i * 0.045})`;
    g.lineWidth = 7 - i;
    g.beginPath();
    g.ellipse(0, 0, 52 - i * 7, 20 - i * 3, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  // Specks of dust inside the clouds, seeded.
  for (let i = 0; i < 260; i += 1) {
    g.fillStyle = `rgba(255,255,255,${range(rng, 0.03, 0.12)})`;
    g.beginPath();
    g.arc(range(rng, 0, FIELD.width), range(rng, 0, FIELD.height), range(rng, 0.5, 1.6), 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

let nebulaCanvas = null;
let nebulaSeed = -1;

function nebula(seed) {
  if (nebulaCanvas === null || nebulaSeed !== seed) {
    nebulaCanvas = buildNebula(seed);
    nebulaSeed = seed;
  }
  return nebulaCanvas;
}

/** Surface detail per planet, seeded once per planet so it never shimmers. */
const detailCache = new Map();
function planetDetail(seed, planet, index) {
  const key = `${seed}:${index}`;
  if (detailCache.has(key)) return detailCache.get(key);
  const rng = makeRandom(seed * 131 + index * 17 + 5);
  const d = { craters: [], bands: [], shards: [], clouds: [] };
  for (let i = 0; i < 9; i += 1) {
    d.craters.push({ x: range(rng, -0.6, 0.6), y: range(rng, -0.6, 0.6), r: range(rng, 0.08, 0.22) });
  }
  for (let i = 0; i < 5; i += 1) {
    d.bands.push({ y: range(rng, -0.8, 0.8), h: range(rng, 0.12, 0.3), c: rng() < 0.5 ? 'c1' : 'c2' });
  }
  for (let i = 0; i < 7; i += 1) {
    d.shards.push({ x: range(rng, -0.7, 0.7), y: range(rng, -0.7, 0.7), s: range(rng, 0.15, 0.35), a: range(rng, 0, Math.PI * 2) });
  }
  for (let i = 0; i < 4; i += 1) {
    d.clouds.push({ x: range(rng, -0.6, 0.6), y: range(rng, -0.6, 0.6), r: range(rng, 0.25, 0.5) });
  }
  detailCache.set(key, d);
  return d;
}

function drawPlanet(g, world, planet, index, time) {
  const d = planetDetail(world.seed, planet, index);
  const r = planet.size;
  // Atmosphere glow.
  const glow = g.createRadialGradient(planet.x, planet.y, r * 0.6, planet.x, planet.y, r * 1.9);
  glow.addColorStop(0, planet.c1 + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(planet.x, planet.y, r * 1.9, 0, Math.PI * 2);
  g.fill();
  // Rings, behind and in front of the disc.
  if (planet.rings) {
    g.save();
    g.translate(planet.x, planet.y);
    g.rotate(-0.35);
    g.strokeStyle = 'rgba(245, 222, 179, 0.55)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(0, 0, r * 1.9, r * 0.55, 0, Math.PI, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(245, 222, 179, 0.35)';
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(0, 0, r * 2.2, r * 0.62, 0, 0, Math.PI);
    g.stroke();
    g.restore();
  }
  // The disc itself, clipped so surface detail stays inside.
  g.save();
  g.beginPath();
  g.arc(planet.x, planet.y, r, 0, Math.PI * 2);
  g.clip();
  const grad = g.createLinearGradient(planet.x - r, planet.y - r, planet.x + r, planet.y + r);
  grad.addColorStop(0, planet.c2);
  grad.addColorStop(0.55, planet.c1);
  grad.addColorStop(1, planet.c2);
  g.fillStyle = grad;
  g.fillRect(planet.x - r, planet.y - r, r * 2, r * 2);
  // Surface style.
  if (planet.look === 'banded') {
    for (const b of d.bands) {
      g.fillStyle = b.c === 'c1' ? planet.c1 : planet.c2;
      g.globalAlpha = 0.75;
      g.fillRect(planet.x - r, planet.y + b.y * r, r * 2, b.h * r);
    }
    g.globalAlpha = 1;
  } else if (planet.look === 'ocean') {
    for (const cl of d.clouds) {
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath();
      g.ellipse(planet.x + cl.x * r, planet.y + cl.y * r, cl.r * r, cl.r * r * 0.45, 0.4, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(2, 48, 71, 0.55)';
    g.beginPath();
    g.ellipse(planet.x - r * 0.25, planet.y + r * 0.45, r * 0.7, r * 0.35, 0.2, 0, Math.PI * 2);
    g.fill();
  } else if (planet.look === 'ice') {
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath();
    g.ellipse(planet.x, planet.y - r * 0.72, r * 0.85, r * 0.32, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(planet.x, planet.y + r * 0.75, r * 0.7, r * 0.26, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 1;
    for (const cr of d.craters.slice(0, 4)) {
      g.beginPath();
      g.moveTo(planet.x + cr.x * r - 4, planet.y + cr.y * r);
      g.lineTo(planet.x + cr.x * r + 4, planet.y + cr.y * r + 3);
      g.stroke();
    }
  } else if (planet.look === 'crystal') {
    for (const sh of d.shards) {
      g.save();
      g.translate(planet.x + sh.x * r, planet.y + sh.y * r);
      g.rotate(sh.a);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.beginPath();
      g.moveTo(0, -sh.s * r);
      g.lineTo(sh.s * r * 0.5, sh.s * r * 0.4);
      g.lineTo(-sh.s * r * 0.5, sh.s * r * 0.4);
      g.closePath();
      g.fill();
      g.restore();
    }
    // Soft pulsing glow for the exotic world.
    const pulse = 0.5 + 0.3 * Math.sin(time * 2 + index);
    g.fillStyle = `rgba(218, 112, 214, ${0.12 * pulse})`;
    g.fillRect(planet.x - r, planet.y - r, r * 2, r * 2);
  } else {
    // scorched and rocky: craters.
    for (const cr of d.craters) {
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.beginPath();
      g.arc(planet.x + cr.x * r, planet.y + cr.y * r, cr.r * r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.beginPath();
      g.arc(planet.x + cr.x * r - 1, planet.y + cr.y * r - 1, cr.r * r * 0.6, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Terminator: the night side, away from the sun.
  const toSun = Math.atan2(SUN.y - planet.y, SUN.x - planet.x);
  const sh = g.createLinearGradient(
    planet.x + Math.cos(toSun) * r, planet.y + Math.sin(toSun) * r,
    planet.x - Math.cos(toSun) * r, planet.y - Math.sin(toSun) * r,
  );
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.38)');
  g.fillStyle = sh;
  g.fillRect(planet.x - r, planet.y - r, r * 2, r * 2);
  g.restore();
  // Rings in front.
  if (planet.rings) {
    g.save();
    g.translate(planet.x, planet.y);
    g.rotate(-0.35);
    g.strokeStyle = 'rgba(245, 222, 179, 0.6)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(0, 0, r * 1.9, r * 0.55, 0, 0, Math.PI);
    g.stroke();
    g.restore();
  }
  // A moon for the big blue giant.
  if (planet.moon) {
    const ma = time * 0.5 + index;
    const mx = planet.x + Math.cos(ma) * (r + 16);
    const my = planet.y + Math.sin(ma) * (r + 16);
    g.fillStyle = '#cfd8dc';
    g.beginPath();
    g.arc(mx, my, 4.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.arc(mx - 1, my - 1, 2, 0, Math.PI * 2);
    g.fill();
  }
  // Orbit ring (faint) is drawn once per planet below; the label sits above.
  g.font = '600 11px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(232, 237, 247, 0.95)';
  g.fillText(planet.name, planet.x, planet.y - r - 14);
  g.font = '10px system-ui, sans-serif';
  g.fillStyle = planet.surveyed ? '#69f0ae' : '#ffd54f';
  const resLabel = planet.surveyed ? `✓ ${planet.amount}` : `◆ ${planet.amount}`;
  g.fillText(resLabel, planet.x, planet.y - r - 3);
  // Pending marker: a soft pulsing ring for unsurveyed planets.
  if (!planet.surveyed) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + index * 1.3);
    g.strokeStyle = `rgba(255, 213, 79, ${0.35 + 0.35 * pulse})`;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(planet.x, planet.y, r + 7 + pulse * 2, 0, Math.PI * 2);
    g.stroke();
  }
}

function drawShip(g, world, time) {
  const s = world.ship;
  g.save();
  g.translate(s.x, s.y);
  // Engine flame, flickering, bigger while thrusting.
  const flame = s.thrusting ? 1 : 0.25;
  const flick = 0.85 + 0.3 * Math.sin(time * 31) * Math.random();
  const fl = 16 * flame * flick;
  if (fl > 1) {
    const fg = g.createLinearGradient(0, 0, -Math.cos(s.angle) * fl, -Math.sin(s.angle) * fl);
    fg.addColorStop(0, 'rgba(255, 241, 118, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 167, 38, 0.85)');
    fg.addColorStop(1, 'rgba(255, 82, 82, 0)');
    g.rotate(s.angle);
    g.fillStyle = fg;
    g.beginPath();
    g.moveTo(-10, -4);
    g.lineTo(-10 - fl, 0);
    g.lineTo(-10, 4);
    g.closePath();
    g.fill();
    g.rotate(-s.angle);
  }
  g.rotate(s.angle);
  // Hull: a sleek dart with swept wings.
  g.fillStyle = '#eceff1';
  g.strokeStyle = '#37474f';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(15, 0);
  g.lineTo(-8, -9);
  g.lineTo(-4, -3);
  g.lineTo(-11, -4);
  g.lineTo(-11, 4);
  g.lineTo(-4, 3);
  g.lineTo(-8, 9);
  g.closePath();
  g.fill();
  g.stroke();
  // Cockpit.
  g.fillStyle = '#4dd0e1';
  g.beginPath();
  g.ellipse(5, 0, 4.5, 3, 0, 0, Math.PI * 2);
  g.fill();
  // Wing stripes.
  g.fillStyle = '#ff7043';
  g.fillRect(-8, -7.5, 5, 2);
  g.fillRect(-8, 5.5, 5, 2);
  g.restore();
  // A soft glow under the ship so it reads against the dark.
  const gg = g.createRadialGradient(s.x, s.y, 2, s.x, s.y, 26);
  gg.addColorStop(0, 'rgba(77, 208, 225, 0.14)');
  gg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gg;
  g.beginPath();
  g.arc(s.x, s.y, 26, 0, Math.PI * 2);
  g.fill();
}

function drawStation(g, world, time) {
  const st = world.station;
  g.save();
  g.translate(st.x, st.y);
  g.fillStyle = '#90a4ae';
  g.strokeStyle = '#eceff1';
  g.lineWidth = 1;
  // Central hub and docking arms.
  g.fillRect(-9, -5, 18, 10);
  g.strokeRect(-9, -5, 18, 10);
  g.fillRect(-14, -2, 5, 4);
  g.fillRect(9, -2, 5, 4);
  g.fillRect(-2, -12, 4, 7);
  g.fillRect(-2, 5, 4, 7);
  // Blinking beacon.
  const blink = (Math.sin(time * 4) > 0) ? '#ff5252' : '#7f0000';
  g.fillStyle = blink;
  g.beginPath();
  g.arc(0, -14, 2.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.font = '600 10px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(232, 237, 247, 0.85)';
  g.fillText('AURELIA STATION', st.x, st.y - 20);
}

/** Draw the whole space scene for this frame. */
export function render(g, world, time) {
  const W = FIELD.width, H = FIELD.height;
  g.clearRect(0, 0, W, H);
  g.drawImage(nebula(world.seed), 0, 0);
  // Stars, three layers, twinkling.
  for (const [layer, alpha] of [['far', 0.7], ['mid', 0.9], ['near', 1]]) {
    for (const st of world.stars[layer]) {
      const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + st.phase);
      g.globalAlpha = alpha * tw;
      g.fillStyle = st.warm ? '#ffe0b2' : '#ffffff';
      g.beginPath();
      g.arc(st.x, st.y, st.size, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  // Orbit guides, faint.
  g.strokeStyle = 'rgba(139, 150, 176, 0.16)';
  g.lineWidth = 1;
  for (const p of world.planets) {
    g.beginPath();
    g.arc(SUN.x, SUN.y, p.orbit, 0, Math.PI * 2);
    g.stroke();
  }
  // The sun: layered glow, bright core, slow rays.
  const sunGlow = g.createRadialGradient(SUN.x, SUN.y, 6, SUN.x, SUN.y, 120);
  sunGlow.addColorStop(0, 'rgba(255, 243, 196, 0.9)');
  sunGlow.addColorStop(0.25, 'rgba(255, 179, 0, 0.55)');
  sunGlow.addColorStop(1, 'rgba(255, 179, 0, 0)');
  g.fillStyle = sunGlow;
  g.beginPath();
  g.arc(SUN.x, SUN.y, 120, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.sunCore;
  g.beginPath();
  g.arc(SUN.x, SUN.y, SUN.radius, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PALETTE.sun;
  g.beginPath();
  g.arc(SUN.x, SUN.y, SUN.radius - 6, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fffde7';
  g.beginPath();
  g.arc(SUN.x - 8, SUN.y - 8, 8, 0, Math.PI * 2);
  g.fill();
  g.font = '700 12px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255, 243, 196, 0.95)';
  g.fillText('AURELIA', SUN.x, SUN.y + SUN.radius + 16);

  // Asteroids.
  for (const a of world.asteroids) {
    g.save();
    g.translate(a.x, a.y);
    g.rotate(a.rot);
    g.fillStyle = `rgba(120, 124, 140, ${a.shade})`;
    g.beginPath();
    g.moveTo(-a.size, -a.size * 0.6);
    g.lineTo(-a.size * 0.3, -a.size);
    g.lineTo(a.size, -a.size * 0.4);
    g.lineTo(a.size * 0.7, a.size * 0.7);
    g.lineTo(-a.size * 0.6, a.size * 0.8);
    g.closePath();
    g.fill();
    g.restore();
  }

  drawStation(g, world, time);
  world.planets.forEach((p, i) => drawPlanet(g, world, p, i, time));

  // Survey beam: ship to planet, with a progress ring on the planet.
  if (world.survey) {
    const s = world.survey;
    const p = s.planet;
    g.save();
    g.strokeStyle = 'rgba(77, 208, 225, 0.8)';
    g.lineWidth = 2.5;
    g.setLineDash([8, 6]);
    g.lineDashOffset = -time * 40;
    g.beginPath();
    g.moveTo(world.ship.x, world.ship.y);
    g.lineTo(p.x, p.y);
    g.stroke();
    g.setLineDash([]);
    // Progress ring.
    g.strokeStyle = '#4dd0e1';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(p.x, p.y, p.size + 12, -Math.PI / 2, -Math.PI / 2 + s.progress * Math.PI * 2);
    g.stroke();
    g.font = '700 12px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#4dd0e1';
    g.fillText(`SURVEYING… ${Math.round(s.progress * 100)}%`, p.x, p.y + p.size + 28);
    g.restore();
  }

  // Particles (engine trail, survey sparkles, bursts).
  for (const pt of world.particles) {
    g.globalAlpha = Math.max(0, pt.life / pt.max);
    g.fillStyle = pt.color;
    g.beginPath();
    g.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  drawShip(g, world, time);
}
