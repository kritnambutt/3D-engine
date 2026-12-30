// Remembers how every car moved, so a drive can be shown again from any camera, at any speed, forwards or from any point.   Plain maths: also runs in Node.
//   const tape = createTape(sims.length);   while driving, after the cars have moved: tape.add(t, sims, cmds, lanes)   t in seconds and rising, sims = what createSim() returned, cmds[i] = { throttle, brake }, lanes[i] = any whole number from -100 to 100
//   const deck = tape.play(sims);   deck.show(t) puts deck.sims[i].state (same shape as sim.state), deck.sims[i].body.vx vz, deck.cmds[i] and deck.lanes[i] where they were at time t. The real sims are never touched, so a race can go on after the replay.
//   deck.roll(dt) turns the wheels: call it with the time that passed in the picture (0 while paused)
// About 90 bytes per car, 30 times a second: eight cars for twenty minutes is 26 MB.
const { PI, abs, min, max, floor, round, hypot, sin, cos, atan2 } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a)), RANGE = ['P', 'R', 'N', 'D'];
// Two bytes each: [name, one step]. Angles are wrapped, and take the short way round between two samples.
const WORDS = [['v', .005], ['speed', .005], ['steer', 5e-5], ['turn', 1e-4], ['wheel', 1e-3], ['rpm', 1], ['ax', .002], ['ay', .002], ['yawRate', 5e-4], ['slide', 1e-4], ['bump', .002], ['thud', .002], ['air', .001]], ANGLES = ['yaw', 'roll', 'pitch'];
// One byte each, for the four wheels.
const WHEEL = [['slip', 1 / 60], ['angle', 1 / 78], ['use', 1 / 25], ['mu', 1 / 80]], LONG = 900 /* samples in one block: about half a minute */;
const PF = 3, PI16 = ANGLES.length + WORDS.length + 8, PB = 5 + 4 + WHEEL.length * 4;

export function createTape(count, { rate = 30 } = {}) {
  let blocks = [], T = [], n = 0; const block = k => blocks[k] ||= { f: new Float32Array(LONG * count * PF), w: new Int16Array(LONG * count * PI16), b: new Int8Array(LONG * count * PB) };
  const word = (v, step) => clamp(round((v || 0) / step), -32767, 32767), byte = v => clamp(round(v || 0), -127, 127);
  function add(t, sims, cmds = [], lanes = []) { if (n && t < T[n - 1] + 1 / rate - .004) return false; const { f, w, b } = block(floor(n / LONG)), at = n % LONG;
    for (let c = 0; c < count; c++) { const s = sims[c].state, u = cmds[c] || {}; let i = (at * count + c) * PF, j = (at * count + c) * PI16, k = (at * count + c) * PB; f[i] = s.x; f[i + 1] = s.y; f[i + 2] = s.z;
      for (const a of ANGLES) w[j++] = round(wrap(s[a] || 0) / PI * 32767); for (const [name, step] of WORDS) w[j++] = word(s[name], step); for (let q = 0; q < 4; q++) { w[j++] = word(s.up[q], 5e-6); w[j++] = word(s.wheels[q].w, .02); }
      b[k++] = byte(s.gear); b[k++] = max(0, RANGE.indexOf(s.range)) + (s.stopping ? 8 : 0) + (s.drifting ? 16 : 0); b[k++] = byte((u.throttle || 0) * 100); b[k++] = byte((u.brake || 0) * 100); b[k++] = byte(lanes[c] ?? 0); for (const q of s.wheels) { b[k++] = clamp(round(q.N / 120), 0, 127) || (q.N > 0 ? 1 : 0); for (const [name, step] of WHEEL) b[k++] = byte(q[name] / step); } }
    T.push(t); n++; return true; }

  function play(sims) {
    const cars = sims.map(({ state: s }) => ({ state: { ...s, shiftPower: 1, up: [0, 0, 0, 0], spin: [...s.spin], wheels: s.wheels.map(q => ({ ...q })) }, body: { vx: 0, vz: 0 }, w: [0, 0, 0, 0] })), cmds = sims.map(() => ({ throttle: 0, brake: 0 })), lanes = sims.map(() => 0); let near = 0;
    const find = t => { let k = clamp(near, 0, n - 1); if (abs(T[k] - t) > 2) { let a = 0, z = n - 1; while (a < z) { const m = a + z + 1 >> 1; if (T[m] <= t) a = m; else z = m - 1; } k = a; } while (k < n - 1 && T[k + 1] <= t) k++; while (k > 0 && T[k] > t) k--; return near = k; };
    const spot = (k, c, a) => blocks[floor(k / LONG)].f[((k % LONG) * count + c) * PF + a];
    // Was the car picked up and put down somewhere else between these two samples?
    const jumped = (k, c) => { const { w } = blocks[floor(k / LONG)], go = w[((k % LONG) * count + c) * PI16 + 4] * .005, dt = T[k + 1] - T[k]; return hypot(spot(k + 1, c, 0) - spot(k, c, 0), spot(k + 1, c, 2) - spot(k, c, 2)) > (go + 12) * dt * 1.6 + .8; };
    function show(t) { if (!n) return; t = clamp(t, T[0], T[n - 1]); const k = min(find(t), max(0, n - 2)), m = min(k + 1, n - 1), dt = max(1e-6, T[m] - T[k]), u = m > k ? clamp((t - T[k]) / dt, 0, 1) : 0, A = blocks[floor(k / LONG)], B = blocks[floor(m / LONG)];
      for (let c = 0; c < count; c++) { const s = cars[c].state, cut = m > k && jumped(k, c), e = cut ? u < .5 ? 0 : 1 : u, i = ((k % LONG) * count + c), j = ((m % LONG) * count + c), wa = i * PI16, wb = j * PI16, mix = (o, step) => (A.w[wa + o] + (B.w[wb + o] - A.w[wa + o]) * e) * step;
        // A smooth curve through the neighbours, so the car does not travel in short straight lines.
        const back = k > 0 && !cut && !jumped(k - 1, c), on = m < n - 1 && !cut && !jumped(m, c), go = [0, 0, 0]; ['x', 'y', 'z'].forEach((name, a) => { const p = spot(k, c, a), q = spot(m, c, a); if (cut) { s[name] = e ? q : p; return; } const g = (q - p), ga = back ? (q - spot(k - 1, c, a)) / (T[m] - T[k - 1]) * dt : g, gb = on ? (spot(m + 1, c, a) - p) / (T[m + 1] - T[k]) * dt : g, e2 = e * e, e3 = e2 * e; s[name] = p * (2 * e3 - 3 * e2 + 1) + ga * (e3 - 2 * e2 + e) + q * (3 * e2 - 2 * e3) + gb * (e3 - e2); go[a] = g / dt; });
        cars[c].body.vx = go[0]; cars[c].body.vz = go[2]; let o = 0; for (const a of ANGLES) { const p = A.w[wa + o] / 32767 * PI, q = B.w[wb + o] / 32767 * PI; s[a] = p + wrap(q - p) * e; o++; } for (const [name, step] of WORDS) s[name] = mix(o++, step); for (let q = 0; q < 4; q++) { s.up[q] = mix(o++, 5e-6); cars[c].w[q] = s.wheels[q].w = mix(o++, .02); }
        const N = e < .5 ? A : B; let b = (e < .5 ? i : j) * PB; s.gear = N.b[b++]; const f = N.b[b++]; s.range = RANGE[f & 7]; s.stopping = !!(f & 8); s.drifting = !!(f & 16); cmds[c].throttle = N.b[b++] / 100; cmds[c].brake = N.b[b++] / 100; lanes[c] = N.b[b++]; for (const q of s.wheels) { q.N = N.b[b++] * 120; for (const [name, step] of WHEEL) q[name] = N.b[b++] * step; q.brake = cmds[c].brake; } } }
    return { sims: cars, cmds, lanes, show, roll(dt) { for (const { state, w } of cars) for (let q = 0; q < 4; q++) state.spin[q] += w[q] * dt; } }; }
  return { add, play, clear() { blocks = []; T = []; n = 0; }, get from() { return T[0] ?? 0; }, get to() { return T[n - 1] ?? 0; }, get samples() { return n; }, get bytes() { return blocks.length * LONG * count * (PF * 4 + PI16 * 2 + PB) + n * 8; } }; }
