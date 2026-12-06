// Keeper of the Last Light — sound: everything synthesized with WebAudio.
// One clear job: clicks, chimes and the sea-wind, with no audio files and no network.

let ctx = null;
let master = null;
let windNodes = null;

/** Create the audio graph on first user gesture (browsers demand one). Safe to call often. */
export function ensureAudio(state) {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = state.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startWind();
  } catch {
    ctx = null;
  }
}

/** Mute or unmute everything. */
export function setMuted(state, muted) {
  state.muted = muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

/** A quiet loop of filtered noise: wind and rain against the glass. */
function startWind() {
  if (!ctx || windNodes) return;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.045;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
  lfo.start();
  windNodes = { src, lfo };
}

/** One short tone: frequency, duration, shape, volume, optional slide. */
function tone(freq, dur, type = 'sine', vol = 0.15, slideTo = null, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A burst of noise: paper, a match strike, a snip. */
function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

/** Play a named game sound. Unknown names are silent. */
export function playSound(name) {
  if (!ctx) return;
  switch (name) {
    case 'click': tone(660, 0.07, 'triangle', 0.12); break;
    case 'page': noiseBurst(0.25, 0.12, 1800); tone(320, 0.12, 'sine', 0.05, 240, 0.05); break;
    case 'talk': tone(220, 0.12, 'sine', 0.08); tone(277, 0.12, 'sine', 0.07, null, 0.1); break;
    case 'take': tone(520, 0.09, 'triangle', 0.12); tone(780, 0.12, 'triangle', 0.1, null, 0.07); break;
    case 'clink': tone(1240, 0.18, 'triangle', 0.12); tone(1860, 0.24, 'sine', 0.06, null, 0.03); break;
    case 'glug': tone(180, 0.16, 'sine', 0.14, 90); tone(160, 0.16, 'sine', 0.12, 80, 0.16); tone(150, 0.2, 'sine', 0.1, 70, 0.32); break;
    case 'strike': noiseBurst(0.12, 0.2, 3200); tone(880, 0.3, 'sine', 0.06, 440, 0.05); break;
    case 'snip': noiseBurst(0.06, 0.18, 4200); noiseBurst(0.06, 0.15, 4200, 0.12); break;
    case 'rain': noiseBurst(0.6, 0.05, 900); break;
    case 'hum': tone(110, 1.2, 'sine', 0.08); tone(165, 1.2, 'sine', 0.05, null, 0.1); break;
    case 'light':
      tone(523, 0.4, 'sine', 0.12);
      tone(659, 0.4, 'sine', 0.12, null, 0.12);
      tone(784, 0.7, 'sine', 0.14, null, 0.24);
      tone(1046, 0.9, 'sine', 0.1, null, 0.36);
      break;
    case 'horn':
      tone(98, 1.6, 'sawtooth', 0.05, 92);
      tone(147, 1.6, 'sawtooth', 0.04, 138, 0.05);
      break;
    default: break;
  }
}
