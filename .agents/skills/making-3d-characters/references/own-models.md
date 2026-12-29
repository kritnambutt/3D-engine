# The anime style on other models

Any scene can use `createStyle(renderer, 'anime')`. The kit's characters already carry the marks below. On a model of your own (a GLB, or your own mesh), add them yourself. They only change the `anime` style. Other styles ignore them.

| Mark | Effect |
|---|---|
| `mesh.userData.shade = 'skin'` | The shade on this mesh takes the skin colour from `shade`. Also `'hair'`, `'cloth'`, `'gear'` |
| `mesh.userData.face = 1` | The whole mesh is lit as one bright sheet, with no shadow on it. Use it on a face mesh that looks towards +z |
| `mesh.userData.ink = 'ink'` | Solid ink colour, for drawn lines such as eyebrows. `'color'` keeps the real colour, `'paper'` stays white |

```js
model.traverse(o => {
  if (!o.isMesh) return;
  if (/hair/i.test(o.name)) o.userData.shade = 'hair';
  else if (/face|eye/i.test(o.name)) { o.userData.face = 1; o.userData.shade = 'skin'; }
  else if (/body|skin|arm|leg/i.test(o.name)) o.userData.shade = 'skin';
  else o.userData.shade = 'cloth';
});
```

## The face and the neck are one mesh

Then only part of the mesh is a face. Give the geometry a `face` attribute, 1 on the face and 0 on the neck, and use the kit's material with the `brightFace` patch. The neck keeps the shadow of the chin.

```js
import { real } from '@kritnambutt/3d-engine-kit/look/surface.js';
import { brightFace } from '@kritnambutt/3d-engine-kit/look/bright.js';

geometry.setAttribute('face', new THREE.BufferAttribute(mask, 1)); // Float32Array, 0..1 per vertex
mesh.material = real(material, null, { patch: brightFace, key: 'face' });
mesh.userData.face = 1;
mesh.userData.shade = 'skin';
```

## Hair

- **Large, clean shade:** give the geometry a `litNormal` attribute (3 numbers per vertex), the direction from the middle of the head to that point. The style lights the hair as one round shape and still draws outlines from the real normals.
- **The ring of light:** `hair.material.userData.paint = HAIR_RING`, from `look/bright.js`. It needs `litNormal`, with y up.

## Tears and other clear marks on a face

A transparent mesh with `userData.face = 1` is mixed into the colour of the face, so it stays clear on a bright face.
