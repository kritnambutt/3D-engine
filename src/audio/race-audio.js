// Sound of a race: your car, the cars around you, tyres, brakes and crashes.
//   const sound = createRaceAudio(); sound.setCar(model, pf); sound.setRivals([{ model, pf }]);
//   sound.wake() in a click · every frame: sound.update(state, { throttle, brake, inside, distance, ear, others, loose, flood, and what ground-audio.js takes: rain, wet, mud, stones, leaf, snow, ice, push, wind, pelt, wiper. pitch = your car is heard higher or lower (a camera it drives past), slow = everything is (slow motion) }) · sound.hit(speed, { near, pan }) · landings (state.thud) are heard on their own
import { createPlayer } from './drive-audio.js';
import { createGroundGraph, groundMix } from './ground-audio.js';
import { RATE, crash, gearPitch, motorCycle, pop, raceCycle, raceMix, raceProfile, thump } from './race-mix.js';
const { PI, min, max, abs, floor, random, hypot, sin, cos, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));

export function createRaceGraph(ctx, output) {
  const soft = (p, v, t, k = .03) => { if (Number.isFinite(v)) p.setTargetAtTime(v, t, k); }, gain = (dest, v = 0) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; };
  const filter = (type, hz, q, dest, db) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; if (db !== undefined) f.gain.value = db; f.connect(dest); return f; };
  const buffer = (d, c = 1) => { const b = ctx.createBuffer(c, d.length, RATE); b.copyToChannel(d, 0); return b; }, loop = (b, dest, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; if (dest) s.connect(dest); s.start(0, random() * b.duration); return s; };
  // Everything meets in one compressor, so a crash next to a screaming engine does not distort.
  const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -13; glue.knee.value = 9; glue.ratio.value = 5; glue.attack.value = .004; glue.release.value = .16; const roof = ctx.createDynamicsCompressor(); roof.threshold.value = -5; roof.knee.value = 0; roof.ratio.value = 20; roof.attack.value = .001; roof.release.value = .08; glue.connect(gain(roof, .72)); roof.connect(output); const ground = createGroundGraph(ctx, roof); // past the first compressor, so a gear change does not make the rain breathe
  const curve = new Float32Array(1025); for (let i = 0; i < curve.length; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(1.9 * x + .22) - Math.tanh(.22); }

  // Loops are shared by every car with the same number of cylinders.
  const made = new Map(), cycle = (n, coast) => { const k = n + (coast ? 'c' : 'l'); if (!made.has(k)) made.set(k, buffer(n ? raceCycle(n, { coast }) : motorCycle())); return made.get(k); };

  // ---------- your car ----------
  const view = filter('highshelf', 2600, .7, glue, -2), throat = filter('lowpass', 4000, .3, view), ring = filter('peaking', 215, .8, filter('peaking', 1050, 1, filter('highpass', 48, .6, throat), 2), 4), rasp = ctx.createWaveShaper(); rasp.curve = curve; rasp.oversample = '2x'; rasp.connect(ring); const push = gain(rasp, 1);
  const mesh = ctx.createOscillator(), meshVol = gain(filter('bandpass', 1800, .5, glue)); mesh.type = 'sawtooth'; mesh.connect(meshVol); mesh.start();
  let engine = null;
  function setCar(p) { const t = ctx.currentTime; if (engine) { for (const v of engine.V) { soft(v.g.gain, 0, t, .015); v.s.stop(t + .15); } } const on = gain(push), V = [{ g: on, s: loop(cycle(p.cylinders, false), on) }]; if (p.cylinders) { const off = gain(push); V.push({ g: off, s: loop(cycle(p.cylinders, true), off) }); } engine = { p, V, gear: 0, load: 0, blip: 0, next: 0 }; }

  // ---------- noise: tyres, brakes, wind, dirt, scraping ----------
  const hush = new Float32Array(RATE * 5); for (let i = 0; i < hush.length; i++) hush[i] = random() * 2 - 1; const rush = ctx.createGain(), band = (hz, q, dest = glue) => { const g = gain(dest), f = filter('bandpass', hz, q, g); rush.connect(f); return { gain: g.gain, hz: f.frequency }; };
  rush.gain.value = 3.6; loop(buffer(hush), rush); const road = band(180, 1.05), wind = band(650, .74), dirt = band(105, .8), scrub = band(520, .9), pads = band(430, 1.1), thin = band(2100, 9), intake = band(310, .85);
  // Tyre squeal: two unsteady notes, roughened by noise, through the tyre's own resonance.
  const wander = new Float32Array(RATE * 2); { let v = 0, u = 0; for (let i = 0; i < wander.length; i++) { u += ((random() * 2 - 1) - u) * .006; v = u * 9; wander[i] = clamp(v, -1, 1) * min(1, i / 900, (wander.length - i) / 900); } }
  const shake = loop(buffer(wander)), cry = gain(glue), body = filter('bandpass', 900, 1.6, cry), notes = [1, 1.46].map((k, i) => { const o = ctx.createOscillator(), g = gain(body, i ? .4 : .7), depth = gain(o.frequency, 95 * k); o.type = 'sawtooth'; o.frequency.value = 780 * k; shake.connect(depth); o.connect(g); o.start(); return { k, hz: o.frequency }; }); const breath = band(1000, 2.2, body);
  breath.gain.value = .45;
  // Metal on a rail or another car: noise through a few dull panel resonances.
  const grind = [[310, 3], [740, 5], [1420, 6], [2350, 7]].map(([hz, q], i) => ({ ...band(hz, q), k: [1, .9, .6, .3][i] }));

  // ---------- one-off sounds ----------
  const pick = a => a[floor(random() * a.length)], crashes = [.12, .35, .65, 1].map(p => [0, 1, 2].map(() => buffer(crash(p)))), pops = [0, 1, 2, 3].map(() => buffer(pop('lift'))), clunks = [0, 1].map(() => buffer(pop('shift'))), thumps = [.15, .5, 1].map(p => [0, 1, 2].map(() => buffer(thump(p))));
  function shot(b, level, { at = ctx.currentTime, rate = 1, pan = 0, hz = 12000 } = {}) { if (level < .004) return; const s = ctx.createBufferSource(), p = ctx.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; p.pan.value = clamp(pan, -1, 1); p.connect(glue); s.connect(filter('lowpass', hz, .4, gain(p, level))); s.start(at); s.onended = () => p.disconnect(); }
  let struck = -9; // speed of the impact in m/s. A long push gives many small hits: play the first and let the scraping loop carry the rest
  function hit(speed, { near = 1, pan = 0, at = ctx.currentTime } = {}) { const p = clamp((speed - .5) / 11), gap = at - struck; if (gap < .07 || gap < .4 && p < .12) return; struck = at; shot(pick(crashes[p < .1 ? 0 : p < .32 ? 1 : p < .66 ? 2 : 3]), (.22 + .95 * p ** .6) * near, { at, rate: .9 + .22 * random(), pan, hz: 1800 + 12000 * near * near }); }

  let landed = -9; // speed in m/s at which the bump stops were hit
  function land(speed, { out = 1, at = ctx.currentTime } = {}) { const p = clamp((speed - .8) / 4.5); if (!p || at - landed < (p > .4 ? .12 : .22)) return; landed = at; shot(pick(thumps[p < .3 ? 0 : p < .7 ? 1 : 2]), (.16 + .95 * p ** .7) * (.75 + .25 * out), { at, rate: .92 + .16 * random() }); }
  function update(m, t = ctx.currentTime, dt = 1 / 60) {
    if (engine) {
      const [on, off] = engine.V, up = m.gear - engine.gear;
      if (engine.gear > 0 && m.gear > 0 && up) {
        const level = up > 0 ? .1 + .16 * engine.load : .08 + .09 * m.n;
        shot(pick(clunks), level * m.out, { at: t + .025, rate: .9 + .04 * m.gear, hz: 1750 });
        if (up < 0) engine.blip = t + .13;
        else if (engine.load > .65 && m.n > .48) shot(pick(pops), .14 * m.out, { at: t + .015, hz: 2200 });
      } else if (!up && m.gear > 0 && engine.load > .45 && m.load <= .45 && m.n > .65 && t > engine.next) {
        shot(pick(pops), .13 * m.out, { at: t, rate: .85 + .25 * random(), hz: 1900 });
        engine.next = t + .4;
      }
      engine.gear = m.gear; engine.load = m.load;
      const blip = .42 * clamp((engine.blip - t) / .13);
      soft(on.g.gain, m.on + blip * .5 * m.out, t, .018); soft(on.s.playbackRate, m.rate, t, .03);
      if (off) { soft(off.g.gain, m.off, t, .03); soft(off.s.playbackRate, m.rate, t, .03); }
      soft(push.gain, m.drive, t); soft(throat.frequency, m.opening + blip * 3000, t);
    }
    soft(intake.gain, m.intake, t, .04); soft(intake.hz, m.intakeHz, t, .04);
    soft(mesh.frequency, max(20, m.gearsHz * gearPitch(m.gear)), t); soft(meshVol.gain, m.gears, t, .06);
    soft(road.gain, m.road, t, .08); soft(road.hz, m.roadHz, t, .08); soft(wind.gain, m.wind, t, .08); soft(wind.hz, m.windHz, t, .08); soft(dirt.gain, m.dirt, t, .05); soft(scrub.gain, m.scrub, t, .05); soft(pads.gain, m.pads * .18, t, .05); soft(pads.hz, m.padsHz, t, .05);
    soft(thin.gain, m.pads * .06, t, .08); soft(thin.hz, 1500 + 1.6 * m.padsHz, t, .08);
    soft(cry.gain, m.squeal, t, .05); soft(body.frequency, m.squealHz * 1.15, t, .06); for (const o of notes) soft(o.hz, m.squealHz * o.k, t, .06); for (const g of grind) soft(g.gain, m.scrape * g.k, t, .03);
  }

  // ---------- the cars around you ----------
  let rivals = []; function setRivals(list) { const t = ctx.currentTime; for (const r of rivals) { soft(r.g.gain, 0, t, .02); r.s.stop(t + .2); } rivals = list.map(p => { const pan = ctx.createStereoPanner(); pan.connect(glue); const g = gain(pan), f = filter('lowpass', 3000, .3, g); return { p, g, f, pan, s: loop(cycle(p.cylinders, false), f) }; }); }
  // others[i] = { state, throttle, x, z, vx, vz } in the same order   ear = { x, z, yaw, vx, vz }: the camera
  function around(others, ear, t = ctx.currentTime, slow = 1) { rivals.forEach((r, i) => { const o = others[i]; if (!o) return; const dx = o.x - ear.x, dz = o.z - ear.z, d = max(1, hypot(dx, dz)), close = -((o.vx - ear.vx) * dx + (o.vz - ear.vz) * dz) / d, m = raceMix(r.p, o.state, { throttle: o.throttle, distance: 5 }), side = -(dx * cos(ear.yaw) - dz * sin(ear.yaw)) / d;
    const far = 1 / (1 + (d / 9) ** 1.35); soft(r.g.gain, d > 220 ? 0 : (m.on + m.off * .8) * far, t, .05); soft(r.f.frequency, clamp(m.opening * 1.1 * (.25 + .75 * far), 500, 9000), t, .06); soft(r.s.playbackRate, max(.02, m.rate * slow * 340 / (340 - clamp(close, -90, 90))), t, .03); soft(r.pan.pan, side * clamp(d / 6) * .85, t, .05); }); }
  return { setCar, setRivals, update, around, hit, land, ground };
}

export function createRaceAudio(options) {
  const player = createPlayer(createRaceGraph, { level: .9, ...options }); let mine = null, field = [], bump = 0, thud = 0, water = 0;
  const fit = () => player.set(g => { if (mine) g.setCar(mine); g.setRivals(field); });
  // state: from createSim   control: { throttle, brake, inside, distance, ear, others }
  function update(state, control = {}) { const g = player.live; if (!g || !mine) return; const m = raceMix(mine, state, control), v = state.bump || 0, { slow = 1, pitch = 1 } = control, k = slow * pitch; m.rate *= k; m.gearsHz *= k; m.squealHz *= k; g.update({ ...m, gear: mine.ev ? 0 : state.gear, out: control.inside ? .8 : 1 }); g.ground.update(groundMix(state, { stones: control.loose, ...control })); const deep = control.flood || 0, fast = abs(state.speed || 0); /* only the moment of driving in, not the time spent in it */ if (deep > water + .12 && fast > 2.5) g.ground.splash((.3 + .7 * min(1, (deep - water) * 1.6)) * min(1, fast / 21), { inside: control.inside }); water = deep > water ? deep : max(deep, water - .04); if (control.others) g.around(control.others, control.ear, undefined, slow); if (v > bump + .6) g.hit(v, {}); bump = v; const w = state.thud || 0; if (w > thud + .5) g.land(w, { out: control.inside ? 1.3 : 1 }); thud = w; }
  const { wake, pause, enable, duck, dispose } = player;
  return { wake, pause, enable, duck, dispose, update, setCar(model, pf) { mine = raceProfile(model, pf); fit(); }, setRivals(list) { field = list.map(({ model, pf }) => raceProfile(model, pf)); fit(); }, hit: (speed, o) => player.live?.hit(speed, o), get ready() { return player.ready; }, get running() { return player.running; } };
}
