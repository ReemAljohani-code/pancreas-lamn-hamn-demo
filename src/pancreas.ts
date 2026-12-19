import type { StageResult } from "./types";
export const centimeters = (mm: number) => Number((mm / 10).toFixed(2));
export type Artery = "sma" | "celiac" | "hepatic";
export interface PancreasState {
  diameterMm: number;
  arteries: Artery[];
  portalVein: boolean;
  smv: boolean;
  duodenum: boolean;
}
export const arteryNames: Record<Artery, string> = {
  sma: "Superior mesenteric artery",
  celiac: "Celiac axis",
  hepatic: "Common hepatic artery",
};
export const initialPancreas: PancreasState = {
  diameterMm: 28,
  arteries: [],
  portalVein: false,
  smv: false,
  duodenum: false,
};
export function stagePancreas(s: PancreasState): StageResult {
  if (!Number.isFinite(s.diameterMm) || s.diameterMm <= 0)
    throw new RangeError(
      "Invasive tumor diameter must be a positive finite measurement.",
    );
  const caveat =
    s.portalVein || s.smv
      ? "Venous involvement may affect operative planning; it does not independently assign pT4."
      : s.duodenum
        ? "Duodenal extension does not independently raise pT in this size-based framework."
        : "pT category and surgical resectability are separate assessments.";
  if (s.arteries.length)
    return {
      category: "pT4",
      finding: `Confirmed involvement of the ${s.arteries.map((a) => arteryNames[a].toLowerCase()).join(" and ")}.`,
      structure: s.arteries.map((a) => arteryNames[a]).join(", "),
      next: "Remove all qualifying arterial involvement to return to a size-based category.",
      caveat,
    };
  const d = s.diameterMm;
  const category =
    d <= 5
      ? "pT1a"
      : d < 10
        ? "pT1b"
        : d <= 20
          ? "pT1c"
          : d <= 40
            ? "pT2"
            : "pT3";
  const next =
    d <= 5
      ? "A diameter above 0.5 cm reaches pT1b."
      : d < 10
        ? "A diameter of 1 cm reaches pT1c."
        : d <= 20
          ? "A diameter above 2 cm reaches pT2."
          : d <= 40
            ? "A diameter above 4 cm reaches pT3."
            : "Size alone does not reach pT4; qualifying arterial involvement is required.";
  return {
    category,
    finding: `Invasive tumor measures ${centimeters(d)} cm. No qualifying major artery is involved.`,
    structure: "Pancreatic invasive component",
    next,
    caveat,
  };
}
