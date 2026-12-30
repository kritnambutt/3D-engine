// node tools/export-bikes.mjs [zx10r bobber ...]  (no arguments = all)
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { AnimationMixer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BIKES, bikeParts } from '../src/vehicles/bikes.js';
import { bikeGLB } from '../src/vehicles/glb.js';

// GLTFExporter uses this browser API to read the untextured binary glTF blobs.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const dir = 'export/motorcycles', ids = process.argv.slice(2);
for (const id of ids) if (!Object.hasOwn(BIKES, id)) throw new Error('Unknown motorcycle ' + id);
fs.mkdirSync(dir, { recursive: true });
for (const id of ids.length ? ids : Object.keys(BIKES)) {
  const binary = await bikeGLB(id);
  const { scene, animations } = await new GLTFLoader().parseAsync(binary, '');
  const root = scene.children[0], parts = bikeParts(id);
  assert.equal(root.userData.vehicle.id, id);
  assert.deepEqual(root.children.map(g => g.name), ['structure', 'skin', 'dressing']);
  const nodes = parts.map(p => root.getObjectByName(p.name));
  assert(nodes.every(Boolean));
  const rest = nodes.map(n => n.position.clone());
  const mixer = new AnimationMixer(root);
  assert.equal(animations[0].name, 'Explode');
  mixer.clipAction(animations[0]).play();
  mixer.setTime(2);
  assert(root.getObjectByName('TyreFront').position.z > BIKES[id].WB / 2 + .35);
  mixer.setTime(3.99999);
  nodes.forEach((n,i) => assert(n.position.distanceTo(rest[i]) < 1e-5, n.name));
  root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  fs.writeFileSync(dir + '/' + id + '.glb', Buffer.from(binary));
  console.log(id, parts.length, 'parts', binary.byteLength, 'bytes');
}
if (!ids.length) fs.writeFileSync(dir + '/specs.json', JSON.stringify(BIKES, null, 2) + '\n');
