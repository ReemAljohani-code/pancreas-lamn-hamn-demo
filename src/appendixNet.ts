import {appendix} from './profiles';

// Project's appendiceal NET examples, CAP Appendix NET 5.0.0.0, p. 7.
// The selected finding is independent of the diameter. Drawing coordinates
// are used only to snap the handle to an example.
export const netExtents = [
  'Mucosa / submucosa',
  'Muscularis propria',
  'Subserosa / mesoappendix',
  'Peritoneal perforation',
  'Direct invasion of an adjacent organ',
] as const;
export type NetState = {sizeMm:number; extent:number};
export const NET_MIN_MM = 1;
export const NET_MAX_MM = 60;

export function clampSize(mm:number) {
  return Math.round(Math.max(NET_MIN_MM, Math.min(NET_MAX_MM, mm))*10)/10;
}
export function netPreset(index:number): NetState {
  const stage = appendix.net.stages[index];
  return {sizeMm:stage.sizeMm ?? 15, extent:stage.code==='pT4' ? 3 : stage.code==='pT3' ? 2 : 0};
}
export function netCategory({extent,sizeMm}:NetState) {
  if (extent >= 3) return 'pT4';
  if (extent === 2 || sizeMm > 40) return 'pT3';
  return sizeMm > 20 ? 'pT2' : 'pT1';
}
export function netStage(state: NetState) {
  const code = netCategory(state);
  const example = appendix.net.stages.find(item => item.code === code)!;
  const structure = netExtents[state.extent];
  const reason = state.extent < 2 ? example.summary
    : state.extent === 2 ? 'The illustrated extension reaches the subserosa or mesoappendix.'
    : state.extent === 3 ? 'The tumor perforates the peritoneum.'
    : 'The tumor directly invades an adjacent organ.';
  return {...example, structure, summary: Number((state.sizeMm / 10).toFixed(2)) + ' cm. ' + reason};
}
