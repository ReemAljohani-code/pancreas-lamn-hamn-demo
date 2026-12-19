import {describe, expect, it} from 'vitest';
import {appendix} from './profiles';
import {histologyLayers,histologyStageDepth,snapHistologyDepthScenario,netDepths,netWidth} from './histologyGeometry';
import {netPreset,netCategory,netStage,netExtents,clampSize} from './appendixNet';

describe('HAMN', () => {
  const layers = histologyLayers(appendix.hamn);
  const depths = appendix.hamn.stages.map(stage => histologyStageDepth(stage,layers));
  it('keeps every category reachable in tissue order', () => {
    const indexes = [1,2,3,4,5,6];
    expect(depths).toHaveLength(indexes.length);
    depths.forEach((depth, i) => {
      expect(depth).toBeGreaterThan(layers[indexes[i]].top);
      expect(depth).toBeLessThan(layers[indexes[i]].bottom);
      expect(snapHistologyDepthScenario(depths,depth)).toBe(i);
    });
  });
  it('stops at the first and last scenarios', () => {
    expect(snapHistologyDepthScenario(depths,-100)).toBe(0);
    expect(snapHistologyDepthScenario(depths,999)).toBe(depths.length-1);
  });
});
describe('Appendiceal NET', () => {
  const layers = histologyLayers(appendix.net);
  const depths = netDepths(layers);
  it('keeps all extent stops available, including the separate pT4 findings', () => {
    expect(depths).toHaveLength(netExtents.length);
    depths.forEach((depth,i)=>{
      expect(snapHistologyDepthScenario(depths,depth)).toBe(i);
      expect(depth).toBeGreaterThan(layers[i+2].top);
      expect(depth).toBeLessThanOrEqual(layers[i+2].bottom + .001);
    });
  });
  it('matches every preset to the illustrated category',()=>{
    appendix.net.stages.forEach(({code},i)=>expect(netStage(netPreset(i)).code).toBe(code));
  });
  it.each([[20,'pT1'],[20.1,'pT2'],[40,'pT2'],[40.1,'pT3']] as const)(
    'applies diameter thresholds at %s mm across the two shallowest extents',(sizeMm,code)=>{
      for(const extent of [0,1])expect(netCategory({sizeMm,extent})).toBe(code);
    });
  it.each([[2,'pT3'],[3,'pT4'],[4,'pT4']] as const)('keeps extent %i independent of diameter',(extent,code)=>{
    for(const sizeMm of [1,15,21,60])expect(netCategory({sizeMm,extent})).toBe(code);
  });
  it('retains the authored drawing scale and cm precision',()=>{
    expect(netWidth(30)).toBe(netWidth(15)*2);
    expect(clampSize(20.09)).toBe(20.1);
    expect(clampSize(-1)).toBe(1);
    expect(clampSize(90)).toBe(60);
    expect(netStage({extent:0,sizeMm:20.1}).summary).toContain('2.01 cm');
  });
});
