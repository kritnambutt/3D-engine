import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models.js';
import { platform } from '../src/vehicles/chassis.js';
import { createSim } from '../src/vehicles/physics.js';
import { audioProfile, driveMix } from '../src/audio/drive-mix.js';
import { enginePulses, referenceRpm } from '../src/audio/engine-pulses.js';
import { RATE, crash, gearPitch, raceMix, raceProfile } from '../src/audio/race-mix.js';
import { TEXTURES, groundMix, splash } from '../src/audio/ground-audio.js';

// Every gear needs a pitch: reverse (-1) once gave NaN, which stopped the whole game.
for (let g = -1; g <= 10; g++) assert(gearPitch(g) > 0, `gear ${g}`);
assert.equal(gearPitch(-1), gearPitch(1));

const setup = id => audioProfile(MODELS[id], platform(MODELS[id]));
const car = setup('honda-city'), sport = setup('porsche-718'), ev = setup('tesla-y'), truck = setup('toyota-hilux');
assert.equal(car.kind, 'car');
assert.equal(sport.kind, 'sport');
assert.equal(truck.kind, 'truck');
assert.equal(ev.kind, 'electric');
assert.equal(setup('riddara-rd6').kind, 'electric');
assert.equal(setup('toyota-gr').cylinders, 3);
assert.equal(sport.cylinders, 6);
assert(truck.bass > car.bass && sport.opening > car.opening);
const custom = { audio: { kind: 'sport', cylinders: 8 } };
const future = audioProfile(custom, platform(MODELS['honda-city']));
assert.equal(future.kind, 'sport');
assert.equal(future.cylinders, 8);
assert.equal(audioProfile(custom, platform(MODELS['tesla-y'])).kind, 'electric');

// The pitch follows the crank continuously, including during a real upshift.
const sim = createSim(platform(MODELS['porsche-718']));
let shifted = false;
for (let i = 0; i < 500; i++) {
  const s = sim.step(1 / 60, { throttle: 1 });
  const m = driveMix(sport, s, 1);
  assert.equal(m.rate, Math.min(s.rpm, sport.maxRpm) / referenceRpm);
  if (s.shiftPower < 1) {
    shifted = true;
    const full = driveMix(sport, { ...s, shiftPower: 1 }, 1);
    assert(m.engine < full.engine && m.opening < full.opening);
    assert.equal(m.wind, full.wind);
    assert.equal(m.road, full.road);
  }
}
assert(shifted);
assert.equal(sim.reset().shiftPower, 1);
for (const p of [car, sport, truck, setup('porsche-917'), setup('toyota-gr')]) {
  const samples = enginePulses(p, () => .5);
  assert(samples.every(x => Number.isFinite(x) && Math.abs(x) <= 1));
  assert(Math.abs(samples.at(-1) - samples[0]) < .1, 'seam at buffer wrap');
  // Count the dominant firing order in one four-stroke cycle.
  const length = 24000 * 120 / referenceRpm;
  const energy = Array.from({ length: 20 }, (_, k) => {
    let re = 0, im = 0;
    for (let i = 0; i < length; i++) {
      const a = 2 * Math.PI * i * k / length;
      re += samples[i] * Math.cos(a);
      im += samples[i] * Math.sin(a);
    }
    return Math.hypot(re, im);
  });
  assert.equal(energy.indexOf(Math.max(...energy)), p.cylinders);
}

for (const model of Object.values(MODELS)) {
  const p = setup(model.id), electric = p.kind === 'electric';
  const stop = driveMix(p, { speed: 0, rpm: p.idleRpm });
  assert.equal(stop.engine > 0, !electric);
  assert.equal(stop.road + stop.motor + stop.wind, 0);
  const state = { speed: 40, rpm: p.maxRpm * .8 };
  const near = driveMix(p, state, 1, false, 4), far = driveMix(p, state, 1, false, 18);
  const cabin = driveMix(p, state, 1, true), coast = driveMix(p, state, 0, false, 4);
  const slow = driveMix(p, { speed: 10, rpm: p.maxRpm * .25 }, 1, false, 4);
  assert(near.cutoff > far.cutoff && near.cutoff > cabin.cutoff, model.id);
  assert(near.wind > slow.wind && near.road > slow.road, model.id);
  const drive = electric ? 'motor' : 'engine';
  assert(near[drive] > coast[drive] && near[drive] > far[drive] && near[drive] > cabin[drive], model.id);
  assert(near.road > far.road && near.wind > far.wind, model.id);
  if (electric) {
    assert.equal(cabin.road + cabin.wind, 0);
    assert(near.motorRate > slow.motorRate && near.motorHz > slow.motorHz);
  }
  for (const speed of [-5, 0, 5, 30, 90]) for (const rpm of [0, 1000, 4000, 12000, 30000]) {
    const m = driveMix(p, { speed, rpm }, speed < 0 ? -1 : 1);
    assert(Object.values(m).every(x => Number.isFinite(x) && x >= 0), model.id);
    assert(Math.max(m.engine, m.intake, m.motor, m.road, m.wind) <= 1, model.id);
    if (electric) assert.equal(m.engine + m.intake, 0, model.id);
    else assert.equal(m.motor, 0, model.id);
  }
}
// Race sound: every car in every state gives finite levels, louder on the throttle than off it, and only the brakes make brake noise.
for (const model of Object.values(MODELS)) {
  const pf = platform(model), p = raceProfile(model, pf), wheels = Array.from({ length: 4 }, () => ({ use: .4, slip: 0, angle: 0 }));
  const state = { speed: 35, v: 35, rpm: p.maxRpm * .8, gear: 3, slide: 0, wheels, bump: 0 };
  const push = raceMix(p, state, { throttle: 1 }), lift = raceMix(p, state, {}), stop = raceMix(p, state, { brake: 1 });
  assert(push.on > lift.on && push.opening > lift.opening, model.id);
  assert(stop.pads > 0 && push.pads === 0, model.id);
  assert.equal(raceMix(p, { ...state, speed: 0 }, { brake: 1 }).pads, 0);
  assert(stop.padsHz > raceMix(p, { ...state, speed: 8 }, { brake: 1 }).padsHz);
  assert(Math.abs(raceMix(p, state, { throttle: .021 }).on - raceMix(p, state, { throttle: .019 }).on) < .005);
  assert.equal(lift.intake, 0);
  if (p.ev) {
    assert.equal(push.intake, 0);
    assert(raceMix(p, state, { throttle: 1, inside: true }).on < .5 * push.on);
  } else {
    const shift = raceMix(p, { ...state, shiftPower: .25 }, { throttle: 1 });
    assert(push.intake > shift.intake && shift.on + shift.off < push.on);
  }
  for (const speed of [0, 5, 30, 90]) for (const rpm of [0, 1000, 9000, 20000]) for (const use of [0, 1, 3])
    for (const x of Object.values(raceMix(p, { ...state, speed, v: speed, rpm, wheels: wheels.map(w => ({ ...w, use })) }, { throttle: 1, brake: 1, inside: true }))) assert(Number.isFinite(x) && x >= 0, model.id);
}
// A crash is a heavy body folding, not a tin can: little of its energy may sit above 1.2 kHz.
for (const power of [.12, .35, .65, 1]) {
  const x = crash(power), k = 1 - Math.exp(-2 * Math.PI * 1200 / RATE); let low = 0, high = 0, all = 0;
  for (const v of x) { low += k * (v - low); high += (v - low) ** 2; all += v * v; }
  assert(high / all < .35, `crash ${power}: ${(high / all).toFixed(2)}`);
}
// Weather and ground: every loop joins its own end, stays in range, and keeps its colour (mud dull, leaves and rain bright).
const bright = {}; for (const [name, make] of Object.entries(TEXTURES)) {
  const x = make(), k = 1 - Math.exp(-2 * Math.PI * 1200 / RATE); let low = 0, high = 0, all = 0, peak = 0, step = 0;
  x.forEach((v, i) => { low += k * (v - low); high += (v - low) ** 2; all += v * v; peak = Math.max(peak, Math.abs(v)); step = Math.max(step, Math.abs(v - x[(i + 1) % x.length])); });
  assert(peak <= 1.25 && all > 0 && Math.abs(x[0] - x.at(-1)) <= step, name); bright[name] = high / all;
}
assert(bright.mud < .2 && bright.roof < .3 && bright.leaf > .6 && bright.air > .6 && bright.snow < bright.ice && bright.ice > .6, JSON.stringify(bright));
for (const p of [.1, .5, 1]) assert(splash(p).every(v => Math.abs(v) <= 1), 'splash');
{ const wheels = (N = 4000) => Array.from({ length: 4 }, () => ({ N, use: .5 })), s = { speed: 20, wheels: wheels() }, all = { rain: 1, wet: 1, mud: 1, stones: 1, leaf: 1, snow: 1, ice: .5, push: 1, flood: 1, wind: 2, pelt: 1, wiper: 1 };
  for (const speed of [-6, 0, .5, 12, 90]) for (const inside of [false, true]) for (const x of Object.values(groundMix({ ...s, speed }, { ...all, inside }))) assert(Number.isFinite(x) && x >= 0, 'ground levels');
  const { muffle, mudRate, stonesRate, leafRate, snowRate, iceRate, sprayHz, ...quiet } = groundMix(s); assert(Object.values(quiet).every(v => v === 0), 'a dry road adds nothing');
  const up = groundMix({ speed: 20, wheels: wheels(0) }, { ...all, push: 0 }); assert(up.mud + up.stones + up.spray + up.wash + up.snow + up.ice === 0, 'wheels in the air are silent');
  const packed = groundMix(s, { snow: 1 }), bare = groundMix(s, { snow: 1, ice: 1 }); assert(packed.snow > .1 && packed.ice === 0 && bare.ice > .05 && bare.snow < packed.snow * .3, 'packed snow crunches, bare ice ticks'); assert(groundMix(s, { push: 1 }).wash > .1, 'ploughing a bank is heard');
  assert(groundMix(s, { rain: 1, inside: true }).roof > groundMix(s, { rain: 1 }).roof, 'rain drums on the roof when you sit under it'); assert.equal(groundMix(s, { wet: 1 }).air, 0, 'no rain in a tunnel'); }
console.log(`${Object.keys(MODELS).length} cars: firing orders, gear changes, speed, EV, cabin, distance and bounds, race sound, crashes, rain, mud, leaves, snow and ice OK`);
