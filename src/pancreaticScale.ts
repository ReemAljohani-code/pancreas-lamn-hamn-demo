/** Shared physical units and teaching-model range; no rendering dependencies. */
export type Point3 = [number, number, number];
export const MM_PER_UNIT = 30;
export const HEAD: Point3 = [-1.57, -0.08, 0.12];
export const MODEL_MIN_MM = 1;
export const MODEL_MAX_MM = 80;
export const tumorRadius = (mm: number) => mm / (2 * MM_PER_UNIT);
