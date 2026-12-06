// Keeper of the Last Light — screenshot staging: ?shot=start|play|end&seed=N.
// One clear job: put the game into a fixed, readable state for a screenshot.

import { freshState, giveItem } from './state.js';
import { tomLine } from './dialogue.js';

/**
 * Build the state for a staged shot. `shot` is start, play or end; `seed` seeds the
 * cosmetic random. Returns a fresh state with the shot's story already in it.
 */
export function stateForShot(shot, seed) {
  const state = freshState();
  state.seed = seed;
  if (shot === 'start') {
    state.dialogue = tomLine(state);
    state.metTom = true;
    return state;
  }
  if (shot === 'play') {
    state.readLogbook = true;
    state.clues = ['logbook', 'tom'];
    state.metTom = true;
    state.housingOpen = true;
    state.hasOil = true;
    giveItem(state, 'oil');
    state.lampFilled = true;
    state.triedMatch = true;
    giveItem(state, 'knife');
    state.wrenX = 660;
    state.wrenTargetX = 660;
    state.dialogue = {
      speaker: 'Old Tom',
      text: 'Sputtered, did she? Aye — the wick’s burned short as my patience. My trimming knife’s in the desk drawer, where it always lives. Trim her, then strike.',
    };
    return state;
  }
  if (shot === 'end') {
    state.readLogbook = true;
    state.clues = ['logbook', 'tom', 'window'];
    state.metTom = true;
    state.seenWindow = true;
    state.housingOpen = true;
    state.hasOil = true;
    giveItem(state, 'oil');
    giveItem(state, 'knife');
    state.lampFilled = true;
    state.triedMatch = true;
    state.wickTrimmed = true;
    state.lampLit = true;
    state.won = true;
    state.steps = 14;
    state.wrenX = 660;
    state.wrenTargetX = 660;
    return state;
  }
  return state;
}

/** Read the shot and seed from the page URL. Returns { shot, seed } or nulls. */
export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
  if (shot === 'start' || shot === 'play' || shot === 'end') return { shot, seed };
  return { shot: null, seed };
}
