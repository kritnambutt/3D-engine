// Batch by model and distance. Each batch shares instance transforms and paint with its windscreen.
import * as THREE from 'three';
import { BIKES, BIKE_MIX, bikeId, bikeParts } from './bikes.js';
import { pack, geometry, carMaterial, glassMaterial, paintAttr, putPaint, GLASS } from './look.js';

const memo=new Map();
function model(id,lod) {
  const key=id+':'+lod;
  if(!memo.has(key)){
    const bags=bikeParts(id,lod).map(p=>p.bag);
    memo.set(key,[pack(bags,{skip:GLASS}),pack(bags,{only:GLASS})]);
  }
  return memo.get(key);
}
export class Bikes {
  constructor(list,{near=9}={}){
    this.group=new THREE.Group(); this.group.name='bikes'; this.t=0; this.sets=[];
    const by={}, seen={}, o=new THREE.Object3D();
    for(const q of list){
      if(!Object.hasOwn(BIKES,q.t)&&!Object.hasOwn(BIKE_MIX,q.t))continue;
      const id=bikeId(q.t,seen[q.t]||0);
      seen[q.t]=(seen[q.t]||0)+1;
      o.position.set(q.u,q.z,-q.v); o.rotation.set(0,q.a+Math.PI/2,0); o.updateMatrix();
      (by[id]??=[]).push({q:{...BIKES[id].paint,...q},m:o.matrix.clone(),p:o.position.clone(),d:0});
    }
    for(const [id,L] of Object.entries(by)) {
      const cap=Math.min(near,L.length), batches=[];
      for(const lod of [0,1]){
        const n=lod?L.length:cap, paint=paintAttr([],n), meshes=[];
        for(const [i,data] of model(id,lod).entries()){
          if(!data.T.length)continue;
          const g=geometry(data);
          g.setAttribute('iA',paint.A); g.setAttribute('iB',paint.B);
          const im=new THREE.InstancedMesh(g,i?glassMaterial():carMaterial(),n);
          im.name='bike-'+id+(i?'-screen':''); im.frustumCulled=false; im.count=0;
          if(i)im.instanceMatrix=meshes[0].instanceMatrix;
          meshes.push(im); this.group.add(im);
        }
        batches.push({meshes,paint,count:0});
      }
      this.sets.push({L,cap,batches});
    }
  }
  update(eye,dt){
    this.t-=dt; if(this.t>0)return; this.t=.3;
    for(const {L,cap,batches} of this.sets){
      for(const b of L)b.d=b.p.distanceTo(eye);
      L.sort((a,b)=>a.d-b.d);
      for(const b of batches)b.count=0;
      for(const b of L){
        const batch=batches[batches[0].count<cap&&b.d<13?0:1], i=batch.count++;
        batch.meshes[0].setMatrixAt(i,b.m);
        putPaint(batch.paint.A.array,batch.paint.B.array,i,b.q);
      }
      for(const {meshes,paint,count} of batches){
        for(const im of meshes){im.count=count; im.visible=count>0;}
        meshes[0].instanceMatrix.needsUpdate=paint.A.needsUpdate=paint.B.needsUpdate=true;
      }
    }
  }
  dispose(){
    for(const im of this.group.children){im.geometry.dispose(); im.dispose();}
    this.group.removeFromParent();
  }
}
