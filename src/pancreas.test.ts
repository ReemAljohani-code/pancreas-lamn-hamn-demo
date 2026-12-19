import { describe, it, expect } from "vitest";
import { initialPancreas, stagePancreas } from "./pancreas";
import type { Artery } from "./pancreas";
describe("Pancreas · CAP linked PDF 4.3.0.0 / AJCC 8", () => {
  it.each([
    [0.1, "pT1a"],
    [4.999, "pT1a"],
    [5, "pT1a"],
    [5.001, "pT1b"],
    [9.999, "pT1b"],
    [10, "pT1c"],
    [10.001, "pT1c"],
    [19.999, "pT1c"],
    [20, "pT1c"],
    [20.001, "pT2"],
    [39.999, "pT2"],
    [40, "pT2"],
    [40.001, "pT3"],
    [80, "pT3"],
  ] as const)("size %s mm → %s", (diameterMm, category) =>
    expect(stagePancreas({ ...initialPancreas, diameterMm }).category).toBe(
      category,
    ),
  );
  it.each(["sma", "celiac", "hepatic"] as Artery[])(
    "%s overrides even a 1 mm primary",
    (a) =>
      expect(
        stagePancreas({ ...initialPancreas, diameterMm: 1, arteries: [a] })
          .category,
      ).toBe("pT4"),
  );
  it("multiple qualifying arteries retain pT4", () =>
    expect(
      stagePancreas({
        ...initialPancreas,
        arteries: ["sma", "celiac", "hepatic"],
      }).category,
    ).toBe("pT4"));
  it.each([5, 10, 20, 40, 60])(
    "vein/duodenum involvement does not override size %s",
    (diameterMm) => {
      expect(
        stagePancreas({
          ...initialPancreas,
          diameterMm,
          portalVein: true,
          smv: true,
          duodenum: true,
        }).category,
      ).toBe(stagePancreas({ ...initialPancreas, diameterMm }).category);
    },
  );
  it("removing only one of two arteries does not downstage", () =>
    expect(
      stagePancreas({ ...initialPancreas, arteries: ["hepatic"] }).category,
    ).toBe("pT4"));
  it.each([0, -1, NaN, Infinity, -Infinity])(
    "rejects invalid invasive measurement %s",
    (diameterMm) =>
      expect(() => stagePancreas({ ...initialPancreas, diameterMm })).toThrow(
        RangeError,
      ),
  );
});
