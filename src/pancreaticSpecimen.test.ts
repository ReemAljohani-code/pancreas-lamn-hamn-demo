import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import {
  MM_PER_UNIT,
  HEAD,
  tumorLandmarks,
  prepareSpecimenGeometry,
  createTumorGeometry,
} from "./pancreaticSpecimen";

const data = readFileSync(
  new URL("./pancreas.glb", import.meta.url),
);
const gltf = await new GLTFLoader().parseAsync(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  "",
);
const gland = gltf.scene.getObjectByName("Pancreas") as Mesh;
const material = new MeshBasicMaterial({ side: 2 });
function anteriorAt(mesh: Mesh, x: number, y: number) {
  mesh.updateMatrixWorld();
  return new Raycaster(
    new Vector3(x, y, 3),
    new Vector3(0, 0, -1),
  ).intersectObject(mesh)[0]?.point.z;
}

describe("fixed pancreatic surface with independent tumor", () => {
  it("uses a calibrated native gland with a curved anterior head, not a cut disk", () => {
    gland.geometry.computeBoundingBox();
    expect(
      gland.geometry.boundingBox!.getSize(new Vector3()).x * MM_PER_UNIT,
    ).toBeCloseTo(143.75, 1);
    const mesh = new Mesh(gland.geometry, material);
    const center = anteriorAt(mesh, HEAD[0], HEAD[1])!;
    const edge = anteriorAt(mesh, HEAD[0] - 0.6, HEAD[1])!;
    expect(center).toBeGreaterThan(0.3);
    expect(center - edge).toBeGreaterThan(0.07);
    const positions = gland.geometry.getAttribute("position");
    let anterior = 0,
      flat = 0;
    for (let i = 0; i < positions.count; i++)
      if (positions.getX(i) < -0.92 && positions.getZ(i) > 0.115) {
        anterior++;
        if (Math.abs(positions.getZ(i) - 0.12) < 0.005) flat++;
      }
    expect(flat / anterior).toBeLessThan(0.08);
  });
  it.each([1, 5, 10, 20, 28, 40, 47.4, 60, 80])(
    "measures the independent %s mm tumor without changing any anatomy",
    (mm) => {
      const anatomy = gltf.scene.children.filter(
        (o): o is Mesh => o instanceof Mesh,
      );
      const originals = anatomy.map((o) =>
        Float32Array.from(o.geometry.getAttribute("position").array),
      );
      for (const cutaway of [false, true]) {
        const lesion = createTumorGeometry(mm, cutaway);
        const bounds = lesion.boundingBox!;
        const { tumorLeft, tumorRight, tumor } = tumorLandmarks(mm, cutaway);
        expect((bounds.max.x - bounds.min.x) * MM_PER_UNIT).toBeCloseTo(mm, 4);
        expect(bounds.min.x).toBeCloseTo(tumorLeft[0], 6);
        expect(bounds.max.x).toBeCloseTo(tumorRight[0], 6);
        expect(tumor[0]).toBeGreaterThan(tumorRight[0]);
        expect(bounds.getSize(new Vector3()).z).toBeGreaterThan(
          (mm / MM_PER_UNIT) * 0.25,
        );
        expect(
          Array.from(lesion.getAttribute("position").array).every(
            Number.isFinite,
          ),
        ).toBe(true);
        lesion.dispose();
      }
      anatomy.forEach((o, i) =>
        expect(
          Float32Array.from(o.geometry.getAttribute("position").array),
        ).toEqual(originals[i]),
      );
    },
  );
  it("keeps exterior preparation identical to the source and cutaway a separate solid section", () => {
    const whole = prepareSpecimenGeometry(gland.geometry);
    expect(whole.getAttribute("position").array).toEqual(
      gland.geometry.getAttribute("position").array,
    );
    expect(
      Array.from(whole.getAttribute("sectionFace").array).some(Boolean),
    ).toBe(false);
    let section: Mesh | undefined;
    gltf.scene.traverse((o) => {
      if (o instanceof Mesh && /cutaway/.test(o.name)) section = o;
    });
    const cut = prepareSpecimenGeometry(section!.geometry, true);
    expect(anteriorAt(new Mesh(cut, material), HEAD[0], HEAD[1])).toBeCloseTo(
      0.04,
      3,
    );
    expect(
      anteriorAt(new Mesh(whole, material), HEAD[0], HEAD[1]),
    ).toBeGreaterThan(0.3);
    whole.dispose();
    cut.dispose();
  });
});
