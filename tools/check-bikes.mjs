import assert from 'node:assert/strict';
import { Mesh, BufferGeometry, Vector3 } from 'three';
import { BIKES, bikeParts, bikeBags, bikeId } from '../src/vehicles/bikes.js';
import { assembleBike, explodeBike } from '../src/vehicles/bike-assembly.js';
import { Bikes } from '../src/vehicles/bikefleet.js';
import { bundle } from './bundle.mjs';
import profiles from '../src/vehicles/motorcycles/race.bike.json' with {type:'json'};
import { MAT } from '../src/vehicles/pack.js';

// Both packed gallery data and the source modules must reproduce the exact specs.
for(const [file,key,data] of [['index.js','BIKES',BIKES],['race.bike.json','default',profiles]]) {
  const code=await bundle('src/vehicles/motorcycles/'+file,{format:'esm'});
  const packed=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  assert.deepEqual(packed[key],data);
}
assert.equal(Object.keys(BIKES).length,15);
assert.equal(Object.values(BIKES).filter(m=>m.category==='classic').length,5);
assert.equal(BIKES.h2r.rr,.325);
assert.equal(BIKES.kx450.front.rim,21);
assert.equal(BIKES.kx450.rear.rim,19);
assert.equal(bikeId('sport'),'zx10r');
assert.throws(()=>bikeParts('invalid'),RangeError);
for (const [id,m] of Object.entries(BIKES)) {
  assert(m.engine.cc>0 && m.seat>0 && m.source.startsWith('https://') && m.reference.startsWith('https://'));
  const counts=[0,1].map(lod=>{
    const parts=bikeParts(id,lod), names=new Set(parts.map(p=>p.name));
    assert.equal(parts.length,names.size);
    if(profiles[id]){
      assert(m.views.startsWith('https://'));
      assert.equal(names.has('Winglets'),id!=='r1');
      assert.equal(names.has('Mirrors'),id!=='h2r');
      assert.equal(names.has('PlateHolder'),id!=='h2r');
      assert.equal(names.has('BrakeDucts'),id==='m1000rr');
      for(const key of ['DecalsL','DecalsR','TankGraphics','TailGraphics','BellyGraphics']){
        const p=parts.find(p=>p.name===key);
        assert.equal(p.layer,'dressing');
        if(!lod && key.startsWith('Decals')) assert(p.bag.tris()>80,id+' livery');
      }
      for(const key of ['HeatShield','Rearsets','Silencer','Headers','FrontFender','RearFender']) assert(names.has(key));
    }
    if(id==='zx10r'){
      for(const key of ['DecalsL','DecalsR','TankGraphics','BellyGraphics','TailGraphics']){
        const graphics=parts.find(p=>p.name===key);
        assert.equal(graphics.layer,'dressing');
        assert(graphics.bag.m.raceWhite && graphics.bag.m.raceGold);
        if(!lod && key.startsWith('Decals')) assert(graphics.bag.m.intake.T.length>100);
      }
      for(const key of ['HeatShield','Rearsets','Silencer','Headers']) assert(names.has(key));
      for(const [end,diameter] of [['Front',.5998],['Rear',.6408]]){
        const a=parts.find(p=>p.name==='Tyre'+end), ys=a.bag.m.rubber.P.filter((_,i)=>i%3===1);
        assert(Math.abs(Math.max(...ys)-Math.min(...ys)-diameter)<.0001);
        const rim=parts.find(p=>p.name==='Rim'+end);
        assert.deepEqual(a.origin,rim.origin);
        const tyre=a.bag.m.rubber.P;
        let bead=Infinity;
        for(let i=0;i<tyre.length;i+=3)bead=Math.min(bead,Math.hypot(tyre[i+1]-a.origin[1],tyre[i+2]-a.origin[2]));
        assert(Math.abs(bead*2-.4318)<.0001);
      }
    }
    for(const key of ['TyreFront','RimRear','Fork','Handlebar','Tank','Seat','Frame','Engine','Silencer','Swingarm'])assert(names.has(key),id+' '+key);
    for(const {bag,name,origin} of parts){
      assert(bag.tris()>0,name);
      for(const [k,{P,N,T}] of Object.entries(bag.m)){
        assert(MAT[k],k); assert.equal(P.length,N.length); assert.equal(T.length%3,0);
        assert(P.every(Number.isFinite) && N.every(Number.isFinite));
        assert(T.every(i=>Number.isInteger(i)&&i>=0&&3*i<P.length));
      }
      if(name.startsWith('Tyre')){
        const front=name==='TyreFront', tyre=front?m.front:m.rear;
        assert.equal(origin[2],(front?1:-1)*m.WB/2);
        const a=bag.m.rubber.P, ys=a.filter((_,i)=>i%3===1), xs=a.filter((_,i)=>i%3===0);
        assert(Math.abs(Math.max(...ys)-2*tyre.radius)<.0001,id+' tyre diameter');
        assert(Math.abs(Math.min(...ys))<.001,id+' tyre height');
        assert(Math.abs(Math.max(...xs)-Math.min(...xs)-tyre.width)<.001);
      }
    }
    return parts.reduce((sum,p)=>sum+p.bag.tris(),0);
  });
  assert(counts[1]<counts[0]*.4);
  const {bones,skin}=bikeBags(id);
  assert.equal(bones.tris()+skin.tris(),counts[0]);
  const root=assembleBike(id,()=>new Mesh(new BufferGeometry()));
  assert.deepEqual(root.children.map(c=>c.name),['structure','skin','dressing']);
  const state=()=>root.children.flatMap(g=>g.children.map(o=>o.position.toArray()));
  const rest=state(); explodeBike(root,1); assert.notDeepEqual(state(),rest);
  explodeBike(root,0); assert.deepEqual(state(),rest);
  console.log(id,...counts);
}
const list=[...Object.keys(BIKES),'sport','scooter','adv','classic','naked','cruiser'].map(t=>({t,u:0,v:0,z:0,a:0}));
const fleet=new Bikes(list,{near:1});
for(const d of [0,100,1]){
  fleet.update(new Vector3(d,0,0),1);
  const meshes=fleet.group.children.filter(o=>!o.name.endsWith('-screen'));
  assert.equal(meshes.reduce((sum,o)=>sum+o.count,0),list.length);
  assert.equal(fleet.sets.filter(s=>s.batches[0].count>0).length,d>13?0:15);
}
fleet.dispose();
