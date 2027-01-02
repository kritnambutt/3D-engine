import type * as THREE from 'three';

export type Plant = {
  id: string;
  x: number;
  y?: number;
  z: number;
  s?: number;
  a?: number;
  k?: number;
  back?: boolean;
};
export type Footprint = [number, number][];

export const TREES: { id: string; name?: string; form?: string; h?: number }[];
export function tree(id: string): THREE.Group;
export function forest(list: Plant[], cell?: number): THREE.Group;
export function grove(list: Plant[]): THREE.Group & {
  list: Plant[];
  update(
    x: number,
    z: number,
    yaw?: number | null,
    reach?: number,
    cone?: number,
    around?: number,
    sight?: number
  ): void;
};
export function leafMaterial(kind?: string, thick?: number): THREE.Material;
export function barkMaterial(): THREE.Material;
export function birchMaterial(): THREE.Material;
export function palmMaterial(): THREE.Material;

export function carpet(
  geometry: THREE.BufferGeometry,
  options?: Record<string, unknown>
): {
  root: THREE.Group;
  update(x: number, z: number, k?: number): void;
  count: number;
  far: number;
};

export const STYLES: { id: string; name?: string }[];
export function building(id: string, footprint: Footprint, options?: { floors?: number; seed?: number }): THREE.Group;
export function town(list: { style: string; p: Footprint; floors?: number; seed?: number }[]): THREE.Group;
export function buildingHeight(id: string, floors?: number): number;

export const PROPS: { id: string; name?: string }[];
export function prop(id: string, tint?: THREE.ColorRepresentation): THREE.Mesh;
export function scatter(list: Record<string, unknown>[], name?: string): THREE.Group;
export class Clay {
  constructor();
}

export const HOME: { id: string }[];
export function home(id: string, options?: { color?: number; on?: number }): THREE.Group;
export const RADIOS: { id: string }[];
export function radio(id: string, options?: { color?: number; on?: number; tune?: number }): THREE.Group;
export const TOYS: { id: string }[];
export function toy(id: string, options?: { color?: number }): THREE.Group;

export const GAUGE: number;
export const RAIL: { id: string }[];
export function rail(id: string, options?: Record<string, unknown>): THREE.Group;
export function track(points: [number, number][], options?: Record<string, unknown>): THREE.Group;

export const CAMP: { id: string }[];
export function camp(id: string, options?: { color?: number; on?: number; seed?: number }): THREE.Group;

export const NATURE: { id: string }[];
export function nature(id: string, options?: { color?: number }): THREE.Group;
export function strew(list: Record<string, unknown>[], cell?: number): THREE.Group;
export function meadow(options: Record<string, unknown>): THREE.Group;

export const SKINS: { id: string; color?: number }[];
export function skin(
  id: string,
  over?: Record<string, unknown>,
  material?: THREE.MeshStandardMaterialParameters
): THREE.MeshStandardMaterial;
export function plain(
  color: THREE.ColorRepresentation,
  material?: THREE.MeshStandardMaterialParameters
): THREE.MeshStandardMaterial;
export function water(
  color: THREE.ColorRepresentation,
  material?: THREE.MeshStandardMaterialParameters,
  wave?: number
): THREE.MeshStandardMaterial;

export function showroom(...args: unknown[]): unknown;
export function annex(...args: unknown[]): unknown;
export function frame(...args: unknown[]): unknown;
export function rig(...args: unknown[]): unknown;
export function wash(...args: unknown[]): unknown;

export const SCENES: string[];
export const TONE: Record<string, number>;
export function ledWall(arts: unknown[]): THREE.Mesh | null;

export const WIND: { value: unknown };
export function cloth(material: THREE.Material): THREE.Material;
export function sway(material: THREE.Material): THREE.Material;

export class Bag {
  constructor();
  layers(): Record<string, Record<string, THREE.BufferGeometry>>;
}
export function assemble(
  id: string,
  layers: Record<string, Record<string, THREE.BufferGeometry>>,
  matOf: (name: string) => THREE.Material
): THREE.Group;

export function plainCopy(root: THREE.Object3D, inst?: boolean): THREE.Group;
export function toGLB(root: THREE.Object3D): Promise<ArrayBuffer>;

export const CITY: { uCityNight: { value: number } };
export const LOOKS: unknown[];
export const WALLS: number[];
export function pickLook(kind: number, h: number, area: number, r: number, busy?: number): number;
export function createBlocks(): unknown;
export function createSigns(options?: Record<string, unknown>): unknown;
