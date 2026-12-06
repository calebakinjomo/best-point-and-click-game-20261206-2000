// Keeper of the Last Light — input: mouse, hover labels, cursor, walking.
// One clear job: turn pointer events into game actions, and answer at once.

import { hotspotAt, walkTargetFor, INVENTORY_Y } from './scene.js';
import { clickHotspot, useItemOn } from './puzzles.js';
import { muteButtonRect, sceneTransform, winButtonRect } from './render.js';
import { ensureAudio, playSound, setMuted } from './audio.js';

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Convert a client point to scene coordinates. */
export function toScene(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const { scale, ox, oy } = sceneTransform(canvas);
  return {
    x: (clientX - rect.left - ox) / scale,
    y: (clientY - rect.top - oy) / scale,
  };
}

/** Which inventory slot (if any) sits under a scene point. */
function slotAt(state, x, y) {
  if (y < INVENTORY_Y + 12 || y > INVENTORY_Y + 68) return null;
  for (let i = 0; i < state.inventory.length; i++) {
    const sx = 90 + i * 150;
    if (x >= sx && x <= sx + 140) return i;
  }
  return null;
}

/**
 * Wire up the canvas. `hooks` lets main.js react: onAction(soundName).
 * Returns a view object the renderer reads: { hoverHotspot, hoverSlot, mouse }.
 */
export function wireInput(canvas, state, hooks) {
  const view = { hoverHotspot: null, hoverSlot: null, mouse: null };

  function updateHover(scene) {
    view.mouse = scene;
    if (state.won) { view.hoverHotspot = null; view.hoverSlot = null; return; }
    view.hoverSlot = slotAt(state, scene.x, scene.y);
    view.hoverHotspot = view.hoverSlot === null ? hotspotAt(scene.x, scene.y) : null;
    canvas.style.cursor = view.hoverHotspot || view.hoverSlot !== null ? 'pointer' : 'default';
  }

  canvas.addEventListener('pointermove', (e) => {
    updateHover(toScene(canvas, e.clientX, e.clientY));
  });
  canvas.addEventListener('pointerleave', () => {
    view.mouse = null;
    view.hoverHotspot = null;
    view.hoverSlot = null;
    canvas.style.cursor = 'default';
  });

  canvas.addEventListener('pointerdown', (e) => {
    ensureAudio(state);
    const scene = toScene(canvas, e.clientX, e.clientY);
    // Mute toggle.
    if (inRect(scene.x, scene.y, muteButtonRect())) {
      setMuted(state, !state.muted);
      playSound('click');
      return;
    }
    // Win panel: play again.
    if (state.won) {
      if (inRect(scene.x, scene.y, winButtonRect())) {
        hooks.onRestart();
        playSound('click');
      }
      return;
    }
    // A dialogue line is showing: any click dismisses it.
    if (state.dialogue) {
      state.dialogue = null;
      playSound('click');
      hooks.onDismiss?.();
      return;
    }
    // Inventory: pick up or put down an item.
    const slot = slotAt(state, scene.x, scene.y);
    if (slot !== null) {
      const id = state.inventory[slot];
      state.selectedItem = state.selectedItem === id ? null : id;
      playSound('click');
      return;
    }
    // A hotspot: walk there, then act.
    const hotspot = hotspotAt(scene.x, scene.y);
    if (hotspot) {
      const target = walkTargetFor(hotspot);
      state.wrenTargetX = target;
      state.wrenFacing = target >= state.wrenX ? 1 : -1;
      state.walking = true;
      state.pendingAction = { hotspotId: hotspot.id, itemId: state.selectedItem };
      playSound('click');
      return;
    }
    // Clicking the floor: just walk there.
    if (scene.y > 480 && scene.y < INVENTORY_Y) {
      state.wrenTargetX = Math.max(60, Math.min(1220, scene.x));
      state.wrenFacing = state.wrenTargetX >= state.wrenX ? 1 : -1;
      state.walking = true;
      state.pendingAction = null;
      playSound('click');
    }
  });

  return view;
}

/** Run the pending action once Wren arrives (or at once when she is already near). */
export function arriveAndAct(state, hooks) {
  const pending = state.pendingAction;
  if (!pending) return;
  state.pendingAction = null;
  const sound = pending.itemId
    ? useItemOn(state, pending.itemId, pending.hotspotId)
    : clickHotspot(state, pending.hotspotId);
  hooks.onAction(sound);
}
