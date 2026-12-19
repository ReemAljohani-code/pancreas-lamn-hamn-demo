import {describe, expect, it} from 'vitest';
import {appendix} from './profiles';
import {histologyLayers,histologyStageDepth,snapHistologyDepthScenario} from './histologyGeometry';

for (const [id,profile] of Object.entries(appendix)) {
  const layers = histologyLayers(profile);
  const depths = profile.stages.map(stage => histologyStageDepth(stage,layers));
  describe(id, () => {
    it('keeps every category reachable in tissue order', () => {
      const indexes = id === 'lamn' ? [3,4,5,6] : [1,2,3,4,5,6];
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
}
