import type * as THREE from 'three';

export const LAYERS: { structure: string; skin: string; dressing: string };

export type CharacterSpec = Record<string, unknown> & { name?: string };

export interface Character {
  root: THREE.Group;
  spec: CharacterSpec;
  bones: Record<string, THREE.Bone>;
  skeleton: THREE.Skeleton;
  layers: Record<string, THREE.Group>;
  ready: Promise<void>;
  play(pose: string | object, options?: { fade?: number; face?: boolean }): void;
  walk(speed: number, gait?: Record<string, unknown>): void;
  go(
    to: [number, number] | null,
    options?: Record<string, unknown>
  ): { done: Promise<void>; busy(): boolean; stop(): void };
  halt(): void;
  feel(emotions: Record<string, number> | null): void;
  say(
    text: string | object,
    options?: Record<string, unknown>
  ): { speech: unknown; dur: number; done: Promise<void>; busy(): boolean; stop(): void };
  hush(): void;
  look(yaw: number, pitch?: number): void;
  lookAt(target: unknown): void;
  set(parts: Record<string, unknown>, options?: { rough?: boolean }): Promise<void>;
  shape(build: string | Record<string, number | null>, options?: { rough?: boolean }): Promise<void>;
  save(): Record<string, unknown>;
  load(data: Record<string, unknown>): Promise<void>;
  step(dt: number): void;
  dispose(): void;
  [key: string]: unknown;
}

export function createCharacter(
  who?: string | CharacterSpec,
  options?: { lod?: number; make?: Maker['make'] | null }
): Character;
export function boneView(character: Character): { show(visible: boolean): void; dispose(): void };

export const PEOPLE: Record<string, CharacterSpec>;
export const SKIN: unknown;
export const HAIRC: unknown;
export const EYEC: unknown;
export const BODIES: unknown;
export const BLANK: CharacterSpec;

export class Stage {
  constructor(cast?: Record<string, Character>);
  cast: Record<string, Character>;
  playing: boolean;
  done: Promise<void>;
  check(script: Record<string, unknown>[]): string[];
  play(script: Record<string, unknown>[]): this;
  stop(): void;
  step(dt: number): void;
}

export function useWorker(code: string | null): void;
export class Maker {
  constructor();
  make(spec: CharacterSpec, options?: Record<string, unknown>): Promise<unknown>;
  glb(spec: CharacterSpec, options?: Record<string, unknown>): Promise<unknown>;
  dispose(): void;
}

export function characterGLB(spec: CharacterSpec, options?: Record<string, unknown>): Promise<unknown>;
export const PARTS: unknown[];
export function options(...args: unknown[]): unknown;
export function choose(...args: unknown[]): unknown;
export const EMOTIONS: Record<string, unknown>;
export const CONTROLS: Record<string, unknown>;
export const EYES: Record<string, unknown>;
export const BROWS: Record<string, unknown>;
export const MOUTHS: Record<string, unknown>;
export const POSES: Record<string, unknown>;
export const HAIR: Record<string, unknown>;
export function readKimodo(bytes: ArrayBuffer | Uint8Array, unzip: unknown, options?: Record<string, unknown>): unknown;
export function readPack(bytes: ArrayBuffer | Uint8Array, unzip: unknown, options?: Record<string, unknown>): unknown[];
export function openClip(data: unknown): unknown;
export function packClip(clip: unknown): unknown;
