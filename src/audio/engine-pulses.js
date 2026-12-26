// One four-stroke cycle is two revolutions. At 2400 rpm and 24 kHz that
// gives 1200 samples per cycle. Vary the firing strength and timing a little
// on each stroke, while keeping the crank and exhaust in phase at all RPM.
export const referenceRpm = 2400;
export function enginePulses({ cylinders, edge, bass }, random = Math.random) {
  const cycle = 1200, cycles = 96, samples = new Float32Array(cycle * cycles);
  const tau = 2 * Math.PI, jitter = () => random() * 2 - 1;
  const bank = Math.floor(cylinders / 2);
  // A rounded pressure pulse with a softer tail. Use the same shape for
  // successive firings so their boundaries meet, even with uneven timing.
  const note = new Float32Array(cycle);
  for (let i = 0; i < cycle; i++) {
    const a = tau * i / cycle;
    note[i] = Math.sin(a) + edge * (Math.sin(2*a + .5) + .53 * Math.sin(3*a + .9)
      + .31 * Math.sin(4*a + 1.2) + .2 * Math.sin(5*a + 1.8) + .12 * Math.sin(7*a));
  }
  const strokes = cylinders * cycles;
  const timing = Array.from({ length: strokes }, () => jitter() * .064);
  const force = Array.from({ length: strokes }, () => 1 + jitter() * .26);
  for (let i = 0; i < samples.length; i++) {
    const t = i / cycle, firing = t * cylinders, k = Math.floor(firing);
    const f = firing - k, next = (k + 1) % strokes;
    const drift = timing[k] + f * (timing[next] - timing[k]);
    const strength = force[k] + f * (force[next] - force[k]);
    const phase = tau * t, pulse = note[Math.floor((1 + f + drift) * cycle) % cycle];
    const body = bass * Math.sin(bank * phase + .6) + .31 * Math.sin(2 * phase)
      + .19 * Math.sin((cylinders + 1) * phase + .8);
    samples[i] = .34 * (pulse * strength + body * (1 + drift * 3));
  }
  return samples;
}
