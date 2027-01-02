export function createDriveAudio(): {
  wake(): Promise<boolean> | boolean;
  pause(): void;
  enable?(on: boolean): void;
  duck(amount: number): void;
  setCar(model: unknown, profile: unknown): void;
  update(state: unknown, throttle: number, inside: boolean, distance: number): void;
  dispose(): void;
  ready: boolean;
  running: boolean;
};

export function createRaceAudio(options?: Record<string, unknown>): {
  wake(): Promise<boolean> | boolean;
  pause(): void;
  duck(amount: number): void;
  setCar(model: unknown, profile: unknown): void;
  setRivals(list: { model: unknown; pf: unknown }[]): void;
  update(state: unknown, control?: Record<string, unknown>): void;
  hit(speed: number, options?: Record<string, unknown>): void;
  dispose(): void;
  ready: boolean;
  running: boolean;
};

export function audioProfile(model: unknown, profile: unknown): unknown;
export function driveMix(
  profile: unknown,
  state: unknown,
  throttle?: number,
  inside?: boolean,
  distance?: number
): unknown;
export function raceProfile(model: unknown, profile: unknown): unknown;
export function raceMix(profile: unknown, state: unknown, control?: Record<string, unknown>): unknown;
