import { referenceRpm } from './engine-pulses.js';
// Representative voicings. A new car inherits one from its platform, with an
// optional model.audio.kind / model.audio.cylinders for atypical engines.
const voices = {
  car:   { level: .18, bass: .31, edge: .32, opening: 900,  tyres: .88, air: .90 },
  truck: { level: .23, bass: .65, edge: .43, opening: 760,  tyres: 1.1, air: 1.08 },
  sport: { level: .28, bass: .78, edge: .46, opening: 1290, tyres: 1,   air: .93 },
  electric: { tyres: .78, air: .78 },
};
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));
export function audioProfile(model, pf) {
  const maxRpm = pf.engine?.maxRpm || pf.motors?.[0]?.maxRpm || 7000;
  const custom = model.audio?.kind;
  const truck = model.type === 'pickup' || pf.ladder || maxRpm <= 4800;
  const sport = model.type === 'race' || pf.power.kw / pf.vehicle.mass > .135 ||
    (model.type === 'fast' && pf.power.kw >= 250);
  const kind = pf.ev ? 'electric' : ['sport', 'truck', 'car'].includes(custom) ? custom :
    truck ? 'truck' : sport ? 'sport' : 'car';
  const cylinders = model.audio?.cylinders ?? model.cyl ?? (kind === 'sport' ? 6 : 4);
  return {
    ...voices[kind], kind, maxRpm, idleRpm: pf.engine?.idleRpm || 0,
    cylinders: pf.ev ? 0 : Math.round(clamp(cylinders, 2, 16)),
  };
}

// speed in m/s, distance from camera to car in metres. Keep tyre/air noise
// independent of RPM so the sense of motion survives coasting and gear changes.
export function driveMix(p, s, throttle = 0, inside = false, distance = 8) {
  const ev = p.kind === 'electric', speed = Math.abs(s.speed || 0);
  const rpm = clamp(s.rpm, p.idleRpm, p.maxRpm);
  const n = (rpm - p.idleRpm) / Math.max(1, p.maxRpm - p.idleRpm);
  const load = clamp(Math.abs(throttle)) * (s.shiftPower ?? 1);
  const rolling = clamp(speed / 65), air = clamp((speed - 3) / 75);
  const near = 1 / (1 + .066 * Math.max(0, distance - 4));
  const outside = .24 + .76 * near;
  const motion = inside ? (ev ? 0 : .34) : near;
  const engine = ev ? 0 : p.level * (.23 + .36 * n + load * (.35 + .35 * n)) * (inside ? .55 : near);
  return {
    engine, rate: rpm / referenceRpm,
    opening: ev ? 0 : 310 + p.opening * (.52 * n + load * (.32 + .48 * n)),
    intake: engine * (.09 + .21 * load + .10 * n),
    motor: ev ? .21 * clamp(speed / 3) * (.32 + .68 * load) * (inside ? .28 : near) : 0,
    motorRate: .64 + n * 1.22, motorHz: 120 + 460 * n,
    road: motion * p.tyres * .43 * rolling ** .78,
    wind: motion * p.air * .25 * air ** 1.48,
    roadHz: 155 + 245 * rolling, windHz: 540 + 1190 * air,
    cutoff: inside ? (ev ? 1050 : 1450) : 6200 * outside,
  };
}
