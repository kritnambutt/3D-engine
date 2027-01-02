import type * as THREE from 'three';

export const PHOTOS: Record<string, [unknown, unknown]>;
export function images(map: Record<string, [unknown, unknown]>): Record<string, [unknown, unknown]>;
export function imageOf(name: string): unknown[];
export function real(
  material: THREE.Material,
  surface: string | null,
  options?: Record<string, unknown>
): THREE.Material;
export const LIGHT: Record<string, { value: unknown }>;

export const SUN: { az: number; el: number; E: number };
export function sunDir(sun?: { az: number; el: number }): THREE.Vector3;
export function createSun(
  scene: THREE.Scene,
  center: THREE.Vector3,
  half: number,
  big?: number
): {
  far: THREE.DirectionalLight;
  near: THREE.DirectionalLight;
  setDir(dir: THREE.Vector3): void;
  follow(cam: THREE.Vector3, fwd: THREE.Vector3, h: number): boolean;
};
export function loadLight(data: unknown): void;
export function lightAt(point: THREE.Vector3): number;

export function createSky(): { mesh: THREE.Object3D; u: Record<string, { value: unknown }> };
export function skyEnv(renderer: THREE.WebGLRenderer, sky: unknown): THREE.Texture;

export const KINDS: Record<string, string>;
export const KNOBS: Record<string, [string, number, number]>;
export const LOOKS: Record<string, { name: string; sub: string; ink: unknown; kinds: Record<string, unknown> }>;
export function createStyle(
  renderer: THREE.WebGLRenderer,
  name?: string,
  options?: { tunes?: Record<string, unknown> }
): {
  name: string;
  ink: unknown;
  tunes: Record<string, unknown>;
  values(kind: string): Record<string, number>;
  use(name: string, more?: Record<string, unknown>): unknown;
  tune(kind: string | string[], values: Record<string, number>): unknown;
  reset(kind?: string): unknown;
  set(more: Record<string, unknown>): unknown;
  render(scene: THREE.Scene, camera: THREE.Camera, time?: number): void;
  dispose(): void;
};

export const INKS: Record<string, unknown>;
export function createInk(
  renderer: THREE.WebGLRenderer,
  options?: Record<string, unknown>
): {
  render(scene: THREE.Scene, camera: THREE.Camera, time?: number): void;
  dispose(): void;
  [key: string]: unknown;
};

export function flicker(t: number): number;
export function createFire(options?: Record<string, unknown>): THREE.Object3D;
export function createPlume(options?: Record<string, unknown>): THREE.Object3D;

export const WEATHER: Record<string, unknown>;
export function createWeather(options: {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  sky: unknown;
  sun?: unknown;
}): unknown;
export function createRain(options?: Record<string, unknown>): unknown;
export function createSnowfall(options?: Record<string, unknown>): unknown;
export const COMICS: Record<string, unknown>;
export function createComic(options?: Record<string, unknown>): unknown;
export function createFilm(renderer: THREE.WebGLRenderer, options?: Record<string, unknown>): unknown;
export function createFair(...args: unknown[]): unknown;
export function createMirror(renderer: THREE.WebGLRenderer, options?: { hdr?: boolean }): unknown;
export function createNightMap(renderer: THREE.WebGLRenderer, options?: Record<string, unknown>): unknown;
