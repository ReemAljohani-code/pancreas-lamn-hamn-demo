import type {ProtocolProfile, ReferenceStage} from './profiles';

export const HISTOLOGY_TOP = 104;
const HISTOLOGY_BOTTOM = 466;
const kinds = ['lining','stroma','stroma','muscle','stroma','surface','adjacent'] as const;
const weights = [24,75,64,88,64,8,0];
const total = weights.reduce((sum, weight) => sum + weight, 0);

export function histologyLayers(profile: ProtocolProfile) {
  let y = HISTOLOGY_TOP;
  return profile.layers.map((name, index) => {
    const kind = kinds[index];
    if (kind === 'adjacent') return {name, kind, top:504, bottom:558, index};
    const top = y;
    y += weights[index] / total * (HISTOLOGY_BOTTOM - HISTOLOGY_TOP);
    return {name, kind, top, bottom:y, index};
  });
}
export type HistologyLayer = ReturnType<typeof histologyLayers>[number];

// Depth is a location in the illustration. Each stop represents one supplied scenario.
export function histologyStageDepth(stage: ReferenceStage, layers: HistologyLayer[]) {
  const offsets: Record<string,number> = {pTis:1,pT1:2,pT2:3,pT3:4,pT4a:5};
  if (stage.code === 'pT4b') return 540;
  const layer = layers[offsets[stage.code]];
  return layer.top + (layer.bottom - layer.top) * (layer.kind === 'surface' ? .98 : .68);
}
export function snapHistologyDepthScenario(depths: number[], y: number) {
  return depths.reduce((best, depth, i) =>
    Math.abs(depth - y) < Math.abs(depths[best] - y) ? i : best, 0);
}

// Appendiceal NET uses two independent axes. These five positions correspond
// to the anatomical findings in netExtents, including both pT4 examples.
export function netDepths(layers:HistologyLayer[]) {
  const inside = (i:number, fraction:number) => layers[i].top + (layers[i].bottom - layers[i].top)*fraction;
  return [inside(2,.58),inside(3,.68),inside(4,.68),HISTOLOGY_BOTTOM,540];
}
export const NET_UNITS_PER_MM = 6;
export function netWidth(mm:number) {
  return Math.max(12,mm*NET_UNITS_PER_MM);
}
