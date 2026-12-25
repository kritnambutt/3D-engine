// Sample gain/rate targets, independent of Web Audio and vehicle physics.
// These are representative sound classes, not recordings of individual models.
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : lo));
export function audioProfile(model, pf) {
  const kind = pf.ev ? 'electric' : model.type === 'pickup' || model.type === 'van' || pf.ladder ? 'truck' :
    model.type === 'race' || model.type === 'fast' || pf.power.kw / pf.vehicle.mass > .135 ? 'sport' : 'car';
  return { kind, maxRpm: pf.engine?.maxRpm || pf.motors?.[0]?.maxRpm || 7000, idleRpm: pf.engine?.idleRpm || 0 };
}
export function driveMix(p, s, throttle = 0, inside = false) {
  const speed = Math.abs(s.speed || 0), load = clamp(Math.abs(throttle)), n = clamp((s.rpm - p.idleRpm) / Math.max(1, p.maxRpm - p.idleRpm));
  const ev = p.kind === 'electric', sport = p.kind === 'sport', truck = p.kind === 'truck';
  const gain = ev ? 0 : (sport ? .23 : truck ? .14 : .13) * (.28 + n * .55 + load * .75);
  const band = n * 3, pitch = sport ? 1.09 : truck ? .76 : .91;
  const engine = [0, 1, 2, 3].map(i => ({
    gain: gain * Math.max(0, 1 - Math.abs(band - i)),
    rate: clamp(pitch * (1 + (band - i) * .30), .4, 2.5),
  }));
  const rolling = clamp(speed / 48), air = clamp((speed - 4) / 55);
  return {
    engine, motor: { gain: ev ? .11 * clamp(speed / 3) * (.35 + .65 * load) * (.65 + .35 * n) : 0, rate: .68 + n * 1.45 },
    // Keep the accepted EV whine; the generic repeating surface loops distract.
    road: { gain: ev ? 0 : .36 * rolling ** .75, rate: .72 + rolling * .65 },
    wind: { gain: ev ? 0 : .34 * air ** 1.5, rate: .85 + air * .4 },
    cutoff: inside ? 2400 : 10000,
  };
}
