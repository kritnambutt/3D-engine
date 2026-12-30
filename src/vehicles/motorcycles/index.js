import zx10r from './zx10r.js';
import m1000rr from './m1000rr.js';
import fireblade from './fireblade.js';
import panigale from './panigale.js';
import r1 from './r1.js';
import h2r from './h2r.js';
import rsv4 from './rsv4.js';
import f3 from './f3.js';
import hayabusa from './hayabusa.js';
import kx450 from './kx450.js';
import scout from './scout.js';
import bobber from './bobber.js';
import gt650 from './gt650.js';
import scrambler from './scrambler.js';
import glide from './glide.js';

// Slick sizes such as 120/600 specify outside diameter in mm. MT90 is an inch-series designation.
function tyre(code) {
  const [mm, ratio, rim] = code === 'MT90 B16' ? [130, 90, 16] : code.match(/\d+/g).map(Number);
  return { code, rim, width: mm / 1000, radius: ratio > 100 ? ratio / 2000 : rim * .0127 + mm * ratio / 100000 };
}
export const BIKES = Object.fromEntries([
  zx10r, m1000rr, fireblade, panigale, r1, h2r, rsv4, f3, hayabusa, kx450, scout, bobber, gt650, scrambler, glide,
].map(m => {
  const [front, rear] = m.tyres.map(tyre);
  return [m.id, { ...m, name: m.brand + ' ' + m.model, front, rear, WB: m.wheelbaseMm / 1000,
    seat: m.seatMm / 1000, rf: front.radius, rr: rear.radius, wf: front.width, wr: rear.width,
    from: { wheelbaseMm: 's', seatMm: 's', tyres: 's', style: 'e', tyreProfile: 'e' } }];
}));
