import { Bag } from './bag.js';
import { BIKES } from './motorcycles/index.js';
import { chassis } from './motorcycles/chassis.js';
import { power } from './motorcycles/power.js';
import { raceBody } from './motorcycles/race-body.js';
import profiles from './motorcycles/race.bike.json' with {type:'json'};
import { zxBody } from './motorcycles/zx-body.js';
import { sportBody } from './motorcycles/sport.js';
import { dirtBody, classicBody } from './motorcycles/classic.js';
export { BIKES };
export { loft } from './motorcycles/shape.js';

// Legacy placements still resolve, but only the 15 named models appear in the catalogue.
export const BIKE_MIX = {
  sport: ['zx10r','m1000rr','fireblade','panigale','r1','h2r','rsv4','f3','hayabusa'],
  classic: ['gt650','bobber'], cruiser: ['scout','glide'], adv: ['scrambler','kx450'],
  naked: ['r1','f3','m1000rr'], scooter: ['fireblade','zx10r','hayabusa','panigale'],
};
export function bikeId(id,i=0) {
  if(Object.hasOwn(BIKES,id))return id;
  if(Object.hasOwn(BIKE_MIX,id))return BIKE_MIX[id][i%BIKE_MIX[id].length];
  throw new RangeError('Unknown motorcycle '+id);
}

const skin=new Set(['Tank','FrontFender','RearFender','SideCovers','Seat','Tail','Belly','FairingL','FairingR','Nose','Screen']);
const dressing=new Set(['DecalsR','DecalsL','TankGraphics','TailGraphics','BellyGraphics','Lights','Trim','Mirrors','Instruments','Winglets','CaseL','CaseR','NumberPlate']);
export function bikeParts(type,lod=0) {
  const m=BIKES[bikeId(type)], sport=m.category==='sport', mx=m.category==='motocross', classic=!sport&&!mx;
  const low=!!lod, parts={}, axle=front=>front?[0,m.rf,m.WB/2]:[0,m.rr,-m.WB/2];
  const y=({scout:.886,bobber:.911,glide:.952,gt650:.949,scrambler:1.019,kx450:1.055})[m.id] ?? m.seat+.092;
  const head=[0,y,m.WB/2-(y-m.rf)*Math.tan(m.style.rake*Math.PI/180)];
  const pivot=[0,m.rr+(mx?.16:.092),mx?-.135:-.195];
  function part(name) {
    const layer=skin.has(name)?'skin':dressing.has(name)?'dressing':'structure';
    const origin=/^(Rim|Disc|Tyre|Caliper)(Front|Rear)$/.test(name)?axle(name.endsWith('Front')):
      name==='Swingarm'?pivot:['Fork','Handlebar','Instruments'].includes(name)?head:[0,0,0];
    return (parts[name]??={name,layer,origin,bag:new Bag()}).bag;
  }
  const c={ m, profile:profiles[m.id], sport, classic, mx, low, part, axle, head, pivot, n:low?6:14, S:{n:low?9:24,m:low?1:5} };
  chassis(c); power(c);
  (m.id==='zx10r'?zxBody:c.profile?raceBody:sport?sportBody:mx?dirtBody:classicBody)(c);
  return Object.values(parts);
}

// Compatibility view. Rendering and GLB export consume the separate bags directly.
export function bikeBags(type,lod=0) {
  const bones=new Bag(), skin=new Bag();
  for(const {bag,layer} of bikeParts(type,lod))for(const [key,g] of Object.entries(bag.m))
    (layer==='structure'?bones:skin).put(key,g);
  return {bones,skin,t:BIKES[bikeId(type)]};
}
