import { tree, building } from '../src/assets.js';
import { kit } from '../src/core.js';
import { createCharacter, PEOPLE } from '../src/characters.js';
import { MODELS, buildRig } from '../src/vehicles.js';
import { images, PHOTOS, createStyle } from '../src/look.js';
import { createDriveAudio } from '../src/audio.js';
import { createCourse } from '../src/track.js';
import type * as THREE from 'three';

declare const renderer: THREE.WebGLRenderer;

images(PHOTOS);
const mango = tree('mango');
mango.position.set(-6, 0, -3);
building(
  'shophouse',
  [
    [0, 0],
    [16, 0],
    [16, 12],
    [0, 12],
  ],
  { floors: 4, seed: 3 }
);
kit({});
createCharacter('mint');
PEOPLE.mint;
buildRig(MODELS['toyota-hilux'], { c: 0xeef0ef, met: 0.1 });
createStyle(renderer, 'case');
createDriveAudio();
createCourse();
