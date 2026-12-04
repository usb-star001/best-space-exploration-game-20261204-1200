// Starfall Prospector — the entry point: the game loop, the screens (title,
// play, complete), the HUD panels, and the ?shot= screenshot scenes. The
// world (world.js) holds the rules, the renderer (render.js) paints space,
// and this file wires them to the page and to the player.

import { BEST_KEY, FIELD, PALETTE, RESOURCE, SHIP, STATION, STEP } from './config.js';
import { createWorld, EVENT_COMPLETE, EVENT_LOW_FUEL, EVENT_REFUEL, EVENT_SURVEY_DONE, EVENT_SURVEY_START, nearStation, reset, step, surveyTarget, totalResources } from './world.js';
import { render } from './render.js';
import { createInput, readStepInput } from './input.js';
import { createAudio } from './audio.js';
import { SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_TITLE, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

/** Logical size; CSS scales the canvas to the window. */
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const world = createWorld(seed);
const audio = createAudio();
let screen = SCREEN_TITLE;
let best = 0;
try { best = Number.parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch { best = 0; }

/** Planet the player clicked, to fly to (or null). Cleared by manual steering. */
let navTarget = null;

const input = createInput(
  canvas,
  () => { /* survey button: queued in input */ },
  (muted) => { audio.setMuted(muted); updateMute(); },
  (x, y) => {
    // Click a planet to fly to it; clicking empty space clears the target.
    let closest = null;
    let closestD = 48;
    for (const p of world.planets) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < closestD) { closestD = d; closest = p; }
    }
    navTarget = closest;
    if (closest) audio.click();
  },
);

// ---- HUD ----

const $ = (id) => document.getElementById(id);
const resEls = {
  helium: $('res-helium'),
  titanium: $('res-titanium'),
  xenocrystal: $('res-xeno'),
  ice: $('res-ice'),
};

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateHUD() {
  for (const [key, el] of Object.entries(resEls)) {
    if (el) el.textContent = String(world.resources[key]);
  }
  const total = totalResources(world);
  const totalEl = $('res-total');
  if (totalEl) totalEl.textContent = String(total);
  const fuelFill = $('fuel-fill');
  if (fuelFill) fuelFill.style.width = `${world.ship.fuel.toFixed(0)}%`;
  const fuelNum = $('fuel-num');
  if (fuelNum) fuelNum.textContent = `${Math.round(world.ship.fuel)}`;
  const countEl = $('survey-count');
  if (countEl) countEl.textContent = `${world.surveyed}/9`;
  const objEl = $('objective');
  if (objEl) {
    objEl.textContent = world.complete
      ? `Survey complete — ${total} resources collected.`
      : world.surveyed === 0
        ? 'Survey all 9 planets. Fly to a planet and press E.'
        : `${9 - world.surveyed} planet${9 - world.surveyed === 1 ? '' : 's'} left to survey.`;
  }
  // Target list: every planet, nearest first, with status and distance.
  const list = $('target-list');
  if (list) {
    const rows = [...world.planets]
      .map((p) => ({ p, d: Math.hypot(p.x - world.ship.x, p.y - world.ship.y) }))
      .sort((a, b) => a.d - b.d);
    list.innerHTML = rows.map(({ p, d }) => {
      const res = RESOURCE[p.resource];
      const mark = p.surveyed ? '<span class="done">✓</span>' : '<span class="todo">○</span>';
      return `<div class="trow${p.surveyed ? ' done-row' : ''}"><span class="dot" style="background:${res.color}"></span><span class="tname">${p.name}</span><span class="tres">${res.short} ${p.amount}</span><span class="tdist">${Math.round(d)}</span>${mark}</div>`;
    }).join('');
  }
  // Log: latest first, capped at the last 7.
  const logEl = $('log-list');
  if (logEl) {
    const entries = world.log.slice(-7).reverse();
    logEl.innerHTML = entries.map((e) => `<div class="lrow"><span class="ltime">${fmtTime(e.t)}</span><span>${escapeHtml(e.text)}</span></div>`).join('');
  }
  // Survey button: enabled only when a planet is in range and no survey runs.
  const btn = $('survey-btn');
  const target = surveyTarget(world);
  if (btn) {
    const can = !!target && !world.survey && !world.complete;
    btn.disabled = !can;
    btn.textContent = world.survey
      ? `SURVEYING… ${Math.round(world.survey.progress * 100)}%`
      : target
        ? `SURVEY ${target.name}  [E]`
        : 'SURVEY  [E]';
  }
  const hint = $('survey-hint');
  if (hint) {
    hint.textContent = nearStation(world) && world.ship.fuel < SHIP.fuelMax
      ? 'Refuelling at Aurelia Station…'
      : target
        ? `${target.name} in range — survey it!`
        : '';
  }
  const stationEl = $('station-note');
  if (stationEl) stationEl.style.opacity = nearStation(world) ? '1' : '0.45';
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function updateMute() {
  const b = $('mute-btn');
  if (b) b.textContent = input.muted ? '🔇 MUTED' : '🔊 SOUND';
}

function showScreen(next) {
  screen = next;
  const title = $('overlay-title');
  const complete = $('overlay-complete');
  if (title) title.style.display = next === SCREEN_TITLE ? 'flex' : 'none';
  if (complete) complete.style.display = next === SCREEN_COMPLETE ? 'flex' : 'none';
  if (next === SCREEN_COMPLETE) {
    const total = totalResources(world);
    const totalEl = $('final-total');
    if (totalEl) totalEl.textContent = String(total);
    const bestEl = $('final-best');
    if (bestEl) bestEl.textContent = String(Math.max(best, total));
    const byRes = $('final-byres');
    if (byRes) {
      byRes.innerHTML = Object.values(RESOURCE).map((r) => `<span><span class="dot" style="background:${r.color}"></span>${r.name}: <b>${world.resources[r.key]}</b></span>`).join('');
    }
  }
}

function saveBest() {
  const total = totalResources(world);
  if (total > best) {
    best = total;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

// Title and complete overlays: buttons.
const startBtn = $('start-btn');
if (startBtn) {
  startBtn.addEventListener('click', () => {
    audio.click();
    showScreen(SCREEN_PLAY);
  });
}
const againBtn = $('again-btn');
if (againBtn) {
  againBtn.addEventListener('click', () => {
    audio.click();
    reset(world);
    navTarget = null;
    showScreen(SCREEN_PLAY);
    updateHUD();
  });
}
const muteBtn = $('mute-btn');
if (muteBtn) muteBtn.addEventListener('click', () => {
  input.muted = !input.muted;
  audio.setMuted(input.muted);
  updateMute();
});
updateMute();
const bestLine = $('best-line');
if (bestLine) bestLine.textContent = best > 0 ? `Best survey: ${best} resources` : 'First survey — good luck, prospector.';

// ---- Autopilot for click-to-fly (steers toward navTarget) ----

function flyToInput() {
  if (!navTarget) return null;
  const ship = world.ship;
  const dx = navTarget.x - ship.x;
  const dy = navTarget.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) { navTarget = null; return null; }
  const desired = Math.atan2(dy, dx);
  let diff = desired - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff <= -Math.PI) diff += Math.PI * 2;
  const turn = Math.abs(diff) < 0.06 ? 0 : diff > 0 ? 1 : -1;
  const speed = Math.hypot(ship.vx, ship.vy);
  return {
    thrust: Math.abs(diff) < 0.55 && !(dist < 70 && speed > 90),
    turn,
    brake: dist < 70 && speed > 90,
    survey: false,
  };
}

// ---- Main loop ----

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let events = 0;
  while (acc >= STEP) {
    acc -= STEP;
    if (screen === SCREEN_PLAY) {
      // Manual steering overrides the click-to-fly target.
      const manual = input.keys.has('left') || input.keys.has('right') || input.keys.has('up') || input.keys.has('down') || input.keys.has('brake');
      if (manual) navTarget = null;
      let stepInput = readStepInput(input, world);
      const auto = !manual ? flyToInput() : null;
      if (auto) stepInput = { ...stepInput, thrust: stepInput.thrust || auto.thrust, turn: auto.turn, brake: stepInput.brake || auto.brake };
      events |= step(world, stepInput, STEP);
      if (world.complete) {
        saveBest();
        audio.complete();
        showScreen(SCREEN_COMPLETE);
      }
    }
  }
  if (events & EVENT_SURVEY_START) audio.surveyStart();
  if (events & EVENT_SURVEY_DONE) audio.surveyDone();
  if (events & EVENT_REFUEL) audio.refuel();
  if (events & EVENT_LOW_FUEL) audio.lowFuel();
  // Thrust hum follows the ship.
  if (world.ship.thrusting && screen === SCREEN_PLAY) audio.startThrust();
  else audio.stopThrust();
  render(ctx, world, world.time);
  updateHUD();
  requestAnimationFrame(frame);
}

// ---- Screenshot mode ----
// ?shot=start|play|survey|complete stages a deterministic scene and renders
// exactly one frame, so the screenshot is a real render of the real rules.
if (shotName) {
  const staged = stageShot(shotName, world);
  if (staged.screen === SCREEN_COMPLETE) {
    saveBest();
    showScreen(SCREEN_COMPLETE);
  } else if (staged.screen === SCREEN_TITLE) {
    showScreen(SCREEN_TITLE);
  } else {
    showScreen(SCREEN_PLAY);
  }
  render(ctx, world, world.time);
  updateHUD();
  // Expose the staged state for the screenshot tool to read.
  document.title = `Starfall Prospector — ${shotName}`;
  window.__shotReady = true;
} else {
  showScreen(SCREEN_TITLE);
  render(ctx, world, 0);
  updateHUD();
  requestAnimationFrame(frame);
}
