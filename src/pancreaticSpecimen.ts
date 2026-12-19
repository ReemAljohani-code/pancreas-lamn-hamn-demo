import { BufferGeometry, Float32BufferAttribute, SphereGeometry } from "three";
import { HEAD, tumorRadius } from "./pancreaticScale";
import type { Point3 } from "./pancreaticScale";
export {
  MM_PER_UNIT,
  HEAD,
  MODEL_MIN_MM,
  MODEL_MAX_MM,
  tumorRadius,
} from "./pancreaticScale";

/** Native anatomy is immutable. Only the independent teaching lesion changes
 * with diameter. The default lesion sits partly inset into the anterior head. */
export function tumorCenter(mm: number, cutaway = false): Point3 {
  return [HEAD[0], HEAD[1], cutaway ? 0.045 : 0.38 + tumorRadius(mm) * 0.24];
}

export function tumorLandmarks(mm: number, cutaway = false) {
  const r = tumorRadius(mm),
    [x, y, z] = tumorCenter(mm, cutaway);
  return {
    tumorLeft: [x - r, y, z] as Point3,
    tumorRight: [x + r, y, z] as Point3,
    tumor: [x + r + 0.3, y, z] as Point3,
  };
}

/** Clone once on load; mark only the separate Blender cutaway's cap. Neither
 * positions nor native anatomy transforms depend on tumor diameter. */
export function prepareSpecimenGeometry(
  source: BufferGeometry,
  section = false,
) {
  const geometry = source.clone();
  const p = geometry.getAttribute("position");
  const face = new Float32Array(p.count);
  if (section)
    for (let i = 0; i < p.count; i++)
      face[i] = Math.abs(p.getZ(i) - 0.04) < 0.001 ? 1 : 0;
  geometry.setAttribute("sectionFace", new Float32BufferAttribute(face, 1));
  return geometry;
}

/** Irregular, fused surface nodules inspired by the supplied atlas reference.
 * One watertight lesion, not separate floating spheres. The two x endpoints
 * stay at ±r and the rest remains inside that greatest-diameter envelope. */
const nodules = Array.from({ length: 38 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 38;
  const angle = i * 2.39996323 + Math.sin(i * 8.1) * 0.17;
  const span = Math.sqrt(1 - y * y);
  return [Math.cos(angle) * span, y, Math.sin(angle) * span];
});
export function createTumorGeometry(mm: number, cutaway = false) {
  const geometry = new SphereGeometry(1, 128, 96);
  const p = geometry.getAttribute("position");
  const colors = new Float32Array(p.count * 3);
  const r = tumorRadius(mm),
    center = tumorCenter(mm, cutaway);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    let field = 0,
      nearest = 0,
      closest = Infinity;
    nodules.forEach((n, j) => {
      const d = (x - n[0]) ** 2 + (y - n[1]) ** 2 + (z - n[2]) ** 2;
      field +=
        Math.exp(-d * (18 + 2 * Math.sin(j * 3.2))) *
        (1 + 0.08 * Math.sin(j * 5.3));
      if (d < closest) {
        closest = d;
        nearest = j;
      }
    });
    // Smoothly fused rounded nodules, without the sharp Voronoi seams.
    const crown = Math.min(1, Math.max(0, (field - 0.16) / 0.94));
    const grain =
      Math.sin(x * 61 + y * 43 + z * 31) * Math.sin(y * 53 - z * 39);
    const uneven = Math.sin(x * 8.2 + y * 5.7 - z * 3.8) * 0.03;
    const relief = 0.79 + 0.22 * crown + uneven + grain * 0.003;
    const flank = 1 - x * x;
    const sx = x * r * (1 - flank * (0.11 - 0.08 * crown));
    const sy = y * r * (0.82 + 0.035 * x) * relief;
    const sz = z * r * 0.7 * relief;
    p.setXYZ(
      i,
      center[0] + sx,
      center[1] + sy,
      center[2] + (cutaway ? Math.min(0, sz) : sz),
    );
    const patch = 0.5 + 0.5 * Math.sin(nearest * 4.17);
    const pale = Math.pow(crown, 2) * (0.5 + 0.28 * patch);
    // Linear RGB: warm tan/brown tissue with buff crowns, as in the reference.
    const base = [0.29, 0.125, 0.053],
      top = [0.64, 0.405, 0.215];
    for (let c = 0; c < 3; c++)
      colors[i * 3 + c] =
        (base[c] * (1 - pale) + top[c] * pale) * (1 + grain * 0.025);
    if (cutaway && z >= 0) {
      colors[i * 3] = 0.62;
      colors[i * 3 + 1] = 0.4;
      colors[i * 3 + 2] = 0.24;
    }
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
