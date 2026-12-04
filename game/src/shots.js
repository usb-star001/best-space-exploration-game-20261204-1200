// The screenshot scenes behind ?shot=start|play|survey|complete. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a real game looks like and the
// same seed always gives the same frame. The autopilot flies to the nearest
// unsurveyed planet, surveys it, and returns to the station when fuel runs low.

import { STEP } from './config.js';
import { nearestPlanet, step, surveyTarget } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';

const SAMPLE = STEP;

/** Smallest signed angle from `from` to `to`, in (-PI, PI]. */
function angleDiff(to, from) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * The autopilot's step input for this frame. It flies to `target` (a planet or
 * the station), thrusts when lined up, brakes when close, and surveys when a
 * planet is in range. While a survey runs it holds still.
 */
function autopilot(world) {
  if (world.survey) return { thrust: false, turn: 0, brake: false, survey: false };
  const ship = world.ship;
  // Low fuel: head for the station; otherwise the nearest unsurveyed planet.
  let tx, ty;
  if (ship.fuel < 30) {
    tx = world.station.x;
    ty = world.station.y;
  } else {
    const target = nearestPlanet(world);
    if (!target) return { thrust: false, turn: 0, brake: false, survey: false };
    // Prefer an unsurveyed planet; nearestPlanet already returns the closest,
    // so re-check for the closest unsurveyed one.
    let best = null;
    let bestD = Infinity;
    for (const p of world.planets) {
      if (p.surveyed) continue;
      const d = Math.hypot(p.x - ship.x, p.y - ship.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (!best) return { thrust: false, turn: 0, brake: false, survey: false };
    tx = best.x;
    ty = best.y;
  }
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const desired = Math.atan2(dy, dx);
  const diff = angleDiff(desired, ship.angle);
  const turn = Math.abs(diff) < 0.06 ? 0 : diff > 0 ? 1 : -1;
  const speed = Math.hypot(ship.vx, ship.vy);
  const thrust = Math.abs(diff) < 0.55 && dist > 46 && !(dist < 70 && speed > 90);
  const brake = dist < 70 && speed > 90;
  // Survey when a planet is in range.
  const survey = !!surveyTarget(world);
  return { thrust, turn, brake, survey };
}

/** Run the world forward `steps` steps under the autopilot. */
function runFor(world, steps) {
  for (let i = 0; i < steps; i += 1) {
    step(world, autopilot(world), SAMPLE);
    if (world.complete) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title screen over the fresh map. play: mid-game, three planets
 * surveyed. survey: a survey halfway done, beam visible. complete: every
 * planet surveyed, the completion screen.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    // Until three planets are surveyed (or 90 simulated seconds pass).
    for (let i = 0; i < 90 / SAMPLE; i += 1) {
      step(world, autopilot(world), SAMPLE);
      if (world.surveyed >= 3 || world.complete) break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'survey') {
    // Until a survey is running, then halfway through it.
    for (let i = 0; i < 120 / SAMPLE; i += 1) {
      step(world, autopilot(world), SAMPLE);
      if (world.survey) break;
      if (world.complete) break;
    }
    if (world.survey) {
      for (let i = 0; i < 60; i += 1) {
        step(world, { thrust: false, turn: 0, brake: false, survey: false }, SAMPLE);
        if (!world.survey) break;
      }
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'complete') {
    // Until every planet is surveyed (or 8 simulated minutes pass).
    runFor(world, 480 / SAMPLE);
    return { screen: world.complete ? SCREEN_COMPLETE : SCREEN_PLAY };
  }
  // start (and anything else): the title screen over a fresh map, settled a moment.
  for (let i = 0; i < 90; i += 1) {
    step(world, { thrust: false, turn: 0, brake: false, survey: false }, SAMPLE);
  }
  return { screen: SCREEN_TITLE };
}
