// Keeper of the Last Light — dialogue: Old Tom remembers what you did.
// One clear job: every line anyone says, chosen by the story so far.

/**
 * Old Tom's answer, picked from what the player has already done.
 * He remembers: the logbook, the oil, the sputtering match, the trimmed wick.
 * Returns { speaker, text }.
 */
export function tomLine(state) {
  if (state.won || state.lampLit) {
    return {
      speaker: 'Old Tom',
      text: 'There she burns! Hear that horn? The Merryweather sees us, Wren. You did what I never could tonight — you kept the light.',
    };
  }
  if (state.wickTrimmed) {
    return {
      speaker: 'Old Tom',
      text: 'Wick’s trimmed true now. Strike a match, lass — and mind you stand back. She’ll catch like a sunrise.',
    };
  }
  if (state.triedMatch) {
    return {
      speaker: 'Old Tom',
      text: 'Sputtered, did she? Aye — the wick’s burned short as my patience. My trimming knife’s in the desk drawer, where it always lives. Trim her, then strike.',
    };
  }
  if (state.lampFilled) {
    return {
      speaker: 'Old Tom',
      text: 'Oil’s in. Good. Now strike a match and hold it to the wick — gentle, like you’re waking a friend.',
    };
  }
  if (state.housingOpen) {
    return {
      speaker: 'Old Tom',
      text: 'Housing’s open. The oil can’s in the cupboard by the stove — mind the drip, it stains. Fill her up to the line, no higher.',
    };
  }
  if (state.readLogbook) {
    return {
      speaker: 'Old Tom',
      text: 'You read the log, then. Nine bells she went dark — the housing’s locked and the valve sticks something awful. Your key opens the housing. The rest is patience.',
    };
  }
  if (state.metTom) {
    return {
      speaker: 'Old Tom',
      text: 'The lamp’s dark and the Merryweather’s due before midnight. Read the logbook on the desk, Wren — it’ll tell you where the night went wrong.',
    };
  }
  return {
    speaker: 'Old Tom',
    text: 'Evening, Wren. The lamp’s gone dark on the very night the supply ship comes in. A keeper’s worst night — and you’re the keeper now.',
  };
}

/** Wren's own thought when a hotspot is examined without the right item. */
export function wrenThought(state, hotspotId, itemId) {
  const withItem = itemId ? ` with the ${itemId}` : '';
  switch (hotspotId) {
    case 'lamp':
      if (itemId === 'key' && !state.housingOpen) return null; // handled by the puzzle
      if (itemId === 'oil' && !state.housingOpen) return 'The housing is locked shut. The oil has nowhere to go yet.';
      if (itemId === 'oil' && state.housingOpen && !state.lampFilled) return null;
      if (itemId === 'matches' && !state.housingOpen) return 'No point striking a match at a locked lamp.';
      if (itemId === 'matches' && state.housingOpen && !state.lampFilled) return 'Dry as a bone in there. She needs oil before any flame will take.';
      if (itemId === 'matches' && state.lampFilled && !state.wickTrimmed) return null;
      if (itemId === 'knife' && !state.lampFilled) return 'Nothing to trim yet — the lamp is dry and the wick is bare.';
      if (itemId === 'knife' && state.lampFilled && !state.wickTrimmed) return null;
      if (!state.lampLit) return 'The great lamp. Dark glass, cold brass — and somewhere inside, the heart of Gull’s Rest, waiting.';
      return 'She burns! The beam turns slow and sure, the way it should.';
    case 'window':
      return 'Rain, black sea, and somewhere out past the point, the Merryweather feeling her way home. She needs our light.';
    case 'logbook':
      return 'The logbook lies open, Tom’s handwriting leaning like a ship in a swell.';
    case 'drawer':
      return 'The drawer sticks. Old charts, a spare wick, and the smell of pencil shavings.';
    case 'cupboard':
      return 'The oil cupboard. Paraffin, rope, and a rag that has seen better decades.';
    case 'tom':
      return 'Old Tom, seventy years a keeper, snoring soft as the tide. He knows this lamp better than his own heartbeat.';
    default:
      return `Nothing much here${withItem}.`;
  }
}

/** The opening narration, shown once when the game starts. */
export const OPENING_LINE = {
  speaker: 'Wren',
  text: 'Nine bells, and the great lamp is dark. The Merryweather is due before midnight — and I am the keeper tonight.',
};

/** The win panel's text. */
export const WIN_LINES = [
  'The light is back.',
  'The beam sweeps the black water, and far out past the point, the Merryweather answers with her horn — long, low, grateful.',
  'Gull’s Rest keeps its promise for one more night.',
];
