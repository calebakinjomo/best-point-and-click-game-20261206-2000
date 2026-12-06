// Keeper of the Last Light — puzzles: what happens when you use things on things.
// One clear job: the puzzle chain, solved from the story, never by combining everything.

import { addClue, checkWin, giveItem, hasItem } from './state.js';
import { tomLine, wrenThought } from './dialogue.js';

/** Say a line out loud (sets state.dialogue). Returns the line. */
function say(state, speaker, text) {
  state.dialogue = { speaker, text };
  return state.dialogue;
}

/** Show a short narration line that fades after a few seconds. */
function narrate(state, text, seconds = 4) {
  state.narration = text;
  state.narrationUntil = state.time + seconds;
  state.dialogue = null;
}

/**
 * Click a hotspot with no item selected: examine it, or talk, or take.
 * Returns 'sound' hints for the audio layer: 'page', 'talk', 'take', 'clink', 'none'.
 */
export function clickHotspot(state, hotspotId) {
  state.steps++;
  switch (hotspotId) {
    case 'logbook': {
      const first = addClue(state, 'logbook');
      state.readLogbook = true;
      say(state, 'The Logbook',
        first
          ? '“Nine bells. Lamp dark. Wick burned short, valve stuck fast. If the lamp fails tonight, the Merryweather finds the rocks. — T.”'
          : '“Nine bells. Lamp dark. Wick burned short, valve stuck fast.” Tom’s handwriting, leaning like a ship in a swell.');
      return 'page';
    }
    case 'window': {
      const first = addClue(state, 'window');
      state.seenWindow = true;
      say(state, 'Wren',
        first
          ? 'Rain, black sea, and out past the point — a light? No. Just the storm, playing tricks. The Merryweather is due before midnight, and she steers by our lamp.'
          : 'Still raining. Still black out there. The ship is counting on us.');
      return 'rain';
    }
    case 'cupboard': {
      if (!state.hasOil) {
        state.hasOil = true;
        giveItem(state, 'oil');
        say(state, 'Wren', 'There — the oil can, full to the brim. Careful now, it sloshes.');
        return 'take';
      }
      narrate(state, 'The cupboard holds only rope and rags now. The oil can is in my pack.');
      return 'none';
    }
    case 'drawer': {
      if (state.triedMatch && !state.wickTrimmed && !hasItem(state, 'knife')) {
        giveItem(state, 'knife');
        say(state, 'Wren', 'Tom’s trimming knife, right where he said. Sharp as a secret. The wick won’t know what hit it.');
        return 'take';
      }
      if (hasItem(state, 'knife') || state.wickTrimmed) {
        narrate(state, 'Old charts and a spare wick. The knife is already in my pack.');
      } else {
        narrate(state, 'The drawer sticks. Old charts, a spare wick, and the smell of pencil shavings.');
      }
      return 'none';
    }
    case 'tom': {
      const firstTime = !state.metTom;
      state.metTom = true;
      if (firstTime) addClue(state, 'tom');
      say(state, tomLine(state).speaker, tomLine(state).text);
      return 'talk';
    }
    case 'lamp': {
      if (state.lampLit) {
        say(state, 'Wren', 'She burns — slow, sure, and bright enough to shame the moon.');
        return 'hum';
      }
      if (!state.housingOpen) {
        narrate(state, 'The lamp housing is locked. The brass key on my ring should fit — it always has.');
        return 'none';
      }
      if (!state.lampFilled) {
        narrate(state, 'The housing stands open. The reservoir is dry as a bone — she needs oil before any flame will take.');
        return 'none';
      }
      if (!state.wickTrimmed) {
        narrate(state, 'Oil’s in, but the wick is burned short and black. A match would only sputter. Tom would know what to do — he always does.');
        return 'none';
      }
      narrate(state, 'Wick trimmed, oil full, housing open. All she needs now is a flame.');
      return 'none';
    }
    default:
      return 'none';
  }
}

/**
 * Use the selected inventory item on a hotspot.
 * Returns a sound hint for the audio layer.
 */
export function useItemOn(state, itemId, hotspotId) {
  state.steps++;
  state.selectedItem = null;
  switch (hotspotId) {
    case 'lamp': {
      if (itemId === 'key') {
        if (state.housingOpen) {
          narrate(state, 'The housing is already open. The key has done its work.');
          return 'none';
        }
        state.housingOpen = true;
        say(state, 'Wren', 'The key turns with a clunk older than I am. The housing swings open — and there she is, the great lamp, waiting.');
        return 'clink';
      }
      if (itemId === 'oil') {
        if (!state.housingOpen) {
          narrate(state, 'The housing is locked shut. The oil has nowhere to go yet.');
          return 'none';
        }
        if (state.lampFilled) {
          narrate(state, 'She’s full to the line already. Any more and I’d be mopping oil till dawn.');
          return 'none';
        }
        state.lampFilled = true;
        say(state, 'Wren', 'Glug, glug — oil up to the line, no higher. The wick drinks it in, dark and thirsty.');
        return 'glug';
      }
      if (itemId === 'matches') {
        if (!state.housingOpen) {
          narrate(state, 'No point striking a match at a locked lamp.');
          return 'none';
        }
        if (!state.lampFilled) {
          narrate(state, 'Dry as a bone in there. She needs oil before any flame will take.');
          return 'none';
        }
        if (!state.wickTrimmed) {
          state.triedMatch = true;
          say(state, 'Wren', 'The match flares — the wick catches, coughs, and dies. Too short, burned black. Tom’s voice drifts over: “Trimming knife. Desk drawer.”');
          return 'strike';
        }
        state.lampLit = true;
        checkWin(state);
        say(state, 'Wren', 'The match kisses the wick — and the lamp wakes. Light pours out over the black water like sunrise in a bottle.');
        return 'light';
      }
      if (itemId === 'knife') {
        if (!state.lampFilled) {
          narrate(state, 'Nothing to trim yet — the lamp is dry and the wick is bare.');
          return 'none';
        }
        if (state.wickTrimmed) {
          narrate(state, 'The wick is already trimmed true. No need to fuss it further.');
          return 'none';
        }
        state.wickTrimmed = true;
        say(state, 'Wren', 'Snip, snip — the blackened tip falls away, and the wick stands clean and even. Now she’ll burn.');
        return 'snip';
      }
      break;
    }
    case 'tom': {
      if (itemId === 'matches') {
        say(state, 'Old Tom', 'Put those away, lass — I’ve given up the pipe, and the lamp’s the only thing round here wants a flame.');
        return 'talk';
      }
      narrate(state, wrenThought(state, 'tom', itemId) ?? 'Tom just snores, soft as the tide.');
      return 'none';
    }
    default: {
      const line = wrenThought(state, hotspotId, itemId);
      if (line) narrate(state, line);
      return 'none';
    }
  }
  const line = wrenThought(state, hotspotId, itemId);
  if (line) narrate(state, line);
  return 'none';
}
