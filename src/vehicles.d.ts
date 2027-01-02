import type * as THREE from 'three';

export type VehicleModel = Record<string, unknown> & { id: string; type?: string; L?: number; W?: number; H?: number };

export const MODELS: Record<string, VehicleModel>;
export const TYPE_TH: Record<string, string>;
export const DRV_TH: Record<string, string>;
export const LAYERS: Record<string, string>;

export interface Rig {
  model: VehicleModel;
  root: THREE.Group;
  body: THREE.Group;
  pose(state?: Record<string, unknown>): void;
  show(layers: Record<string, boolean>): void;
  setSkin(model: VehicleModel, paint?: Record<string, unknown>): unknown;
  dispose(): void;
  [key: string]: unknown;
}

export function buildRig(
  model: VehicleModel,
  paint?: Record<string, unknown>,
  options?: { doors?: boolean; aero?: boolean | 'rally'; wipers?: boolean; studs?: boolean }
): Rig;
export function createDrive(
  rig: Rig,
  aids?: Record<string, unknown>
): {
  step(dt: number, input?: Record<string, unknown>, ground?: unknown): Record<string, unknown>;
  [key: string]: unknown;
};

export const CLASSICS: { id: string }[];
export function classic(
  id: string,
  options?: { color?: number | [number, number]; on?: number; lod?: number }
): THREE.Group;

export const BIKES: Record<string, unknown>;
export function bikeParts(type: string, lod?: number): unknown;
export function bikeBags(type: string, lod?: number): unknown;
export function bikeId(id: string, index?: number): string;

export const BRAKE: { value: number };
export function carMaterial(): THREE.Material;
export function glassMaterial(): THREE.Material;

export function buildLight(model: VehicleModel, paint?: Record<string, unknown>): Rig;
export function createWorks(code: string): unknown;
export function createExplode(
  id: string,
  options?: Record<string, unknown>
): {
  group: THREE.Group;
  ready: Promise<void>;
  set(t: number): void;
  dispose(): void;
  [key: string]: unknown;
};

export function useWorker(code: string | null): void;
export class Fleet {
  constructor(cars: Record<string, unknown>[], options?: Record<string, unknown>);
  group: THREE.Group;
  update(eye: THREE.Vector3, dt: number): void;
  dispose(): void;
}

export function createLivery(...args: unknown[]): unknown;
export function fitAero(model: VehicleModel, options?: Record<string, unknown>): unknown;
export function fitRally(model: VehicleModel, options?: Record<string, unknown>): unknown;
export function collide(...args: unknown[]): unknown;
export function carGLB(id: string, options?: Record<string, unknown>): Promise<unknown>;
export function bikeGLB(id: string, options?: Record<string, unknown>): Promise<unknown>;
export function createTape(...args: unknown[]): unknown;
export function createDriver(...args: unknown[]): unknown;
export const SPECS: Record<string, unknown>;
