// Sound of the weather and the ground, made from numbers (no recordings): rain in the air, rain on the roof
// and the glass, tyres on a wet road, mud pulling at the wheels, stones under the floor, dry leaves, wipers,
// and the splash of a puddle.
//   const ground = createGroundGraph(ctx, output);
//   every frame: ground.update(groundMix(state, { inside, distance, rain, wet, mud, stones, leaf, flood, wind, pelt, wiper }))
//   into a puddle: ground.splash(0..1)
// Snow: ground.update(groundMix(state, { snow, ice, push })) — packed snow crunching under the tyres, studs ticking on ice, and the rush of a bank being ploughed.
// The textures are plain maths and also run in Node. createRaceAudio() already contains all of this.
import { RATE } from './race-mix.js';
const { PI, min, max, abs, floor, exp, cos, sin, sqrt, tanh } = Math, TAU = 2 * PI;
const clamp = (v, a = 0, b = 1) => min(b, max(a, Number.isFinite(v) ? v : a)), mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, v) => clamp((v - a) / (b - a));
// The same texture every time, so what the checks measure is what the player hears.
const seeded = n => () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- textures: many small events thrown over a loop, wrapped round its end so it never clicks ----------
// One struck body: a decaying tone of `hz`, `tau` seconds long.
function ring(out, at, hz, tau, a) { const n = out.length, r = exp(-1 / tau / RATE), w = TAU * hz / RATE, c = 2 * r * cos(w), d = r * r, m = min(n, floor(tau * 6 * RATE)); let y1 = 0, y2 = 0, x = a * sin(w); for (let i = 0; i < m; i++) { const y = x + c * y1 - d * y2; x = 0; y2 = y1; y1 = y; out[(at + i) % n] += y; } }
// Few big ones, many small ones.
const size = (random, few = .05) => (few / (random() + few)) ** .62;
// Same loudness for every texture, and no peak above 1.
function level(out, rms = .16) { let sum = 0; for (const v of out) sum += v * v; const k = rms / sqrt(sum / out.length || 1); for (let i = 0; i < out.length; i++) out[i] = tanh(out[i] * k * .8) / .8; return out; }
const thrown = (seconds, perSecond, random, make) => { const out = new Float32Array(floor(RATE * seconds)); for (let i = 0, n = floor(seconds * perSecond); i < n; i++) make(out, floor(random() * out.length), i); return out; };

export const TEXTURES = {
  // Rain all around: thousands of drops on asphalt and leaves.
  air(random = seeded(11)) { return level(thrown(4, 5200, random, (o, at) => ring(o, at, mix(1500, 9500, random() ** 1.3), mix(.0004, .0016, random()), size(random)))); },
  // Drops on a steel roof with a headliner under it: a dull drum, with the tick of the big ones.
  roof(random = seeded(12)) { return level(thrown(5, 210, random, (o, at) => { const a = size(random, .08); ring(o, at, mix(170, 620, random()), mix(.006, .017, random()), a); ring(o, at, mix(700, 1500, random()), .004, a * .5); ring(o, at, mix(2400, 5200, random()), .0012, a * .55); })); },
  // Wet mud: it holds the tyre, stretches, lets go with a plop, and the clod slaps down.
  mud(random = seeded(13)) { return level(thrown(6, 13, random, (o, at) => { const n = o.length, a = size(random, .12), long = floor(RATE * mix(.045, .15, random())), f0 = mix(120, 300, random()), up = mix(1.6, 3, random()), Q = .993; let y1 = 0, y2 = 0; for (let i = 0; i < long; i++) { const t = i / long, c = 2 * Q * cos(TAU * f0 * (1 + (up - 1) * t * t) / RATE), y = (random() * 2 - 1) * .055 + c * y1 - Q * Q * y2; y2 = y1; y1 = y; o[(at + i) % n] += y * a * t ** .6 * min(1, (long - i) / 120); }
    const m = floor(RATE * .03), g = f0 * up; for (let i = 0, ph = 0; i < m; i++) { const t = i / m; ph += TAU * g * (1 + 1.1 * t) / RATE; o[(at + long + i) % n] += sin(ph) * a * .55 * exp(-t * 4.5) * min(1, i / 30); }
    for (let j = 0, k = 3 + floor(random() * 8); j < k; j++) { const from = at + long + floor(RATE * .09 * random() ** 2), hz = mix(700, 2900, random() ** 1.5); ring(o, from % n, hz, mix(.0012, .004, random()), a * mix(1.5, 4.5, random())); ring(o, (from + 60) % n, hz * 1.7, .0011, a * 2.2); } })); },
  // Stones and clods against the wheel arches and the floor.
  stones(random = seeded(14)) { return level(thrown(5, 46, random, (o, at) => { const a = size(random, .06), hz = mix(190, 900, random() ** 1.4); ring(o, at, hz, mix(.006, .02, random()), a); ring(o, at, hz * mix(2.1, 2.9, random()), mix(.003, .007, random()), a * .55); ring(o, at, mix(2600, 5200, random()), .0009, a * .5); }), .13); },
  // Packed snow: grains breaking in dense handfuls, low and dry, with a creak now and then.
  snow(random = seeded(16)) { return level(thrown(5, 120, random, (o, at) => { const a = size(random, .25), n = 7 + floor(random() * 16), span = mix(.015, .06, random()) * RATE; for (let i = 0; i < n; i++) ring(o, (at + floor(random() * span)) % o.length, mix(340, 2700, random() ** 1.6), mix(.0008, .0038, random()), a * mix(.3, 1, random())); if (random() < .10) { const m = floor(RATE * mix(.03, .08, random())), f = mix(520, 980, random()); let ph = 0; for (let i = 0; i < m; i++) { const t = i / m; ph += TAU * f * (1 + .35 * t + .03 * (random() - .5)) / RATE; o[(at + i) % o.length] += sin(ph) * a * .22 * sin(PI * t); } } }), .15); },
  // Studs on bare ice: a fine, hard rattle.
  ice(random = seeded(17)) { return level(thrown(4, 760, random, (o, at) => { const a = size(random, .1); ring(o, at, mix(2300, 6400, random()), mix(.0004, .0015, random()), a); ring(o, at, mix(700, 1500, random()), .0018, a * .35); }), .13); },
  // Dry leaves: crackling in handfuls, never evenly.
  leaf(random = seeded(15)) { return level(thrown(5, 62, random, (o, at) => { const a = size(random, .2), n = 3 + floor(random() * 11), span = mix(.012, .07, random()) * RATE; for (let i = 0; i < n; i++) ring(o, (at + floor(random() * span)) % o.length, mix(1900, 7600, random()), mix(.0005, .0024, random()), a * mix(.3, 1, random())); })); },
};

// Driving into water. The front wheels hit it (a deep slap), it tears apart (a rush that opens and falls), then it rains down on the car.  power 0..1
export function splash(power, random = Math.random) { const big = clamp(power), n = floor(RATE * mix(.45, 1.3, big)), out = new Float32Array(n), slap = 1 - exp(-TAU * mix(420, 260, big) / RATE), low = 1 - exp(-TAU * 500 / RATE); let x = 0, y = 0, z = 0, peak = 0;
  for (let i = 0; i < n; i++) { const t = i / RATE, w = random() * 2 - 1, open = 1 - exp(-TAU * mix(1100, 6200, exp(-t * mix(5, 2.6, big)) * min(1, t / .03)) / RATE); x += (w - x) * slap; y += (w - y) * open; z += (y - z) * low; out[i] = 3.4 * x * exp(-t * mix(26, 13, big)) + 1.5 * (y - z) * min(1, t / .018) * exp(-t * mix(8, 3.4, big)); }
  for (let i = 0, m = floor(mix(14, 90, big)); i < m; i++) { const at = floor(mix(.12, .9, random() ** 1.5) * n), a = .28 * size(random, .15) * (1 - at / n); let u = 0; const hz = mix(500, 2600, random()), k = exp(-1 / .004 / RATE); let e = a; for (let j = 0; j < 700 && at + j < n; j++) { u += TAU * hz * (1 + j / 900) / RATE; out[at + j] += sin(u) * e; e *= k; } }
  for (let i = 0; i < n; i++) { out[i] = tanh(out[i] * 1.2) * min(1, i / 30) * min(1, (n - i) / 2600); peak = max(peak, abs(out[i])); } for (let i = 0; i < n; i++) out[i] *= .92 / peak; return out; }

// What the weather and the ground do → levels.   All inputs 0..1 unless said otherwise.
//   rain = how hard it rains here (0 under a roof)   wet = water on the paved road   snow ice = wheels on snow / on bare ice   push = the body ploughing through a snow bank   mud = depth of mud under the wheels   stones leaf = what the road is covered with
//   flood = wheels standing in water   wind = wind in the trees (1 = calm)   pelt = water or mud hitting the windscreen now   wiper = how fast the wipers move
export function groundMix(s, { inside = false, distance = 6, rain = 0, wet = 0, mud = 0, stones = 0, leaf = 0, snow = 0, ice = 0, push = 0, flood = 0, wind = 1, pelt = 0, wiper = 0 } = {}) {
  const speed = abs(s.speed || 0), near = 1 / (1 + .05 * max(0, distance - 5)), W = s.wheels || [], down = W.length ? W.reduce((n, q) => n + (q.N > 0 ? 1 : 0), 0) / W.length : 1; // wheels in the air throw nothing
  const spin = W.reduce((m, q) => max(m, q.N > 0 ? ramp(.6, 2, q.use) : 0), 0), pour = clamp(rain) ** .6, out = inside ? .34 : near, floorLevel = inside ? 1 : .55 * near;
  return {
    air: .15 * pour * (inside ? .55 : 1), roof: pour * (inside ? .24 + .1 * ramp(5, 40, speed) : .03 * near) + (inside ? .5 : .08) * clamp(pelt), muffle: inside ? 1500 : 12000,
    spray: .125 * clamp(wet) * (1 - .6 * clamp(max(mud, stones))) * down * ramp(1, 34, speed) ** .8 * (1 + .5 * spin) * out, sprayHz: 1500 + 2100 * ramp(3, 50, speed),
    wash: (.5 * clamp(flood) * down + .55 * clamp(push)) * ramp(1, 16, speed) * (inside ? .6 : near),
    snow: .62 * clamp(snow) * (1 - .8 * clamp(ice)) * down * (ramp(.3, 9, speed) * (1 - .3 * ramp(16, 42, speed)) + .4 * spin * ramp(.2, 3, speed)) * (inside ? .8 : near), snowRate: .74 + .62 * ramp(1, 32, speed), ice: .34 * clamp(ice) * down * ramp(1, 18, speed) * (.7 + .5 * spin) * out, iceRate: .7 + .7 * ramp(2, 34, speed),
    mud: .85 * clamp(mud) * down * (ramp(.4, 9, speed) * (1 - .45 * ramp(14, 34, speed)) + .35 * spin * ramp(.2, 2, speed)) * (inside ? .75 : near), mudRate: .72 + .55 * ramp(1, 24, speed),
    stones: .72 * clamp(stones) * down * ramp(1.5, 24, speed) * (.7 + .6 * spin) * floorLevel, stonesRate: .8 + .5 * ramp(4, 34, speed),
    leaf: .3 * clamp(leaf) * (down * ramp(.6, 18, speed) * (.75 + .5 * spin) + .1 * clamp(wind - 1, 0, 2)) * out, leafRate: .85 + .35 * ramp(2, 30, speed),
    wiper: (inside ? .06 : 0) * clamp(wiper),
  }; }

export function createGroundGraph(ctx, output) {
  const soft = (p, v, t, k = .06) => { if (Number.isFinite(v)) p.setTargetAtTime(v, t, k); }, gain = (dest, v = 0) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const filter = (type, hz, q, dest) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; f.connect(dest); return f; }, buffer = d => { const b = ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); return b; };
  // Left and right run the same loop from different places, so rain surrounds you instead of sitting in the middle.
  const loop = (b, dest, wide = 0) => { const make = pan => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(dest); s.connect(p); } else s.connect(dest); s.start(0, Math.random() * b.duration); return s.playbackRate; }; return wide ? [make(-wide), make(wide)] : [make(0)]; };
  const T = Object.fromEntries(Object.entries(TEXTURES).map(([k, f]) => [k, buffer(f())])), cabin = filter('lowpass', 12000, .3, output);
  const air = gain(cabin), roof = gain(output), mud = gain(output), stones = gain(output), leaf = gain(cabin), snow = gain(output), ice = gain(cabin); loop(T.air, air, .8); loop(T.roof, roof, .6); const mudRate = loop(T.mud, mud, .35), stonesRate = loop(T.stones, stones, .5), leafRate = loop(T.leaf, leaf, .5), snowRate = loop(T.snow, snow, .4), iceRate = loop(T.ice, ice, .5);
  const hush = new Float32Array(RATE * 3); for (let i = 0; i < hush.length; i++) hush[i] = Math.random() * 2 - 1; const rush = gain(output, 0), noise = buffer(hush), band = (hz, q, dest) => { const g = gain(dest), f = filter('bandpass', hz, q, g); loop(noise, f, 0); return { gain: g.gain, hz: f.frequency }; }; rush.disconnect();
  const spray = band(2600, .55, cabin), wash = band(780, .5, output), wiper = band(1150, 1.4, output), splashes = [.2, .55, 1].map(p => [0, 1].map(() => buffer(splash(p)))); let last = -9;
  return {
    update(m, t = ctx.currentTime) { soft(cabin.frequency, m.muffle, t, .04); soft(air.gain, m.air, t, .12); soft(roof.gain, m.roof, t, .1); soft(spray.gain, m.spray, t); soft(spray.hz, m.sprayHz, t); soft(wash.gain, m.wash, t, .05); soft(wiper.gain, m.wiper, t, .03); soft(mud.gain, m.mud, t); soft(stones.gain, m.stones, t); soft(leaf.gain, m.leaf, t); soft(snow.gain, m.snow, t); soft(ice.gain, m.ice, t); for (const [R, v] of [[mudRate, m.mudRate], [stonesRate, m.stonesRate], [leafRate, m.leafRate], [snowRate, m.snowRate], [iceRate, m.iceRate]]) for (const r of R) soft(r, v, t); },
    splash(power, { inside = false, at = ctx.currentTime } = {}) { const p = clamp(power); if (p < .05 || at - last < .22) return; last = at; const s = ctx.createBufferSource(), list = splashes[p < .38 ? 0 : p < .75 ? 1 : 2]; s.buffer = list[floor(Math.random() * list.length)]; s.playbackRate.value = .88 + .24 * Math.random(); const g = gain(output, .16 + .6 * p), f = filter('lowpass', inside ? 1900 : 9000, .3, g); s.connect(f); s.start(at); s.onended = () => g.disconnect(); },
  };
}
