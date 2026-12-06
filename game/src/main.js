// Keeper of the Last Light — bootstrap and game loop.
// One clear job: start the game, run the frame loop, and keep Wren walking.

import { freshState } from './state.js';
import { SCENE_W, SCENE_H } from './scene.js';
import { drawGame, sceneTransform } from './render.js';
import { wireInput, arriveAndAct } from './input.js';
import { stateForShot, shotFromUrl } from './shots.js';
import { OPENING_LINE } from './dialogue.js';
import { ensureAudio, playSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

/** Size the backing canvas to the window (device pixels, capped for speed). */
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}

let state;
let view;
let lastFrame = performance.now();

/** Start (or restart) a fresh game. */
function startGame(staged) {
  if (staged) {
    state = staged;
  } else {
    state = freshState();
    state.seed = 1;
    state.dialogue = OPENING_LINE;
  }
  state.time = staged ? 6.5 : 0;
  state.pendingAction = null;
  view = wireInput(canvas, state, {
    onAction: (sound) => {
      if (sound && sound !== 'none') playSound(sound);
      if (state.won) playSound('horn');
      announce();
    },
    onDismiss: () => announce(),
    onRestart: () => startGame(null),
  });
  announce();
}

/** Keep the screen-reader status line in step with the game. */
function announce() {
  const bits = [];
  if (state.lampLit) bits.push('The lamp burns.');
  else if (state.lampFilled) bits.push('The lamp is filled with oil.');
  else if (state.housingOpen) bits.push('The lamp housing stands open.');
  bits.push(`Clues ${state.clues.length} of 3.`);
  bits.push(`Inventory: ${state.inventory.join(', ')}.`);
  if (state.dialogue) bits.push(`${state.dialogue.speaker} says: ${state.dialogue.text}`);
  statusEl.textContent = bits.join(' ');
}

/** One frame: advance time, walk Wren, draw. */
function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  state.time += dt;
  // Wren walks toward her target, briskly — never leave the player waiting.
  if (state.walking) {
    const speed = 520;
    const dx = state.wrenTargetX - state.wrenX;
    const step = Math.sign(dx) * speed * dt;
    if (Math.abs(dx) <= Math.abs(step) + 1) {
      state.wrenX = state.wrenTargetX;
      state.walking = false;
      arriveAndAct(state, {
        onAction: (sound) => {
          if (sound && sound !== 'none') playSound(sound);
          if (state.won) playSound('horn');
          announce();
        },
      });
    } else {
      state.wrenX += step;
    }
  }
  // A narration line fades on its own.
  if (state.narration && state.time >= state.narrationUntil) state.narration = null;
  const { scale, ox, oy } = sceneTransform(canvas);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0e1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  drawGame(ctx, state, view);
  requestAnimationFrame(frame);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
window.addEventListener('pointerdown', () => ensureAudio(state), { once: true });
window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    state.muted = !state.muted;
  }
  if (e.key === 'Escape' && state.dialogue) state.dialogue = null;
  // Space / Enter advance dialogue, like a click — and refresh the status line
  // so the screen-reader text no longer quotes a dismissed line.
  if ((e.key === ' ' || e.key === 'Enter') && state.dialogue) {
    e.preventDefault();
    state.dialogue = null;
    announce();
  }
});

const { shot, seed } = shotFromUrl();
startGame(shot ? stateForShot(shot, seed) : null);
requestAnimationFrame(frame);
