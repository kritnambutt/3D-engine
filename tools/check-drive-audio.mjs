import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models.js';
import { platform } from '../src/vehicles/chassis.js';
import { createSim } from '../src/vehicles/physics.js';
import { audioProfile, driveMix } from '../src/audio/drive-mix.js';
import { enginePulses, referenceRpm } from '../src/audio/engine-pulses.js';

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
console.log(`${Object.keys(MODELS).length} cars: firing orders, gear changes, speed, EV, cabin, distance and bounds OK`);
