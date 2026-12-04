// Starfall Prospector — keyboard and mouse. WASD / arrows steer and thrust,
// Space brakes, E surveys, M mutes. Clicking a planet sets the autopilot to
// fly to it; clicking the survey button (or the planet itself, when in range)
// starts a survey. All state lives here so main.js just reads it each frame.

export function createInput(canvas, onSurvey, onToggleMute, onTarget) {
  const keys = new Set();
  const input = {
    keys,
    mouse: { x: 0, y: 0, down: false },
    /** Planet the player clicked, to fly to (or null). */
    target: null,
    /** Edge-triggered: true for exactly one frame when survey is requested. */
    surveyQueued: false,
    muted: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'brake',
  };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyE') {
      input.surveyQueued = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyM') {
      input.muted = !input.muted;
      onToggleMute(input.muted);
      return;
    }
    const action = KEYMAP[e.code];
    if (action) {
      keys.add(action);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  });
  window.addEventListener('blur', () => keys.clear());

  // Mouse: track position over the canvas; a click sets an autopilot target
  // (the planet nearest the click, if close) or clears it.
  function toLogical(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouse.down = true;
    const p = toLogical(e);
    onTarget(p.x, p.y);
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });

  // The HUD survey button (DOM) queues a survey the same way E does.
  const surveyBtn = document.getElementById('survey-btn');
  if (surveyBtn) {
    surveyBtn.addEventListener('click', () => { input.surveyQueued = true; onSurvey(); });
  }
  return input;
}

/** Turn the held keys (and an optional autopilot target) into a step input. */
export function readStepInput(input, world) {
  const turn = (input.keys.has('left') ? -1 : 0) + (input.keys.has('right') ? 1 : 0);
  const thrust = input.keys.has('up');
  const brake = input.keys.has('brake') || input.keys.has('down');
  const survey = input.surveyQueued;
  input.surveyQueued = false;
  return { thrust, turn, brake, survey };
}
