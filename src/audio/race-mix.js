// Race-car voice, as plain maths that also runs in Node. The balance between the
// engine orders was measured from an onboard recording of a six-cylinder rally
// car; no part of that recording is stored or played here.
const { PI, sin, cos, tanh, exp, min, max, abs, floor, round, hypot, sqrt } = Math, TAU = 2 * PI;
const clamp = (n, lo = 0, hi = 1) => min(hi, max(lo, Number.isFinite(n) ? n : lo)), mix = (a, b, t) => a + (b - a) * t, ramp = (a, b, v) => clamp((v - a) / (b - a));
// The same car sounds the same every time.
const seeded = n => () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const RATE = 44100, REF = 4200, MOTOR = 6000;
// Level in dB of engine orders .5, 1, 1.5 ... 15 of a six (order 3 = one per firing), on the throttle and off it.
const LOAD = [-11, -2, 0, -9, -3, 0, -13, -12, -10, -13, -11, -10, -19, -17, -12, -14, -18, -10, -22, -20, -16, -26, -25, -20, -28, -27, -18, -27, -27, -25];
const COAST = [-10, -1, -5, -9, -7, 0, -13, -13, -10, -17, -17, -11, -20, -19, -17, -19, -21, -16, -24, -23, -22, -26, -28, -25, -31, -29, -26, -30, -31, -28];
// The same car with another number of cylinders: orders move with the firing order.
export function orderLevel(T, order, cylinders) { const x = 6 * order / cylinders / .5 - 1, i = floor(x); if (x <= 0) return T[0] - 6 * -x; if (i >= T.length - 1) { const o = 6 * order / cylinders; return -24 - 1.15 * (o - 15) + (abs(o / 1.5 - round(o / 1.5)) < .01 ? 5 : 0); } return mix(T[i], T[i + 1], x - i); }

export function raceProfile(model, pf) {
  const maxRpm = pf.engine?.maxRpm || pf.motors?.[0]?.maxRpm || 7000, cylinders = pf.ev ? 0 : round(clamp(model.audio?.cylinders ?? model.cyl ?? 4, 2, 16));
  return { ev: !!pf.ev, cylinders, maxRpm, idleRpm: pf.engine?.idleRpm || 0, wheel: pf.vehicle.axles[1].wheelRadius };
}

// Loops of `cycles` engine cycles (two turns each). Three versions of the cycle drift
// in and out of each other, so no two firings are the same, as in a real exhaust.
export function raceCycle(cylinders, { coast = false, cycles = 128, random = seeded(cylinders * 7 + coast) } = {}) {
  const n = round(RATE * 120 / REF), out = new Float32Array(n * cycles), T = coast ? COAST : LOAD, base = [0, 1, 2].map(() => new Float32Array(n)), top = min(n / 5, 34 * cylinders / 3);
  for (let k = 1; k <= top; k++) { const order = k / 2, db = orderLevel(T, order, cylinders), main = k % cylinders === 0 || db > -6, a = 10 ** (db / 20), turn = k % cylinders === 0 ? 0 : random() * TAU;
    for (const b of base) { const ph = main ? turn + (random() - .5) * .5 : random() * TAU, q = a * (main ? 1 : .55 + .9 * random()); for (let i = 0; i < n; i++) b[i] += q * cos(TAU * k * i / n + ph); } }
  const drift = Array.from({ length: 3 }, () => Array.from({ length: cycles }, () => random())), force = Array.from({ length: cycles * cylinders }, () => 1 + (random() - .5) * (coast ? .5 : .28)); let sum = 0, low = 0;
  for (let i = 0; i < out.length; i++) { const t = i / n, c = floor(t), f = t - c, d = (c + 1) % cycles, s = f * f * (3 - 2 * f), w = drift.map(q => mix(q[c], q[d], s) + .05), all = hypot(...w), fire = t * cylinders, k = floor(fire), g = fire - k, push = mix(force[k], force[(k + 1) % force.length], g);
    low += ((random() * 2 - 1) - low) * .8; const gas = low * (coast ? 1.7 : 2.6) * exp(-g * 5) * (1 - exp(-g * 30)); // burnt gas rushing out after each firing
    const at = i % n, v = (base[0][at] * w[0] + base[1][at] * w[1] + base[2][at] * w[2]) / all * push + gas; out[i] = v; sum += v * v; }
  const k = .22 / sqrt(sum / out.length); for (let i = 0; i < out.length; i++) out[i] = clamp(out[i] * k, -1, 1); return out; }

// Electric race car: straight-cut reduction gears and inverter, no combustion.
export function motorCycle({ turns = 64, random = seeded(3) } = {}) { const n = round(RATE * 60 / MOTOR), out = new Float32Array(n * turns), W = [[2, .26], [4, .44], [8, .64], [8 + 3 / 64, .22], [9.25, .25], [16, .24], [24, .11], [32, .06]].map(([o, a]) => [o, a, random() * TAU]); for (let i = 0; i < out.length; i++) { let v = 0; for (const [o, a, p] of W) v += a * sin(TAU * o * i / n + p); out[i] = .17 * v; } return out; }

// Pitch of the gear whine. Gear: 1 and up forwards, -1 reverse (a short gear, like first), 0 none or electric.
export const gearPitch = gear => gear ? [1.5, 1.3, 1.15, 1.05, .97, .9][clamp(abs(gear) - 1, 0, 5)] ?? 1 : 1;

// What the driver does and what the car does → levels. state = what createSim returns.  Speeds in m/s, distance from camera to car in metres.  loose = the road itself is dirt 0..1 (no squeal, stones and soil under the floor), flood = wheels in standing water 0..1
export function raceMix(p, s, { throttle = 0, brake = 0, inside = false, distance = 6, loose = 0, flood = 0, snow = 0 } = {}) {
  const speed = abs(s.speed || 0), rpm = p.ev ? clamp(s.rpm, 0, p.maxRpm) : clamp(s.rpm, p.idleRpm, p.maxRpm * 1.03), n = clamp((rpm - p.idleRpm) / max(1, p.maxRpm - p.idleRpm)), pull = s.shiftPower ?? 1, load = clamp(abs(throttle)) * pull, near = 1 / (1 + .05 * max(0, distance - 5)), out = inside ? .8 : near;
  let use = 0, lock = 0, dirt = 0; for (const q of s.wheels || []) { if (!(q.N > 0)) continue; if (q.mu < .8) dirt = max(dirt, ramp(2, 14, speed)); else { use = max(use, q.use); if (q.brake > 0) lock = max(lock, q.use); } }
  dirt = max(dirt, loose * .62 * (1 - .65 * snow) * ramp(2, 22, speed)); const moving = ramp(3, 10, speed), slide = ramp(.98, 1.9, use) * moving, rub = clamp(brake) * ramp(1, 6, speed);
  return {
    // Ease through light throttle. During a torque cut, the coast loop also dips.
    on: p.ev ? ramp(.5, 6, speed) * (.055 + .21 * load) * (inside ? .36 : near) : (.065 + .39 * load) * (.55 + .75 * n) * out,
    off: p.ev ? 0 : (1 - load) * (.18 + .24 * n) * out * (.35 + .65 * pull),
    intake: p.ev ? 0 : load * (.018 + .055 * n) * (inside ? .55 : near), intakeHz: 310 + 820 * n,
    rate: p.ev ? max(.02, rpm / MOTOR) : rpm / REF, n, load,
    opening: (inside ? 1350 : 2000) + (inside ? 2800 : 5100) * (.12 + .22 * n + .66 * load * (.4 + .6 * n)),
    drive: p.ev ? 1 : .85 + 1.05 * load,
    gears: (inside ? .03 : .012 * near) * ramp(4, 30, speed) * (.45 + .55 * load), gearsHz: speed / p.wheel / TAU * 74,
    squeal: .22 * (1 - loose) * slide ** .8 * (inside ? .7 : near), squealHz: 690 + 330 * slide + 90 * ramp(8, 40, speed), scrub: .16 * max(ramp(.8, 1.25, use) * moving, .55 * ramp(.35, .95, lock) * rub, 1.5 * flood * ramp(3, 16, speed) * .3, .3 * loose * ramp(5, 30, speed)) * (inside ? .7 : near),
    pads: rub * (inside ? .55 : .75 * near) * (.55 + .45 * ramp(38, 6, speed)), padsHz: 245 + 390 * ramp(1, 48, speed) + 85 * rub,
    road: (inside ? .5 : near) * .3 * clamp(speed / 65) ** .78, roadHz: 150 + 240 * clamp(speed / 65), wind: (inside ? .42 : near * .8) * .24 * clamp((speed - 6) / 72) ** 1.4, windHz: 560 + 1200 * clamp((speed - 3) / 75),
    dirt: .4 * dirt * (inside ? .9 : near), scrape: .5 * clamp((s.bump || 0) * .9) * ramp(1.5, 8, speed) * (inside ? .9 : near),
  }; }

// Two bodies meeting: a deep thump, sheet metal folding (many small dull knocks, not one ringing note), plastic cracking, and glass on a big hit.  power 0..1
export function crash(power, random = Math.random) { const big = clamp(power), n = floor(RATE * mix(.34, 1.25, big)), out = new Float32Array(n), jit = a => 1 + (random() * 2 - 1) * a;
  const mode = (t0, hz, tau, a) => { const i0 = floor(t0 * RATE), m = min(n - i0, floor(tau * 7 * RATE)), w = TAU * hz / RATE, k = exp(-1 / tau / RATE); let e = a; for (let i = 0; i < m; i++) { out[i0 + i] += e * sin(w * i * (1 - .12 * min(1, i / RATE / tau))) * min(1, i / 40); e *= k; } };
  const hiss = (t0, tau, a, lo, hi) => { const i0 = floor(t0 * RATE), m = min(n - i0, floor(tau * 6 * RATE)), A = 1 - exp(-TAU * hi / RATE), B = 1 - exp(-TAU * lo / RATE), k = exp(-1 / tau / RATE); let x = 0, y = 0, e = a; for (let i = 0; i < m; i++) { x += ((random() * 2 - 1) - x) * A; y += (x - y) * B; out[i0 + i] += (x - y) * e * min(1, i / 25); e *= k; } };
  for (const [hz, tau, a] of [[58, .08, .5], [92, .07, .55], [148, .055, .6], [226, .04, .5], [335, .028, .35]]) mode(0, hz * jit(.1), tau * mix(.7, 1.5, big), a * mix(.45, 1, big));
  hiss(0, mix(.022, .06, big), mix(.9, 1.6, big), 60, 900);
  const folds = round(mix(9, 46, big)), span = mix(.09, .42, big); for (let i = 0; i < folds; i++) { const t = span * random() ** 1.9, a = mix(.30, .55, big) * (1 - .6 * t / span) * jit(.6); for (let k = 0; k < 4; k++) mode(t, mix(190, 1500, random() ** 1.7), mix(.007, .022, random()), a * mix(1, .35, k / 3)); hiss(t, mix(.004, .013, random()), a * 1.5, 350, 3200); }
  const cracks = round(mix(2, 12, big)); for (let i = 0; i < cracks; i++) hiss(.004 + span * .8 * random() ** 1.6, .003 * jit(.5), mix(.35, .6, big) * jit(.5), 1500, 7000);
  if (big > .5) for (let i = 0, m = round(34 * (big - .4)); i < m; i++) mode(.1 + (n / RATE - .16) * random() ** 1.4, mix(2600, 6400, random()), mix(.006, .02, random()), .035 * jit(.7));
  let peak = 0; for (let i = 0; i < n; i++) { out[i] = tanh(out[i] * 1.25) * min(1, (n - i) / 1500); peak = max(peak, abs(out[i])); } for (let i = 0; i < n; i++) out[i] *= .95 / peak; return out; }

// Unburnt fuel going off in the exhaust when the driver lifts, and the thump of a gear going in.
// Landing: the suspension runs out of travel and the whole body drops onto it. Low, short, with a dull rattle of the running gear. power 0..1
export function thump(power, random = Math.random) { const big = clamp(power), n = floor(RATE * mix(.22, .5, big)), out = new Float32Array(n), hz = mix(74, 52, big) * (.92 + .16 * random()), A = 1 - exp(-TAU * mix(260, 520, big) / RATE), B = 1 - exp(-TAU * 1900 / RATE); let x = 0, y = 0, peak = 0; const rattle = [0, 1, 2].map(i => [.03 + i * .045 + .03 * random(), 300 + 420 * random(), .5 - .12 * i]);
  for (let i = 0; i < n; i++) { const t = i / RATE, w = random() * 2 - 1; x += (w - x) * A; y += (w - y) * B; let v = exp(-t * mix(16, 9, big)) * sin(TAU * hz * t * (1 - t * .7)) * 1.1 + exp(-t * 26) * x * 3.2; for (const [at, f, k] of rattle) if (t > at) v += k * (.3 + .7 * big) * exp(-(t - at) * 55) * (y * .9 + .35 * sin(TAU * f * (t - at))); out[i] = v * min(1, i / 40) * min(1, (n - i) / 900); peak = max(peak, abs(out[i])); }
  for (let i = 0; i < n; i++) out[i] *= .9 / peak; return out; }
export function pop(kind, random = Math.random) { const long = kind === 'shift' ? .075 : .05, n = floor(RATE * long * 4), out = new Float32Array(n), hz = (kind === 'shift' ? 92 : 135) * (.8 + .5 * random()), A = 1 - exp(-TAU * (kind === 'shift' ? 900 : 2300) / RATE); let x = 0, peak = 0; for (let i = 0; i < n; i++) { const t = i / RATE, e = exp(-t / long * 2.2) * min(1, i / 18); x += ((random() * 2 - 1) - x) * A; out[i] = e * (x * 1.9 + .7 * sin(TAU * hz * t * (1 - t * 2))); peak = max(peak, abs(out[i])); } for (let i = 0; i < n; i++) out[i] *= .9 / peak; return out; }
