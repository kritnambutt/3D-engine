// Tesla-only cabin features must not alter generic cars.
import assert from 'node:assert/strict';
import { MODELS } from '../src/vehicles/models.js';
import { shape } from '../src/vehicles/shape.js';
import { zones } from '../src/vehicles/skin.js';
import { cabinLow, layout } from '../src/vehicles/cabin.js';
const low = m => { const s=shape(m), z=zones(s); return {g:cabinLow(s,z,m),a:layout(s,z,m)}; };
const m=MODELS['tesla-yl'], {g,a}=low(m);
assert(a.third && a.three,'Model Y L must have three rows');
const crossesAisle=(bag,z,y) => {
 const geom=bag.m.leather;
 for(let i=0;i<geom.T.length;i+=3) {
   const p=geom.T.slice(i,i+3).map(j=>geom.P.slice(3*j,3*j+3));
   if(Math.min(...p.map(q=>q[0]))<-.075 && Math.max(...p.map(q=>q[0]))>.075 &&
      p.every(q=>Math.abs(q[2]-z)<.32 && Math.abs(q[1]-y)<.14)) return true;
 }
 return false;
};
assert(!crossesAisle(g,a.z2,a.fy+.32),'Model Y L second-row seats leave central walk-through');
const legacy=low({...m,o:{...m.o,captainMiddle:false}});
assert(crossesAisle(legacy.g,legacy.a.z2,legacy.a.fy+.32),'Legacy bench still spans the center');
const c=MODELS['tesla-cab'];
assert(low(c).g.tris()<low({...c,o:{...c.o,noSteeringWheel:false}}).g.tris(),'Cybercab low-detail cabin has no driver steering wheel');
console.log('Tesla-specific cabin compatibility checks passed');
