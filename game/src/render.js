// Keeper of the Last Light — rendering: the whole painted scene on one canvas.
// One clear job: draw the lamp room, its people, the dialogue and the inventory.

import { SCENE_W, SCENE_H, FLOOR_Y, INVENTORY_Y, HOTSPOTS, FURNITURE } from './scene.js';
import { ITEMS, puzzleProgress } from './state.js';
import { WIN_LINES } from './dialogue.js';

/** Deterministic pseudo-random from a seed (mulberry32). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fit the 1280x720 scene into the canvas, letterboxed. Returns { scale, ox, oy }. */
export function sceneTransform(canvas) {
  const scale = Math.min(canvas.width / SCENE_W, canvas.height / SCENE_H);
  return { scale, ox: (canvas.width - SCENE_W * scale) / 2, oy: (canvas.height - SCENE_H * scale) / 2 };
}

/** Wrap text to a max width. Returns lines. */
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The room itself: plaster walls, wooden floor, beams, and the storm outside. */
function drawRoom(ctx, state, rng) {
  // Walls: warm plaster, darker toward the edges.
  const wall = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  wall.addColorStop(0, '#3a2f28');
  wall.addColorStop(0.55, '#4a3a2c');
  wall.addColorStop(1, '#2c211a');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // Stone courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = 40; y < FLOOR_Y; y += 56) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SCENE_W, y); ctx.stroke();
  }
  for (let y = 40; y < FLOOR_Y; y += 56) {
    const off = (y / 56) % 2 === 0 ? 90 : 210;
    for (let x = off; x < SCENE_W; x += 240) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 56); ctx.stroke();
    }
  }
  // Ceiling beams.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(0, 0, SCENE_W, 26);
  ctx.fillStyle = '#2e2115';
  for (const bx of [180, 560, 940]) ctx.fillRect(bx, 26, 34, 22);
  // Floor: warm boards.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, SCENE_H);
  floor.addColorStop(0, '#5d4126');
  floor.addColorStop(1, '#3c2a17');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, SCENE_W, SCENE_H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < SCENE_W; x += 128) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y); ctx.lineTo(x - 30, SCENE_H); ctx.stroke();
  }
  // Rug under the lamp.
  ctx.fillStyle = '#6e2f2a';
  ctx.beginPath(); ctx.ellipse(660, 606, 210, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(660, 606, 190, 20, 0, 0, Math.PI * 2); ctx.stroke();
}

/** The arched storm window: black sea, rain, and a far-off ship's light when lit. */
function drawWindow(ctx, state) {
  const w = FURNITURE.window;
  ctx.save();
  // Arch frame.
  ctx.beginPath();
  ctx.moveTo(w.x, w.y + w.h);
  ctx.lineTo(w.x, w.y + 60);
  ctx.quadraticCurveTo(w.x + w.w / 2, w.y - 40, w.x + w.w, w.y + 60);
  ctx.lineTo(w.x + w.w, w.y + w.h);
  ctx.closePath();
  ctx.fillStyle = '#1c1410';
  ctx.fill();
  ctx.clip();
  // Storm sky and sea.
  const sky = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
  sky.addColorStop(0, '#141c33');
  sky.addColorStop(0.55, '#232c4a');
  sky.addColorStop(0.56, '#0c1424');
  sky.addColorStop(1, '#060a18');
  ctx.fillStyle = sky;
  ctx.fillRect(w.x, w.y, w.w, w.h);
  // Moon smothered by cloud.
  ctx.fillStyle = 'rgba(220,225,240,0.5)';
  ctx.beginPath(); ctx.arc(w.x + 190, w.y + 52, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,28,51,0.85)';
  ctx.beginPath(); ctx.arc(w.x + 178, w.y + 44, 20, 0, Math.PI * 2); ctx.fill();
  // Waves.
  ctx.strokeStyle = 'rgba(150,180,220,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const wy = w.y + 176 + i * 20;
    ctx.beginPath();
    for (let x = 0; x <= w.w; x += 12) {
      const yy = wy + Math.sin((x + state.time * 40 + i * 40) / 34) * 5;
      if (x === 0) ctx.moveTo(w.x + x, yy); else ctx.lineTo(w.x + x, yy);
    }
    ctx.stroke();
  }
  // The Merryweather's riding light, far out — brighter once the lamp burns.
  const shipGlow = state.lampLit ? 0.95 : 0.35;
  ctx.fillStyle = `rgba(255,214,130,${shipGlow})`;
  ctx.beginPath(); ctx.arc(w.x + 62, w.y + 196, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,214,130,${shipGlow * 0.25})`;
  ctx.beginPath(); ctx.arc(w.x + 62, w.y + 196, 12, 0, Math.PI * 2); ctx.fill();
  // Rain streaks on the glass.
  ctx.strokeStyle = 'rgba(200,215,240,0.35)';
  ctx.lineWidth = 1.5;
  const rain = mulberry32(7);
  for (let i = 0; i < 46; i++) {
    const rx = w.x + rain() * w.w;
    const ry = w.y + ((rain() * w.h + state.time * 260) % w.h);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 16); ctx.stroke();
  }
  ctx.restore();
  // Mullions and sill.
  ctx.strokeStyle = '#1c1410';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(w.x + w.w / 2, w.y); ctx.lineTo(w.x + w.w / 2, w.y + w.h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w.x, w.y + w.h / 2); ctx.lineTo(w.x + w.w, w.y + w.h / 2); ctx.stroke();
  ctx.fillStyle = '#2e2115';
  ctx.fillRect(w.x - 14, w.y + w.h, w.w + 28, 14);
}

/** The desk with the logbook and the drawer. */
function drawDesk(ctx, state) {
  const d = FURNITURE.desk;
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(d.x, d.y, d.w, 18);
  ctx.fillStyle = '#3a2414';
  ctx.fillRect(d.x + 10, d.y + 18, 16, d.h - 18);
  ctx.fillRect(d.x + d.w - 26, d.y + 18, 16, d.h - 18);
  // Drawer front.
  ctx.fillStyle = '#553722';
  ctx.fillRect(d.x + 40, d.y + 26, 130, 52);
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2;
  ctx.strokeRect(d.x + 40, d.y + 26, 130, 52);
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath(); ctx.arc(d.x + 105, d.y + 52, 7, 0, Math.PI * 2); ctx.fill();
  // The open logbook.
  ctx.save();
  ctx.translate(d.x + 58, d.y - 34);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(0, -8); ctx.lineTo(58, 0); ctx.lineTo(58, 30); ctx.lineTo(0, 38); ctx.lineTo(-58, 30); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-50, 8 + i * 6); ctx.lineTo(-8, 8 + i * 6 + 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 8 + i * 6 + 2); ctx.lineTo(50, 8 + i * 6); ctx.stroke();
  }
  ctx.restore();
  // Inkwell and quill.
  ctx.fillStyle = '#1a1a22';
  ctx.beginPath(); ctx.arc(d.x + 250, d.y - 8, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8e4d8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(d.x + 262, d.y - 6); ctx.quadraticCurveTo(d.x + 286, d.y - 26, d.x + 296, d.y - 44); ctx.stroke();
}

/** The oil cupboard on the wall. */
function drawCupboard(ctx, state) {
  const c = FURNITURE.cupboard;
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(c.x - 8, c.y - 10, c.w + 16, c.h + 10);
  ctx.fillStyle = '#5d3d24';
  ctx.fillRect(c.x, c.y, c.w, c.h);
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2;
  ctx.strokeRect(c.x + 8, c.y + 10, c.w - 16, c.h - 20);
  ctx.beginPath(); ctx.moveTo(c.x + c.w / 2, c.y + 10); ctx.lineTo(c.x + c.w / 2, c.y + c.h - 10); ctx.stroke();
  // Brass knob.
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath(); ctx.arc(c.x + c.w / 2 - 12, c.y + c.h / 2, 6, 0, Math.PI * 2); ctx.fill();
  // When the oil is taken, the door hangs open a crack.
  if (state.hasOil) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(c.x + 10, c.y + 12, 26, c.h - 24);
  }
}

/** The great Fresnel lamp on its pedestal. */
function drawLamp(ctx, state) {
  const p = FURNITURE.lampPedestal;
  const lens = FURNITURE.lampLens;
  const cx = lens.x + lens.w / 2;
  // Pedestal.
  ctx.fillStyle = '#33241a';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#c9a35c';
  ctx.fillRect(p.x - 8, p.y, p.w + 16, 10);
  ctx.fillStyle = '#241a12';
  ctx.fillRect(p.x + 20, p.y + 22, p.w - 40, 8);
  // Brass housing (opens when unlocked).
  const open = state.housingOpen;
  ctx.fillStyle = open ? '#8a6a2f' : '#6e5426';
  ctx.beginPath();
  ctx.moveTo(lens.x - 12, lens.y + lens.h);
  ctx.lineTo(lens.x - 12, lens.y + 26);
  ctx.quadraticCurveTo(cx, lens.y - 22, lens.x + lens.w + 12, lens.y + 26);
  ctx.lineTo(lens.x + lens.w + 12, lens.y + lens.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2a1f10'; ctx.lineWidth = 3; ctx.stroke();
  // Domed brass cap and finial, so it reads as a lamp, not a window.
  ctx.fillStyle = '#8a6a2f';
  ctx.beginPath();
  ctx.moveTo(lens.x - 12, lens.y + 26);
  ctx.quadraticCurveTo(cx, lens.y - 52, lens.x + lens.w + 12, lens.y + 26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2a1f10'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath(); ctx.arc(cx, lens.y - 44, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(cx - 2, lens.y - 62, 4, 20);
  // Fresnel glass: stacked lens rings.
  const lit = state.lampLit;
  const glow = ctx.createRadialGradient(cx, lens.y + lens.h / 2, 10, cx, lens.y + lens.h / 2, 190);
  if (lit) {
    glow.addColorStop(0, 'rgba(255,226,150,0.95)');
    glow.addColorStop(0.5, 'rgba(255,190,90,0.45)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 220, lens.y - 60, 440, lens.h + 140);
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(lens.x + 8, lens.y + lens.h - 6);
  ctx.lineTo(lens.x + 8, lens.y + 30);
  ctx.quadraticCurveTo(cx, lens.y - 8, lens.x + lens.w - 8, lens.y + 30);
  ctx.lineTo(lens.x + lens.w - 8, lens.y + lens.h - 6);
  ctx.closePath();
  ctx.clip();
  const glass = ctx.createLinearGradient(lens.x, lens.y, lens.x + lens.w, lens.y);
  if (lit) {
    glass.addColorStop(0, '#7a5a1e'); glass.addColorStop(0.5, '#ffe9a8'); glass.addColorStop(1, '#7a5a1e');
  } else {
    glass.addColorStop(0, '#2c3242'); glass.addColorStop(0.5, '#4a5468'); glass.addColorStop(1, '#232833');
  }
  ctx.fillStyle = glass;
  ctx.fillRect(lens.x, lens.y, lens.w, lens.h);
  ctx.strokeStyle = lit ? 'rgba(255,240,190,0.8)' : 'rgba(160,180,210,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const y = lens.y + 26 + i * 40;
    ctx.beginPath(); ctx.moveTo(lens.x + 8, y); ctx.lineTo(lens.x + lens.w - 8, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, y - 18); ctx.lineTo(cx, y + 18); ctx.stroke();
  }
  // The wick and flame.
  if (lit) {
    const flick = Math.sin(state.time * 9) * 3 + Math.sin(state.time * 23) * 1.5;
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.moveTo(cx - 14, lens.y + lens.h - 40);
    ctx.quadraticCurveTo(cx - 20, lens.y + lens.h - 110 + flick, cx, lens.y + lens.h - 132 + flick);
    ctx.quadraticCurveTo(cx + 20, lens.y + lens.h - 110 + flick, cx + 14, lens.y + lens.h - 40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.ellipse(cx, lens.y + lens.h - 78 + flick, 7, 18, 0, 0, Math.PI * 2); ctx.fill();
  } else if (state.lampFilled) {
    ctx.fillStyle = 'rgba(20,16,10,0.8)';
    ctx.fillRect(cx - 6, lens.y + lens.h - 58, 12, 22);
  }
  // Vertical brass cage bars over the glass, and a glass reflection.
  ctx.strokeStyle = lit ? 'rgba(120,90,20,0.9)' : 'rgba(90,70,30,0.9)';
  ctx.lineWidth = 5;
  for (const bx of [cx - 52, cx, cx + 52]) {
    ctx.beginPath(); ctx.moveTo(bx, lens.y + 28); ctx.lineTo(bx, lens.y + lens.h - 8); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(lens.x + 40, lens.y + lens.h); ctx.lineTo(lens.x + 110, lens.y + 20); ctx.stroke();
  ctx.restore();
  // Housing door swings open on its left hinge, flat against the wall.
  if (open) {
    ctx.save();
    ctx.translate(lens.x - 12, lens.y + 60);
    ctx.rotate(1.15);
    ctx.fillStyle = '#8a6a2f';
    ctx.fillRect(-14, 0, 16, 210);
    ctx.strokeStyle = '#2a1f10'; ctx.lineWidth = 2;
    ctx.strokeRect(-14, 0, 16, 210);
    ctx.restore();
  }
  // Rotating beam once lit.
  if (lit) {
    const ang = state.time * 0.45;
    const bx = cx, by = lens.y + lens.h / 2;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 900, 0);
    beam.addColorStop(0, 'rgba(255,230,160,0.55)');
    beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(900, -90); ctx.lineTo(900, 90); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang + Math.PI);
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(700, -70); ctx.lineTo(700, 70); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/** The stove, and Old Tom dozing beside it. */
function drawTom(ctx, state) {
  const s = FURNITURE.stove;
  // Stove.
  ctx.fillStyle = '#1e1e24';
  roundRect(ctx, s.x, s.y, s.w, s.h, 10); ctx.fill();
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(s.x + 52, s.y - 90, 26, 92);
  ctx.fillStyle = '#3a3a44';
  ctx.beginPath(); ctx.arc(s.x + 65, s.y + 46, 34, 0, Math.PI * 2); ctx.fill();
  const ember = 0.5 + Math.sin(state.time * 2.2) * 0.25;
  ctx.fillStyle = `rgba(255,${Math.floor(90 + 60 * ember)},30,${0.5 + ember * 0.4})`;
  ctx.beginPath(); ctx.arc(s.x + 65, s.y + 46, 20, 0, Math.PI * 2); ctx.fill();
  // Tom's chair.
  const ch = FURNITURE.tomChair;
  ctx.fillStyle = '#4a2f1c';
  ctx.fillRect(ch.x, ch.y + 90, 120, 12);
  ctx.fillRect(ch.x + 6, ch.y + 100, 12, 76);
  ctx.fillRect(ch.x + 102, ch.y + 100, 12, 76);
  ctx.fillRect(ch.x, ch.y, 12, 100);
  // Tom: big coat, grey beard, flat cap, pipe.
  const tx = ch.x + 62, ty = ch.y + 96;
  const breathing = Math.sin(state.time * 1.4) * 2;
  ctx.fillStyle = '#3d4a3a';
  ctx.beginPath();
  ctx.moveTo(tx - 52, ty + 78);
  ctx.quadraticCurveTo(tx - 58, ty - 10, tx - 30, ty - 34);
  ctx.lineTo(tx + 30, ty - 34);
  ctx.quadraticCurveTo(tx + 58, ty - 10, tx + 52, ty + 78);
  ctx.closePath(); ctx.fill();
  // Beard.
  ctx.fillStyle = '#cfc8bd';
  ctx.beginPath();
  ctx.moveTo(tx - 22, ty - 62);
  ctx.quadraticCurveTo(tx, ty - 18 + breathing, tx + 22, ty - 62);
  ctx.quadraticCurveTo(tx + 10, ty - 44, tx, ty - 46);
  ctx.quadraticCurveTo(tx - 10, ty - 44, tx - 22, ty - 62);
  ctx.closePath(); ctx.fill();
  // Face and cap.
  ctx.fillStyle = '#d9a986';
  ctx.beginPath(); ctx.arc(tx, ty - 66, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath(); ctx.ellipse(tx, ty - 84, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(tx - 28, ty - 92, 56, 10);
  // Closed, dozing eyes.
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tx - 14, ty - 68); ctx.lineTo(tx - 6, ty - 68); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx + 6, ty - 68); ctx.lineTo(tx + 14, ty - 68); ctx.stroke();
  // Pipe with a curl of smoke.
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(tx + 18, ty - 52); ctx.lineTo(tx + 34, ty - 44); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,220,220,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx + 34, ty - 46);
  ctx.quadraticCurveTo(tx + 44, ty - 70 + Math.sin(state.time) * 4, tx + 36, ty - 92);
  ctx.quadraticCurveTo(tx + 30, ty - 112, tx + 40, ty - 128);
  ctx.stroke();
}

/** Wren, the player character: yellow oilskin, red scarf, readable at a glance. */
function drawWren(ctx, state) {
  const x = state.wrenX;
  const bob = state.walking ? Math.abs(Math.sin(state.time * 10)) * 4 : Math.sin(state.time * 1.8) * 1.5;
  const y = FLOOR_Y + 4 - bob;
  const f = state.wrenFacing;
  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs (walking swing).
  const swing = state.walking ? Math.sin(state.time * 10) * 10 : 0;
  ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-6 + swing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(6 - swing, 0); ctx.stroke();
  // Oilskin coat.
  ctx.fillStyle = '#d9a520';
  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.quadraticCurveTo(-30, -78, -16, -96);
  ctx.lineTo(16, -96);
  ctx.quadraticCurveTo(30, -78, 26, -6);
  ctx.quadraticCurveTo(0, 2, -26, -6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a6a10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -8); ctx.stroke();
  // Red scarf, fluttering.
  ctx.fillStyle = '#b8322a';
  ctx.beginPath();
  ctx.moveTo(-14, -92); ctx.lineTo(14, -92); ctx.lineTo(10, -78); ctx.lineTo(-10, -78);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8 * f, -88);
  ctx.quadraticCurveTo(30 * f, -84 + Math.sin(state.time * 3) * 4, 44 * f, -72 + Math.sin(state.time * 3) * 5);
  ctx.lineTo(38 * f, -64);
  ctx.quadraticCurveTo(24 * f, -72, 6 * f, -80);
  ctx.closePath(); ctx.fill();
  // Head and hair bun.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(0, -112, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(0, -116, 17, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(-2, -130, 8, 0, Math.PI * 2); ctx.fill();
  // Eye (facing).
  ctx.fillStyle = '#1c1410';
  ctx.beginPath(); ctx.arc(6 * f, -112, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Soft golden shimmer on every hotspot, stronger on the hovered one. */
function drawHotspotGlow(ctx, state, hover) {
  for (const h of HOTSPOTS) {
    const isHover = hover && hover.id === h.id;
    const pulse = 0.10 + Math.sin(state.time * 2 + h.x) * 0.04;
    const alpha = isHover ? 0.5 : pulse;
    ctx.strokeStyle = `rgba(255,214,130,${alpha})`;
    ctx.lineWidth = isHover ? 3.5 : 2;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -state.time * 24;
    roundRect(ctx, h.x - 6, h.y - 6, h.w + 12, h.h + 12, 14);
    ctx.stroke();
    ctx.setLineDash([]);
    // A small sparkle at the hotspot's corner so it reads as usable.
    const sx = h.x + h.w - 14, sy = h.y + 12;
    ctx.fillStyle = `rgba(255,226,150,${isHover ? 0.95 : 0.55 + pulse})`;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 2.5, sy - 2.5); ctx.lineTo(sx + 7, sy);
    ctx.lineTo(sx + 2.5, sy + 2.5); ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 2.5, sy + 2.5);
    ctx.lineTo(sx - 7, sy); ctx.lineTo(sx - 2.5, sy - 2.5);
    ctx.closePath(); ctx.fill();
  }
}

/** Draw one inventory item's icon in a 44x44 box. */
function drawItemIcon(ctx, id, x, y, size) {
  const s = size / 44;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineWidth = 2.5;
  if (id === 'key') {
    ctx.strokeStyle = '#e8c96a'; ctx.fillStyle = '#e8c96a';
    ctx.beginPath(); ctx.arc(12, 22, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(12, 22, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, 22); ctx.lineTo(38, 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, 22); ctx.lineTo(32, 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(38, 22); ctx.lineTo(38, 29); ctx.stroke();
  } else if (id === 'matches') {
    ctx.fillStyle = '#a33327';
    ctx.fillRect(6, 10, 32, 24);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(6, 10, 32, 6);
    ctx.strokeStyle = '#f2e6c8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 24); ctx.lineTo(20, 32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, 24); ctx.lineTo(28, 32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, 24); ctx.lineTo(36, 32); ctx.stroke();
    ctx.fillStyle = '#d9a520';
    ctx.beginPath(); ctx.arc(12, 24, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, 24, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(28, 24, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'oil') {
    ctx.fillStyle = '#7a7f8c';
    ctx.beginPath();
    ctx.moveTo(10, 16); ctx.lineTo(26, 16); ctx.lineTo(30, 34); ctx.lineTo(8, 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a4e58'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(26, 18); ctx.lineTo(38, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 16); ctx.quadraticCurveTo(6, 6, 18, 8); ctx.stroke();
    ctx.fillStyle = '#c9a35c';
    ctx.fillRect(24, 12, 6, 6);
  } else if (id === 'knife') {
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath(); ctx.moveTo(8, 26); ctx.lineTo(30, 14); ctx.lineTo(34, 18); ctx.lineTo(12, 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(30, 18, 12, 8);
    ctx.fillStyle = '#c9a35c';
    ctx.fillRect(28, 18, 3, 8);
  }
  ctx.restore();
}

/** The inventory strip along the bottom, with two objects from the start. */
function drawInventory(ctx, state, hoverSlot) {
  ctx.fillStyle = '#1d140d';
  ctx.fillRect(0, INVENTORY_Y, SCENE_W, SCENE_H - INVENTORY_Y);
  ctx.fillStyle = '#c9a35c';
  ctx.fillRect(0, INVENTORY_Y, SCENE_W, 3);
  ctx.fillStyle = '#8a7a5c';
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PACK', 24, INVENTORY_Y + 18);
  state.inventory.forEach((id, i) => {
    const x = 90 + i * 150;
    const y = INVENTORY_Y + 12;
    const selected = state.selectedItem === id;
    const hovered = hoverSlot === i;
    ctx.fillStyle = selected ? '#6e5426' : hovered ? '#3a2c1c' : '#2c2115';
    roundRect(ctx, x, y, 140, 56, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd682' : '#6e5a3a'; ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, x, y, 140, 56, 8); ctx.stroke();
    drawItemIcon(ctx, id, x + 8, y + 6, 44);
    // The name wraps to two lines so it never squeezes.
    const words = ITEMS[id].name.split(' ');
    const nameLines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [ITEMS[id].name];
    ctx.fillStyle = '#e8dcc0';
    ctx.font = '600 12px Georgia, serif';
    ctx.textAlign = 'left';
    nameLines.forEach((l, li) => ctx.fillText(l, x + 58, y + 18 + li * 15));
    ctx.fillStyle = '#a89878';
    ctx.font = '10px Georgia, serif';
    ctx.fillText(selected ? 'in hand — click a hotspot' : 'click to hold', x + 58, y + 48);
  });
  // Journal: clues found.
  const jx = SCENE_W - 250;
  ctx.fillStyle = '#2c2115';
  roundRect(ctx, jx, INVENTORY_Y + 12, 226, 56, 8); ctx.fill();
  ctx.strokeStyle = '#6e5a3a'; ctx.lineWidth = 1.5;
  roundRect(ctx, jx, INVENTORY_Y + 12, 226, 56, 8); ctx.stroke();
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '600 14px Georgia, serif';
  ctx.fillText(`Journal — clues ${state.clues.length}/3`, jx + 14, INVENTORY_Y + 28);
  ctx.fillStyle = '#a89878';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Puzzle ${puzzleProgress(state)}/7 · ${state.steps} actions`, jx + 14, INVENTORY_Y + 50);
}

/** The dialogue / narration panel above the inventory. */
function drawDialogue(ctx, state) {
  const line = state.dialogue;
  const narration = !line && state.narration && state.time < state.narrationUntil ? state.narration : null;
  if (!line && !narration) return;
  const speaker = line ? line.speaker : 'Wren thinks';
  const text = line ? line.text : narration;
  const px = 90, py = 512, pw = SCENE_W - 180, ph = 110;
  ctx.fillStyle = 'rgba(12,8,5,0.82)';
  roundRect(ctx, px, py, pw, ph, 12); ctx.fill();
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 2;
  roundRect(ctx, px, py, pw, ph, 12); ctx.stroke();
  ctx.fillStyle = '#ffd682';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(speaker, px + 22, py + 26);
  ctx.fillStyle = '#f2e6c8';
  ctx.font = '15px Georgia, serif';
  const lines = wrapText(ctx, text, pw - 44);
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, px + 22, py + 50 + i * 20));
  ctx.fillStyle = '#a89878';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('click anywhere to continue', px + pw - 16, py + ph - 10);
  ctx.textAlign = 'left';
}

/** The top bar: title, objective, mute. */
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(12,8,5,0.6)';
  roundRect(ctx, 16, 12, 470, 40, 8); ctx.fill();
  ctx.fillStyle = '#ffd682';
  ctx.font = '700 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Keeper of the Last Light', 30, 32);
  ctx.fillStyle = '#cbb98a';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Relight the great lamp before midnight', 500, 32);
  // Mute button.
  ctx.fillStyle = 'rgba(12,8,5,0.6)';
  roundRect(ctx, SCENE_W - 56, 12, 40, 40, 8); ctx.fill();
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 1.5;
  roundRect(ctx, SCENE_W - 56, 12, 40, 40, 8); ctx.stroke();
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? '✕' : '♪', SCENE_W - 36, 33);
  ctx.textAlign = 'left';
}

/** The win panel once the lamp burns — kept to the left, so the lit lamp and its beam stay in view. */
function drawWin(ctx, state) {
  ctx.fillStyle = 'rgba(6,8,18,0.55)';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  const pw = 560, ph = 380, px = 60, py = 110;
  const cx = px + pw / 2;
  ctx.fillStyle = '#f2e6c8';
  roundRect(ctx, px, py, pw, ph, 16); ctx.fill();
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, ph, 16); ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(WIN_LINES[0], cx, py + 62);
  ctx.font = '17px Georgia, serif';
  const lines = wrapText(ctx, WIN_LINES[1], pw - 80);
  lines.forEach((l, i) => ctx.fillText(l, cx, py + 108 + i * 26));
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(WIN_LINES[2], cx, py + 108 + lines.length * 26 + 18);
  ctx.font = '600 14px Georgia, serif';
  ctx.fillStyle = '#6e5426';
  ctx.fillText(`Solved in ${state.steps} actions · ${puzzleProgress(state)}/7 puzzle steps · Clues ${state.clues.length}/3`, cx, py + ph - 74);
  // Play again button.
  const bx = cx - 90, by = py + ph - 56, bw = 180, bh = 40;
  ctx.fillStyle = '#6e5426';
  roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('Play again', cx, by + 26);
  ctx.textAlign = 'left';
}

/** The hover label that follows the cursor. */
function drawHoverLabel(ctx, state, hover, mouse) {
  if (!mouse || !hover) return;
  const label = hover.name;
  ctx.font = '600 14px Georgia, serif';
  const w = ctx.measureText(label).width + 24;
  let x = mouse.x + 18;
  let y = mouse.y - 34;
  if (x + w > SCENE_W - 8) x = mouse.x - w - 18;
  if (y < 8) y = mouse.y + 20;
  ctx.fillStyle = 'rgba(12,8,5,0.9)';
  roundRect(ctx, x, y, w, 28, 7); ctx.fill();
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 28, 7); ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 12, y + 15);
}

/** Vignette and dust motes for the painted feel. */
function drawAtmosphere(ctx, state, rng) {
  const vg = ctx.createRadialGradient(SCENE_W / 2, SCENE_H / 2, 320, SCENE_W / 2, SCENE_H / 2, 900);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // Dust motes drifting in the lamplight.
  ctx.fillStyle = 'rgba(255,226,150,0.35)';
  const motes = mulberry32(99);
  for (let i = 0; i < 26; i++) {
    const mx = 480 + motes() * 360;
    const my = 120 + ((motes() * 420 + state.time * (6 + motes() * 10)) % 420);
    ctx.beginPath(); ctx.arc(mx, my, 1.6, 0, Math.PI * 2); ctx.fill();
  }
}

/**
 * Draw the whole game. `view` carries the hover state and mouse position:
 * { hoverHotspot, hoverSlot, mouse }.
 */
export function drawGame(ctx, state, view) {
  const rng = mulberry32(state.seed || 1);
  ctx.save();
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  drawRoom(ctx, state, rng);
  drawWindow(ctx, state);
  drawDesk(ctx, state);
  drawCupboard(ctx, state);
  drawLamp(ctx, state);
  drawTom(ctx, state);
  drawWren(ctx, state);
  drawHotspotGlow(ctx, state, view.hoverHotspot);
  drawAtmosphere(ctx, state, rng);
  drawTopBar(ctx, state);
  drawDialogue(ctx, state);
  drawInventory(ctx, state, view.hoverSlot);
  drawHoverLabel(ctx, state, view.hoverHotspot, view.mouse);
  if (state.won) drawWin(ctx, state);
  ctx.restore();
}

/** The win panel's Play again button rect (scene coords), or null. */
export function winButtonRect() {
  return { x: 60 + 560 / 2 - 90, y: 110 + 380 - 56, w: 180, h: 40 };
}

/** The mute button rect (scene coords). */
export function muteButtonRect() {
  return { x: SCENE_W - 56, y: 12, w: 40, h: 40 };
}
