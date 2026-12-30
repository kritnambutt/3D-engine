import * as THREE from 'three';
import { BIKES, bikeId, bikeParts } from './bikes.js';

// The assembly and the exported glTF use identical names, layer membership and pivots.
// Bags are in vehicle space. Shift the vertices once, not when changing pose.
export function assembleBike(type, mesh) {
  const id=bikeId(type), m=BIKES[id], root=new THREE.Group();
  root.name='bike-'+id;
  root.userData={ vehicle:m, axes:'metres, +Y up, +Z forward, +X left',
    note:'Procedural approximation. Nominal tyre envelopes, estimated bodywork and hardware. See source and reference in vehicle.' };
  for (const layer of ['structure','skin','dressing']) {
    const group=new THREE.Group(); group.name=layer; root.add(group);
  }
  for(const {name,layer,origin,bag} of bikeParts(id)) {
    const node=mesh(bag,name);
    node.geometry.translate(-origin[0],-origin[1],-origin[2]);
    node.position.fromArray(origin);
    node.name=name; node.userData={layer};
    root.getObjectByName(layer).add(node);
  }
  return root;
}

const offsets={
  TyreFront:[0,0,.39], RimFront:[0,0,.39], DiscFront:[-.29,0,.39], CaliperFront:[-.46,.05,.39],
  TyreRear:[0,0,-.39], RimRear:[0,0,-.39], DiscRear:[-.29,0,-.39], CaliperRear:[-.46,.05,-.39],
  Fork:[0,.26,.25], Handlebar:[0,.61,.22], Instruments:[0,.46,.42], Mirrors:[0,.6,.4],
  Swingarm:[0,-.09,-.26], Suspension:[0,.22,-.21], FinalDrive:[.42,0,-.19],
  Engine:[0,-.066,0], Radiator:[0,-.09,.27], Headers:[-.32,-.06,0], Silencer:[-.57,.071,-.17],
  Tank:[0,.45,0], Seat:[0,.42,-.33], Tail:[0,.38,-.51], RearFender:[0,.22,-.47],
  FrontFender:[0,.18,.55], Belly:[0,-.08,.22], FairingR:[-.89,.16,-.07], FairingL:[.89,.16,-.07],
  Nose:[0,.38,.65], Winglets:[0,.21,.64], Screen:[0,.64,.59], Lights:[0,.31,.57],
  SideCovers:[.33,.14,-.17], CaseR:[-.63,.06,-.32], CaseL:[.63,.06,-.32],
  BrakeDucts:[0,.19,.61], HeatShield:[-.73,.13,-.16], Rearsets:[-.25,.06,-.12], DecalsR:[-1.06,.19,-.07], DecalsL:[1.06,.19,-.07],
  TankGraphics:[0,.57,0], TailGraphics:[0,.49,-.56], BellyGraphics:[0,-.14,.23],
  PlateHolder:[0,.31,-.56], Trim:[-.29,.24,0], NumberPlate:[0,.41,.53],
};
export function explodeBike(root, amount) {
  for(const layer of root.children)for(const part of layer.children){
    const rest=part.userData.rest??=part.position.toArray();
    const d=offsets[part.name] || [0,0,0];
    part.position.set(...rest.map((v,i)=>v+d[i]*amount));
  }
}
