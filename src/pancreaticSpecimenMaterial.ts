import { MeshPhysicalMaterial } from "three";
import { tissueNoiseGLSL } from "./tissueMaterial";

/** Native lobulated gland. Its original colour and surface stay independent
 * of the lesion. Only the optional cutaway exposes procedural parenchyma. */
export function pancreaticSpecimenMaterial() {
  const material = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.65,
    clearcoat: 0.08,
    clearcoatRoughness: 0.65,
    color: 0xffffff,
    side: 2,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float sectionFace; varying float vSection; varying vec3 vSpecimen;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvSpecimen=position; vSection=sectionFace;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying float vSection; varying vec3 vSpecimen;
        ${tissueNoiseGLSL}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float broad=tissueFbm(vSpecimen*6.0), fine=tissueFbm(vSpecimen*130.0);
        vec3 nativeCut=mix(vec3(.39,.19,.10),vec3(.64,.37,.21),broad);
        nativeCut*=.92+.13*fine;
        float section=smoothstep(.25,.85,vSection);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.80+.16*broad+.08*fine),nativeCut,section);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float relief=fine*.0015;
        vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
        vec3 r1=cross(q1,normal),r2=cross(normal,q0); float det=dot(q0,r1);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2));`,
      );
  };
  material.customProgramCacheKey = () => "teaching-fixed-pancreas-2";
  return material;
}
