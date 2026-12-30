import { audioProfile, driveMix } from './drive-mix.js';
import { enginePulses, referenceRpm } from './engine-pulses.js';
import motor from './samples/motor.wav';

const smooth = (param, value, time, seconds = .075) => param.setTargetAtTime(value, time, seconds);

// A single Web Audio graph for the player. Only the combustion source changes
// on a car swap. All continuous changes are scheduled on the audio clock.
export async function createDriveGraph(ctx, output) {
  const bytes = Uint8Array.from(atob(motor.slice(motor.indexOf(',') + 1)), c => c.charCodeAt(0));
  const motorBuffer = await ctx.decodeAudioData(bytes.buffer);
  function filter(type, hz, q, dest) {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    f.connect(dest);
    return f;
  }
  function volume(dest) {
    const node = ctx.createGain();
    node.gain.value = 0; node.connect(dest);
    return node;
  }
  function loop(buffer, dest) {
    const node = ctx.createBufferSource();
    node.buffer = buffer; node.loop = true;
    if (dest) node.connect(dest);
    node.start();
    return node;
  }

  const view = filter('lowpass', 6000, -3, output);
  const body = filter('highshelf', 340, 0, view);
  body.gain.value = -5;
  const exhaust = filter('lowpass', 400, -3, filter('highpass', 31, -3, body));
  const electric = volume(filter('lowpass', 1450, -4, view));
  const rotor = loop(motorBuffer, electric);
  const hum = ctx.createOscillator(), tone = volume(electric);
  tone.gain.value = .045;
  hum.connect(tone); hum.start();

  // Filter unpatterned stereo noise instead of speeding up short recordings.
  // The tyres roll in the low mids and the wind opens up at higher speeds.
  const noise = ctx.createBuffer(2, 24000 * 6, 24000);
  for (let c = 0; c < noise.numberOfChannels; c++) {
    const data = noise.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
  }
  const rush = loop(noise);
  function texture(hz, q) {
    const gain = volume(view), band = filter('bandpass', hz, q, gain);
    rush.connect(band);
    return { gain: gain.gain, hz: band.frequency };
  }
  const road = texture(180, 1.05), wind = texture(650, .74), intake = texture(480, 1.3);
  let engine;
  function setCar(profile) {
    if (engine) {
      smooth(engine.gain, 0, ctx.currentTime, .018);
      engine.source.stop(ctx.currentTime + .15);
      engine = null;
    }
    if (!profile.cylinders) return;
    const samples = enginePulses(profile);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(samples, 0);
    const level = volume(exhaust), source = loop(buffer, level);
    source.playbackRate.value = profile.idleRpm / referenceRpm;
    engine = { source, gain: level.gain };
  }
  function update(m, time = ctx.currentTime) {
    if (engine) {
      smooth(engine.gain, m.engine, time, .052);
      smooth(engine.source.playbackRate, m.rate, time, .043);
      smooth(exhaust.frequency, m.opening, time);
    }
    smooth(intake.gain, m.intake, time);
    smooth(intake.hz, 230 + m.opening * .48, time);
    smooth(electric.gain, m.motor, time);
    smooth(rotor.playbackRate, m.motorRate, time, .055);
    smooth(hum.frequency, m.motorHz, time, .055);
    smooth(road.gain, m.road, time);
    smooth(road.hz, m.roadHz, time);
    smooth(wind.gain, m.wind, time);
    smooth(wind.hz, m.windHz, time);
    smooth(view.frequency, m.cutoff, time);
  }
  return { setCar, update };
}

// Shared player: opens the sound card on a user gesture, fades in and out, and
// runs `build(ctx, output)` once. `set(fn)` calls fn(graph) now or when ready.
export function createPlayer(build, { level = .82, output } = {}) {
  let ctx, graph, master, setup, pending, enabled = true, active = false, failed = false, part = 1;
  const gate = () => { if (master) smooth(master.gain, enabled && active ? level * part : 0, ctx.currentTime, .035); };
  // Step back while someone speaks: 0 = as loud as usual, 1 = silent.
  function duck(k) { part = 1 - Math.max(0, Math.min(1, k)); gate(); }
  function enable(v) { enabled = v; gate(); }
  function pause() { active = false; gate(); }
  async function wake() {
    if (!enabled || failed) return false;
    active = true;
    if (ctx?.state === 'running' && graph) { gate(); return true; }
    try {
      if (!ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) { failed = true; return false; }
        ctx = new Audio();
        master = ctx.createGain(); master.gain.value = 0; master.connect(output ? output(ctx) : ctx.destination);
        pending = Promise.resolve(build(ctx, master)).then(g => {
          if (failed) return;
          graph = g;
          setup?.(graph);
        });
      }
      // Invoke resume in the gesture's synchronous call path (Safari/iOS).
      await Promise.all([ctx.resume(), pending]);
      gate(); return ctx.state === 'running';
    } catch {
      dispose();
      return false;
    }
  }
  function set(fn) { setup = fn; if (graph) fn(graph); }
  function dispose() { failed = true; pause(); if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {}); graph = null; }
  return { wake, pause, enable, duck, set, dispose, get live() { return graph && !failed && ctx.state === 'running' ? graph : null; }, get ready() { return !!graph && !failed; }, get running() { return ctx?.state === 'running' && active && enabled && !failed; } };
}

export function createDriveAudio() {
  const player = createPlayer(createDriveGraph);
  let profile;
  function setCar(model, pf) {
    profile = audioProfile(model, pf);
    player.set(g => g.setCar(profile));
  }
  function update(state, throttle, inside, distance) {
    if (profile) player.live?.update(driveMix(profile, state, throttle, inside, distance));
  }
  const { wake, pause, enable, duck, dispose } = player;
  return { wake, pause, enable, duck, setCar, update, dispose, get ready() { return player.ready; }, get running() { return player.running; } };
}
