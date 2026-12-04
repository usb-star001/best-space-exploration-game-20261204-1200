// Starfall Prospector — tuning, world layout and palette, all in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The whole star system is
// always on screen: nine planets orbit the sun Aurelia, and the ship flies
// between them. That is deliberate — every screenshot shows the full map,
// the ship, the planets, the HUD and the log at once.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The sun at the middle of the map. */
export const SUN = { x: 640, y: 360, radius: 34 };

/** Home station: orbits the sun slowly, refuels the ship when it flies close. */
export const STATION = { orbit: 62, angle: 0.6, speed: 0.05, radius: 12, refuelRange: 78, refuelRate: 22 };

export const SHIP = {
  radius: 11,
  /** Acceleration while thrusting, in logical units per second squared. */
  thrust: 340,
  /** How fast the ship turns, radians per second. */
  turn: 3.4,
  /** Velocity damping when the brake is held. */
  brake: 0.86,
  /** Gentle drag so the ship does not drift forever. */
  drag: 0.12,
  maxSpeed: 420,
  fuelMax: 100,
  /** Fuel burned per second of thrust. */
  fuelBurn: 1.6,
  /** How close the ship must be to survey a planet (planet radius + this). */
  surveyRange: 46,
  /** Seconds a survey takes once started. */
  surveyTime: 2.0,
};

/** Resource kinds. Each planet yields exactly one kind. */
export const RESOURCE = {
  HELIUM: { key: 'helium', name: 'Helium-3', short: 'He-3', color: '#4dd0e1', dark: '#00838f' },
  TITANIUM: { key: 'titanium', name: 'Titanium', short: 'Ti', color: '#ff8a65', dark: '#bf360c' },
  XENOCRYSTAL: { key: 'xenocrystal', name: 'Xenocrystal', short: 'Xe', color: '#ba68c8', dark: '#6a1b9a' },
  ICE: { key: 'ice', name: 'Water Ice', short: 'H2O', color: '#81d4fa', dark: '#0277bd' },
};

/**
 * The nine planets. `orbit` is the distance from the sun, `angle` the starting
 * position on that orbit, `spin` how fast it travels around the sun (radians
 * per second), `size` the drawn radius, `amount` the resource units a survey
 * collects. `look` picks the surface style the renderer draws.
 */
export const PLANETS = [
  { name: 'CINDER', orbit: 92, angle: 0.4, spin: 0.020, size: 13, resource: 'TITANIUM', amount: 38, look: 'scorched', c1: '#c0392b', c2: '#e67e22' },
  { name: 'VESK', orbit: 126, angle: 2.4, spin: 0.016, size: 16, resource: 'TITANIUM', amount: 45, look: 'rocky', c1: '#8b5a2b', c2: '#a0522d' },
  { name: 'THALEA', orbit: 162, angle: 4.6, spin: 0.013, size: 18, resource: 'ICE', amount: 52, look: 'ocean', c1: '#1e90ff', c2: '#00ced1' },
  { name: 'KORVUS', orbit: 196, angle: 1.2, spin: 0.011, size: 29, resource: 'HELIUM', amount: 88, look: 'banded', c1: '#e8a33d', c2: '#f5deb3', rings: true },
  { name: 'MERIDIAN', orbit: 226, angle: 3.5, spin: 0.009, size: 15, resource: 'TITANIUM', amount: 41, look: 'rocky', c1: '#7a8b6f', c2: '#556b2f' },
  { name: 'OSTARA', orbit: 256, angle: 5.3, spin: 0.008, size: 17, resource: 'ICE', amount: 60, look: 'ice', c1: '#b0e0e6', c2: '#ffffff' },
  { name: 'PYRRHUS', orbit: 282, angle: 0.9, spin: 0.007, size: 19, resource: 'XENOCRYSTAL', amount: 74, look: 'crystal', c1: '#8a2be2', c2: '#da70d6' },
  { name: 'SELENE', orbit: 306, angle: 2.9, spin: 0.006, size: 12, resource: 'ICE', amount: 33, look: 'rocky', c1: '#d3d3d3', c2: '#add8e6' },
  { name: 'HALCYON', orbit: 328, angle: 4.1, spin: 0.005, size: 26, resource: 'HELIUM', amount: 81, look: 'banded', c1: '#4682b4', c2: '#87ceeb', moon: true },
];

/** Drifting asteroids, decoration that also gives the map depth. */
export const ASTEROIDS = 14;

/** How many stars, per layer, in the background. */
export const STARS = { far: 170, mid: 110, near: 60 };

/** The survey is won when every planet is surveyed. */
export const WIN_TOTAL = PLANETS.length;

export const PALETTE = {
  backdrop: '#05070f',
  deep: '#0a0e1e',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelEdge: '#2a3a5f',
  title: '#ffd54f',
  text: '#e8edf7',
  muted: '#8b96b0',
  accent: '#4dd0e1',
  good: '#69f0ae',
  warn: '#ffab40',
  danger: '#ff5252',
  sun: '#ffb300',
  sunCore: '#fff3c4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

/** Where the best survey total is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-prospector.best';
