export const base: Record<string, unknown>;
export const loader: Record<string, string>;
export const oneThree: { name: string; setup(build: unknown): void };
export const pack: { name: string; setup(build: unknown): void };
export function bundle(entry: string, options?: Record<string, unknown>): Promise<string>;
export function page(js: string, html: string, out: string): number;
