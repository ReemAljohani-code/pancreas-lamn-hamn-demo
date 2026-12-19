import data from './appendix.json';
export const appendix = data;
export type ProtocolProfile = typeof data[keyof typeof data];
export type ReferenceStage = ProtocolProfile['stages'][number];
