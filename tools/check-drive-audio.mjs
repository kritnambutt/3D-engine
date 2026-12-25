import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models.js';
import { platform } from '../src/vehicles/chassis.js';
import { audioProfile, driveMix } from '../src/audio/drive-mix.js';
const setup = id => audioProfile(MODELS[id], platform(MODELS[id]));
const car = setup('honda-city'), sport = setup('porsche-911'), ev = setup('tesla-y'), truck = setup('toyota-hilux');
const mix = (p, speed, rpm, throttle = 0, inside = false) => driveMix(p, {speed, rpm, gear: 1, v: speed}, throttle, inside);
const engine = m => m.engine.reduce((sum, x) => sum + x.gain, 0);
const idle = mix(car, 0, 800), stopped = mix(ev, 0, 0), cruise = mix(car, 20, 2500), fast = mix(car, 45, 5200, 1), sports = mix(sport, 45, 6500, 1), electric = mix(ev, 45, 9000, 1);
assert.equal(car.kind, 'car'); assert.equal(sport.kind, 'sport'); assert.equal(truck.kind, 'truck'); assert.equal(ev.kind, 'electric');
assert(engine(idle) > 0); assert.equal(stopped.motor.gain, 0); assert.equal(stopped.road.gain, 0); assert.equal(stopped.wind.gain, 0);
assert(engine(fast) > engine(cruise)); assert(engine(sports) > engine(fast)); assert.equal(engine(electric), 0); assert(electric.motor.gain > 0 && electric.motor.gain < engine(sports));
assert.equal(electric.road.gain, 0, 'EV must not play the repeating road loop'); assert.equal(electric.wind.gain, 0, 'EV must not play the background wind loop'); assert(fast.road.gain > cruise.road.gain); assert(fast.wind.gain > cruise.wind.gain);
assert(mix(ev, 40, 11000, 1).motor.rate > mix(ev, 10, 2500, 1).motor.rate);
assert(engine(mix(sport, 30, 6500, 1)) > engine(mix(sport, 30, 6500, 0)));
assert(mix(car, 45, 5200, 1, true).cutoff < fast.cutoff);
assert.equal(engine(mix(ev, 45, 9000)), 0);
for(const model of Object.values(MODELS)) {
  const p = audioProfile(model, platform(model));
  for(const speed of [0, 5, 30, 90]) for(const rpm of [0, 1000, 4000, 12000, 30000]) {
    const m = mix(p,speed,rpm,1);
    for(const ch of [...m.engine,m.motor,m.road,m.wind]) { assert(Number.isFinite(ch.gain) && ch.gain >= 0 && ch.gain <= 1, model.id); assert(Number.isFinite(ch.rate) && ch.rate >= .4 && ch.rate <= 2.5, model.id); }
    assert(m.engine.filter(x=>x.gain>0).length<=2, model.id);
    if(p.kind === 'electric') { assert.equal(engine(m),0,model.id); assert.equal(m.road.gain,0,model.id); assert.equal(m.wind.gain,0,model.id); if(speed > 0) assert(m.motor.gain > 0, model.id); } else assert.equal(m.motor.gain,0,model.id);
  }
}
console.log(`${Object.keys(MODELS).length} cars: drive audio profiles, RPM crossfade, load, EV motor-only, cabin and bounds OK`);
