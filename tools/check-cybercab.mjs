// Regression for the Cybercab-only animation and driverless controls.
// Other models should retain their existing hinged bonnet and steering wheel.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MODELS } from '../src/vehicles/models.js';
import { dress } from '../src/vehicles/dress.js';
import { chassis } from '../src/vehicles/chassis.js';
import { buildRig } from '../src/vehicles/rig.js';
const m=MODELS['tesla-cab'], R=dress(m,0), C=chassis(m);
assert(!R.hinge.hood, 'Cybercab bonnet must be fixed');
assert(!C.nodes.SteeringWheel?.bag.tris(), 'Cybercab has no visible steering wheel');
assert(!C.links.some(l=>l.name==='SteeringColumn'), 'No steering-column geometry in passenger-only cabin');
assert(C.nodes.SteeringRack?.bag.tris(), 'Road wheels still have steering rack');
for (const h of [R.hinge.doorFL,R.hinge.doorFR]) {
  assert(Math.abs(Math.hypot(...h.a)-1)<1e-9,'Door axis must be normalized');
  assert(Math.abs(h.a[0])>.5 && h.o[1]>.5,'Butterfly-style diagonal hinge A-pillar pivot');
}
const rig=buildRig(m);
const p=(panel,coord)=>new THREE.Vector3(...coord).applyMatrix4(panel.g.children[0].matrixWorld);
const left=rig.panels.doorFL,right=rig.panels.doorFR,hood=rig.panels.hood;
const coords=[.81,.37,-.38];
const a=p(left,coords), b=p(right,[-coords[0],coords[1],coords[2]]), shut=hood.g.quaternion.clone();
rig.pose({doors:{doorFL:1,doorFR:1,hood:1}});
const A=p(left,coords),B=p(right,[-coords[0],coords[1],coords[2]]);
assert(A.y-a.y>.65 && B.y-b.y>.65,'Both doors must rise substantially');
assert(A.x>a.x+.2 && B.x<b.x-.2,'Doors must move outward on their own sides');
assert(Math.abs(A.x+B.x)<1e-6&&Math.abs(A.y-B.y)<1e-6&&Math.abs(A.z-B.z)<1e-6,'Mirrored door motion');
assert(hood.g.quaternion.equals(shut),'Attempted bonnet opening must do nothing');
rig.dispose();
const other=MODELS['toyota-ativ'], base=dress(other,0), baseC=chassis(other);
assert(base.hinge.hood && base.hinge.doorFL.a[1]===1,'Existing model retains normal door and bonnet');
assert(baseC.nodes.SteeringWheel?.bag.tris() && baseC.links.some(l=>l.name==='SteeringColumn'),'Existing model retains manual controls');
console.log('Cybercab articulation and default compatibility checks passed');
