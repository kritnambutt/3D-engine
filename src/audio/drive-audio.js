import { audioProfile, driveMix } from './drive-mix.js';
import idle from './samples/engine-0.wav';
import low from './samples/engine-2.wav';
import high from './samples/engine-4.wav';
import top from './samples/engine-5.wav';
import motor from './samples/motor.wav';
import road from './samples/road.wav';
import wind from './samples/wind.wav';

const clips = [idle, low, high, top, motor, road, wind];
const decode = (ctx, data) => {
  const bytes = Uint8Array.from(atob(data.slice(data.indexOf(',') + 1)), c => c.charCodeAt(0));
  return ctx.decodeAudioData(bytes.buffer);
};

// One fixed bank of looping CC0 samples. No audio or network requests before a
// user gesture; one context across car changes; the bot never uses it.
export function createDriveAudio() {
  let ctx, bank = [], master, filter, profile, pending, enabled = true, active = false, failed = false;
  const smooth = (param, value, seconds = .075) => param.setTargetAtTime(value, ctx.currentTime, seconds);
  const gate = () => { if (master) smooth(master.gain, enabled && active ? .82 : 0, .035); };
  function enable(v) { enabled = v; gate(); }
  function pause() { active = false; gate(); }
  async function wake() {
    if (!enabled || failed) return false;
    active = true;
    if (ctx?.state === 'running' && bank.length === clips.length) { gate(); return true; }
    try {
      if (!ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) { failed = true; return false; }
        ctx = new Audio();
        master = ctx.createGain(); master.gain.value = 0;
        filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 10000;
        filter.connect(master); master.connect(ctx.destination);
        pending = Promise.all(clips.map(data => decode(ctx, data))).then(buffers => {
          bank = buffers.map(buffer => {
            const source = ctx.createBufferSource(), gain = ctx.createGain();
            source.buffer = buffer; source.loop = true; gain.gain.value = 0;
            source.connect(gain); gain.connect(filter); source.start();
            return { source, gain };
          });
        });
      }
      // Invoke resume in the gesture's synchronous call path (Safari/iOS).
      await Promise.all([ctx.resume(), pending]);
      gate(); return ctx.state === 'running';
    } catch {
      failed = true; pause();
      if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
      return false;
    }
  }
  function setCar(model, pf) { profile = audioProfile(model, pf); }
  function update(state, throttle, inside) {
    if (!profile || !bank.length || failed || ctx.state !== 'running') return;
    const m = driveMix(profile, state, throttle, inside);
    [...m.engine, m.motor, m.road, m.wind].forEach(({gain, rate}, i) => {
      smooth(bank[i].gain.gain, gain);
      smooth(bank[i].source.playbackRate, rate, .045);
    });
    smooth(filter.frequency, m.cutoff);
  }
  function dispose() { failed = true; pause(); if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {}); bank = []; }
  return { wake, pause, enable, setCar, update, dispose, get ready() { return bank.length === clips.length && !failed; }, get running() { return ctx?.state === 'running' && active && enabled && !failed; } };
}
