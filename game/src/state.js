// Keeper of the Last Light — game state: flags, inventory, clues, dialogue memory.
// One clear job: hold what the player has done and what they carry, nothing else.

export const ITEMS = {
  key: { id: 'key', name: 'Brass Key', blurb: 'Heavy, warm from the hook by the door.' },
  matches: { id: 'matches', name: 'Box of Matches', blurb: 'Swan matches. Three left, maybe four.' },
  oil: { id: 'oil', name: 'Oil Can', blurb: 'Lamp oil, sloshing. Smells of the sea and soot.' },
  knife: { id: 'knife', name: 'Trimming Knife', blurb: 'Tom’s wick knife, kept sharp as a secret.' },
};

/** A fresh game state. Nothing here touches the canvas or the network. */
export function freshState() {
  return {
    // Story flags — Old Tom remembers every one of these.
    metTom: false,
    readLogbook: false,
    seenWindow: false,
    housingOpen: false,
    hasOil: false,
    lampFilled: false,
    triedMatch: false,
    wickTrimmed: false,
    lampLit: false,
    won: false,
    // Clues for the journal: logbook, Tom's tale, the storm window.
    clues: [],
    // Inventory: the player starts with the key and the matches.
    inventory: ['key', 'matches'],
    selectedItem: null,
    // Where Wren stands on the floor (x in scene coords) and where she walks to.
    wrenX: 300,
    wrenTargetX: 300,
    wrenFacing: 1,
    walking: false,
    // Dialogue currently on screen: { speaker, text } or null.
    dialogue: null,
    // A short-lived narration line (Wren's thoughts, hotspot descriptions).
    narration: null,
    narrationUntil: 0,
    // Puzzle bookkeeping.
    steps: 0,
    startedAt: Date.now(),
    // Cosmetic animation clock (seconds since load).
    time: 0,
    muted: false,
  };
}

/** True when the player carries the item. */
export function hasItem(state, id) {
  return state.inventory.includes(id);
}

/** Add an item to the inventory (once). Returns true when it was new. */
export function giveItem(state, id) {
  if (hasItem(state, id)) return false;
  state.inventory.push(id);
  return true;
}

/** Record a clue by id, once. Returns true when it was new. */
export function addClue(state, id) {
  if (state.clues.includes(id)) return false;
  state.clues.push(id);
  return true;
}

/** The win check: the lamp burns, the ship is safe. */
export function checkWin(state) {
  if (state.lampLit && !state.won) {
    state.won = true;
    return true;
  }
  return false;
}

/** How far the puzzle chain has come, 0..7, for the journal and the win panel. */
export function puzzleProgress(state) {
  let n = 0;
  if (state.readLogbook) n++;
  if (state.metTom) n++;
  if (state.housingOpen) n++;
  if (state.hasOil) n++;
  if (state.lampFilled) n++;
  if (state.wickTrimmed) n++;
  if (state.lampLit) n++;
  return n;
}
