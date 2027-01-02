import type * as THREE from 'three';

export const RAD: number;
export const TAU: number;
export function adiff(a: number, b: number): number;
export function P(r: number, th: number, y: number): [number, number, number];
export function canvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat?: boolean
): THREE.CanvasTexture | null;

export function kit(defs: Record<string, unknown[]>): {
  M: Record<string, THREE.Material>;
  m: Record<string, Mesher>;
  add(root: THREE.Object3D): void;
};

export function plane(
  tex: THREE.Texture | null,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  name: string,
  o?: THREE.MeshStandardMaterialParameters
): THREE.Mesh;

export function seatGroup(list: unknown[], colors: unknown[]): THREE.Group;
export function seatGeometry(): THREE.BufferGeometry;

export class Mesher {
  constructor();
  tint(c: THREE.ColorRepresentation | null): this;
  tri(a: number[], b: number[], c: number[]): void;
  quad(a: number[], b: number[], c: number[], d: number[], uv?: number[][]): void;
  prism(pts: number[][], y0: number, y1: number): void;
  beam(a: number[], b: number[], w: number, h?: number): void;
  mesh(mat: THREE.Material, name?: string): THREE.Mesh;
}

export class Builder {
  constructor(meshers?: Record<string, Mesher>, solids?: unknown);
  box(mat: string, u0: number, u1: number, v0: number, v1: number, z0: number, z1: number): void;
  add(obj: THREE.Object3D): void;
}

export function structure(
  mats: () => Record<string, unknown[]>,
  main: (b: Builder) => void,
  events?: Record<string, (b: Builder) => void>
): {
  build(): THREE.Group;
  solids(u: number, v: number): unknown[];
  setEvent(id: string | null): void;
};
