import type * as THREE from 'three';

export const COURSE: unknown[];
export function createCourse(plan?: unknown[], options?: Record<string, unknown>): Record<string, unknown>;
export function createRoute(
  points: unknown[],
  wide: unknown,
  options?: Record<string, unknown>
): Record<string, unknown>;
export function slice(course: Record<string, unknown>, s0: number, s1: number): Record<string, unknown>;

export function createAssist(course: unknown, profile: unknown, options?: Record<string, unknown>): unknown;
export function createDriver(course: unknown, profile: unknown, options?: Record<string, unknown>): unknown;
export function createPilot(
  course: unknown,
  profile: unknown,
  aids?: Record<string, unknown>,
  options?: Record<string, unknown>
): unknown;
export function createWatch(course: unknown): unknown;
export function createLap(
  course: unknown,
  sim: unknown,
  profile: unknown,
  options?: Record<string, unknown>
): { run(): unknown };
export function lap(...args: unknown[]): unknown;

export function createCircuit(course: unknown, options?: Record<string, unknown>): THREE.Object3D;
export function createStreet(course: unknown, city: unknown, options?: Record<string, unknown>): THREE.Object3D;
export function createTunnel(course: unknown, options?: Record<string, unknown>): THREE.Object3D;
export function tunnelCut(points: unknown[]): unknown;
export function createMountain(course: unknown, options?: Record<string, unknown>): THREE.Object3D;
export const KINDS: Record<string, unknown>;
export function createDirt(course: unknown, options?: Record<string, unknown>): unknown;
export function createDirtRoad(course: unknown, options?: Record<string, unknown>): unknown;
export function createRally(course: unknown, options?: Record<string, unknown>): THREE.Object3D;
export function wander(options?: Record<string, unknown>): unknown;
export const PIECES: Record<string, unknown>;
export function paceNotes(course: unknown, options?: Record<string, unknown>): unknown[];
export function paceCalls(notes: unknown[], options?: Record<string, unknown>): unknown[];
export function paceLead(speed: number, note: unknown, options?: Record<string, unknown>): number;
export function createReader(calls: unknown[], options?: Record<string, unknown>): unknown;
export function createScenery(course: unknown, options?: Record<string, unknown>): THREE.Object3D;
export function createLand(course: unknown, options: Record<string, unknown>): unknown;
export function createSite(course: unknown, land: unknown, options?: Record<string, unknown>): unknown;
