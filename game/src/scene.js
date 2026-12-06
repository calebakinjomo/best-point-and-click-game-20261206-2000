// Keeper of the Last Light — the scene: one painted lamp-room interior.
// One clear job: where everything sits, what can be clicked, and what it is called.

export const SCENE_W = 1280;
export const SCENE_H = 720;
export const FLOOR_Y = 556;
export const INVENTORY_Y = 640;

/** Hotspots in scene coordinates. Each is a rect the player can click or hover. */
export const HOTSPOTS = [
  {
    id: 'lamp',
    name: 'The Great Lamp',
    x: 548, y: 96, w: 224, h: 330,
    hint: 'The great lamp — dark, cold, and far too quiet.',
  },
  {
    id: 'window',
    name: 'The Storm Window',
    x: 56, y: 64, w: 248, h: 268,
    hint: 'Rain hammers the glass. Somewhere out there, the Merryweather.',
  },
  {
    id: 'logbook',
    name: "The Keeper's Logbook",
    x: 108, y: 402, w: 168, h: 62,
    hint: 'The logbook, open where Tom left it.',
  },
  {
    id: 'drawer',
    name: 'The Desk Drawer',
    x: 148, y: 486, w: 128, h: 58,
    hint: 'The desk drawer. It sticks in the damp.',
  },
  {
    id: 'cupboard',
    name: 'The Oil Cupboard',
    x: 836, y: 172, w: 148, h: 296,
    hint: 'The oil cupboard, smelling of paraffin and old rope.',
  },
  {
    id: 'tom',
    name: 'Old Tom',
    x: 1004, y: 318, w: 208, h: 238,
    hint: 'Old Tom, retired keeper, dozing by the stove.',
  },
];

/** Find the hotspot under a scene point, or null. */
export function hotspotAt(x, y) {
  for (const h of HOTSPOTS) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

/** The floor spot Wren walks to when she answers a hotspot. */
export function walkTargetFor(hotspot) {
  const cx = hotspot.x + hotspot.w / 2;
  if (hotspot.id === 'lamp') return 660;
  if (hotspot.id === 'tom') return 980;
  if (hotspot.id === 'cupboard') return 900;
  if (hotspot.id === 'window') return 190;
  if (hotspot.id === 'logbook' || hotspot.id === 'drawer') return 230;
  return Math.max(80, Math.min(1200, cx));
}

/** The stove, the desk and the cupboard as painted furniture (for the renderer). */
export const FURNITURE = {
  window: { x: 56, y: 64, w: 248, h: 268 },
  desk: { x: 72, y: 452, w: 300, h: 104 },
  lampPedestal: { x: 560, y: 420, w: 200, h: 136 },
  lampLens: { x: 560, y: 108, w: 200, h: 312 },
  cupboard: { x: 836, y: 172, w: 148, h: 296 },
  stove: { x: 1010, y: 420, w: 150, h: 136 },
  tomChair: { x: 1072, y: 380, w: 130, h: 176 },
};
