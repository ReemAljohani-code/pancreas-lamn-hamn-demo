import pancreasUrl from "./pancreas.glb?url";
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentRef, ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import {
  Color,
  Mesh,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  Vector3,
} from "three";
import { addTissueSurface } from "./tissueMaterial";
import { pancreaticSpecimenMaterial } from "./pancreaticSpecimenMaterial";
import {
  MM_PER_UNIT,
  MODEL_MIN_MM,
  MODEL_MAX_MM,
  tumorLandmarks,
  prepareSpecimenGeometry,
  createTumorGeometry,
} from "./pancreaticSpecimen";
import { MoveHorizontal, Rotate3D } from "lucide-react";
import { arteryNames, centimeters } from "./pancreas";
import type { Artery, PancreasState } from "./pancreas";

type Point = [number, number, number];
type Projection = Record<string, { x: number; y: number; visible: boolean }>;
type Props = {
  state: PancreasState;
  onChange: (s: PancreasState) => void;
  transparent: boolean;
  cutaway: boolean;
  isolate: boolean;
  labels: boolean;
  resetKey: number;
};
const vesselPositions: Record<Artery, Point> = {
  sma: [-0.54, -0.68, -0.2],
  celiac: [0.05, 1.4, -0.45],
  hepatic: [-1.36, 1.29, 0.05],
};
const organLabels: Record<string, { position: Point; label: string }> = {
  tail: { position: [1.85, 0.6, 0.25], label: "Tail" },
  body: { position: [0.38, 0.65, 0.32], label: "Body" },
  head: { position: [-1.75, -0.68, 0.18], label: "Head" },
  duodenum: { position: [-2.5, 0.5, 0.3], label: "Duodenum" },
  bile: { position: [-1.38, 1.83, 0.25], label: "Common bile duct" },
  duct: { position: [0.8, 0.24, 0.28], label: "Pancreatic duct" },
};

/** Preserve the whole specimen in narrow canvases without changing orbit state. */
function FitAnatomy() {
  const { camera, size } = useThree();
  useEffect(() => {
    camera.zoom = Math.min(1.1, size.width / size.height / 1.35);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/** Project labels into a DOM layer owned by the main React root.
 * This avoids separate Html roots racing the R3F unmount lifecycle. */
function ProjectLabels({
  points,
  onProjection,
}: {
  points: Record<string, Point>;
  onProjection: (p: Projection) => void;
}) {
  const previous = useRef("");
  const vector = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    const result: Projection = {};
    for (const [key, p] of Object.entries(points)) {
      vector.set(...p).project(camera);
      result[key] = {
        x: Math.round((vector.x + 1) * size.width * 5) / 10,
        y: Math.round((1 - vector.y) * size.height * 5) / 10,
        visible: vector.z >= -1 && vector.z <= 1,
      };
    }
    const signature = JSON.stringify(result);
    if (signature !== previous.current) {
      previous.current = signature;
      onProjection(result);
    }
  });
  return null;
}

function AnatomyScene({
  state,
  transparent,
  cutaway,
  isolate,
  onStart,
  onMove,
  onStop,
  dragging,
}: Pick<Props, "state" | "transparent" | "cutaway" | "isolate"> & {
  onStart: (x: number, y: number) => void;
  onMove: (x: number, y: number) => void;
  onStop: () => void;
  dragging: boolean;
}) {
  const gltf = useGLTF(pancreasUrl);
  const organ = useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const name = o.name.replaceAll("_", " ");
      const gland = /Pancreas|Uncinate/.test(name);
      o.geometry = prepareSpecimenGeometry(o.geometry, /cutaway/.test(name));
      o.material = gland
        ? pancreaticSpecimenMaterial()
        : addTissueSurface(
            (o.material as MeshStandardMaterial).clone(),
            /Duodenum/.test(name) ? "bowel" : "vessel",
          );
    });
    return scene;
  }, [gltf]);
  useEffect(() => {
    organ.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const name = o.name.replaceAll("_", " ");
      const gland = /Pancreas|Uncinate/.test(name),
        section = /cutaway/.test(name);
      if (gland) o.visible = cutaway ? section : !section;
      const gut = /Duodenum/.test(name);
      const material = o.material as MeshStandardMaterial;
      material.transparent = (transparent && gland) || isolate;
      material.opacity = gland
        ? isolate
          ? 0.1
          : transparent
            ? 0.18
            : 1
        : isolate && gut
          ? 0.1
          : 1;
      material.depthWrite = !material.transparent;
      material.side = 2;
      material.needsUpdate = true;
      if (gland) return;
      const selection: Record<string, { active: boolean; at: Point }> = {
        "Superior mesenteric artery": {
          active: state.arteries.includes("sma"),
          at: vesselPositions.sma,
        },
        "Celiac axis": {
          active: state.arteries.includes("celiac"),
          at: vesselPositions.celiac,
        },
        "Common hepatic artery": {
          active: state.arteries.includes("hepatic"),
          at: vesselPositions.hepatic,
        },
        "Portal vein": { active: state.portalVein, at: [-0.9, 0.7, -0.3] },
        "Superior mesenteric vein": {
          active: state.smv,
          at: [-0.98, -1, -0.18],
        },
        Duodenum: { active: state.duodenum, at: [-2.45, -0.35, 0.05] },
      };
      const selected = selection[name.replace(/ \d+$/, "")];
      const uniforms = material.userData.involvement;
      uniforms.active.value = selected?.active ? 1 : 0;
      if (selected) uniforms.point.value.set(...selected.at);
    });
  }, [organ, transparent, cutaway, isolate, state]);
  useEffect(
    () => () => {
      organ.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          (o.material as MeshStandardMaterial).dispose();
        }
      });
    },
    [organ],
  );
  const lesionGeometry = useMemo(
    () => createTumorGeometry(state.diameterMm, cutaway),
    [state.diameterMm, cutaway],
  );
  const lesionMaterial = useMemo(
    () =>
      addTissueSurface(
        new MeshPhysicalMaterial({
          color: 0xffffff,
          clearcoat: 0.16,
          clearcoatRoughness: 0.45,
          vertexColors: true,
          roughness: 0.64,
          side: 2,
        }),
        "tumor",
      ),
    [],
  );
  useEffect(() => () => lesionGeometry.dispose(), [lesionGeometry]);
  useEffect(() => () => lesionMaterial.dispose(), [lesionMaterial]);
  function meshDown(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    (
      e.target as unknown as { setPointerCapture: (n: number) => void }
    ).setPointerCapture(e.pointerId);
    onStart(e.clientX, e.clientY);
  }
  return (
    <>
      <ambientLight intensity={0.4} />
      <hemisphereLight args={["#fff9ef", "#796c62", 0.75]} />
      <directionalLight position={[-3, 5, 7]} intensity={2.1} />
      <directionalLight
        position={[3, -2, 2]}
        intensity={0.55}
        color="#dde7f0"
      />
      <primitive object={organ} />
      <mesh
        name="Independent pancreatic tumor"
        visible={!isolate}
        geometry={lesionGeometry}
        material={lesionMaterial}
        onPointerDown={meshDown}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          if (dragging) {
            e.stopPropagation();
            onMove(e.clientX, e.clientY);
          }
        }}
        onPointerUp={onStop}
        onPointerCancel={onStop}
      />
    </>
  );
}
class ModelBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="model-error">
        <Rotate3D size={32} />
        <h3>3D view unavailable</h3>
        <p>
          This browser could not initialize WebGL. All staging and anatomical
          involvement controls remain available above.
        </p>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function PancreasAnatomy(props: Props) {
  const { state, onChange, labels } = props;
  const [dragging, setDragging] = useState(false);
  const [projection, setProjection] = useState<Projection>({});
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const pointer = useRef<{
    x: number;
    y: number;
    size: number;
    ux: number;
    uy: number;
    pixelsPerMm: number;
  } | null>(null);
  const project = useCallback((p: Projection) => setProjection(p), []);
  const points = useMemo(() => {
    const base = {
      ...Object.fromEntries(
        Object.entries(organLabels).map(([id, l]) => [id, l.position]),
      ),
      ...vesselPositions,
      portal: [-0.89, 1.63, -0.25] as Point,
      smv: [-0.98, -1.6, -0.22] as Point,
    };
    return {
      ...base,
      ...tumorLandmarks(state.diameterMm, props.cutaway),
      rulerStart: [0.85, -1.8, 0.15] as Point,
      rulerEnd: [0.85 + 20 / MM_PER_UNIT, -1.8, 0.15] as Point,
    };
  }, [state.diameterMm, props.cutaway]);
  useEffect(() => {
    controls.current?.reset();
    pointer.current = null;
    setDragging(false);
  }, [props.resetKey]);
  const start = (x: number, y: number) => {
    const left = projection.tumorLeft,
      right = projection.tumorRight;
    const dx = right ? right.x - left.x : 1,
      dy = right ? right.y - left.y : 0;
    const length = Math.hypot(dx, dy);
    pointer.current = {
      x,
      y,
      size: state.diameterMm,
      ux: length > 2 ? dx / length : 1,
      uy: length > 2 ? dy / length : 0,
      pixelsPerMm: Math.max(0.35, length / state.diameterMm),
    };
    setDragging(true);
  };
  const move = (x: number, y: number) => {
    if (!pointer.current) return;
    const p = pointer.current,
      along = (x - p.x) * p.ux + (y - p.y) * p.uy;
    onChange({
      ...state,
      diameterMm: Math.max(
        MODEL_MIN_MM,
        Math.min(
          MODEL_MAX_MM,
          Math.round((p.size + (2 * along) / p.pixelsPerMm) * 10) / 10,
        ),
      ),
    });
  };
  const stop = () => {
    pointer.current = null;
    setDragging(false);
  };
  const toggle = (a: Artery) =>
    onChange({
      ...state,
      arteries: state.arteries.includes(a)
        ? state.arteries.filter((v) => v !== a)
        : [...state.arteries, a],
    });
  const at = (key: string) => ({
    left: projection[key]?.x ?? 0,
    top: projection[key]?.y ?? 0,
    visibility: (projection[key]?.visible ? "visible" : "hidden") as
      "visible" | "hidden",
  });
  return (
    <div
      className="pancreas-canvas"
      data-view={props.cutaway ? "cutaway" : "surface"}
    >
      <ModelBoundary>
        <Canvas
          camera={{ position: [-0.25, 0.15, 8.7], fov: 40 }}
          dpr={[1, 2]}
          gl={{ antialias: true, localClippingEnabled: true }}
          onCreated={({ gl }) => gl.setClearColor(new Color("#f7f6f2"))}
        >
          <FitAnatomy />
          <Suspense fallback={null}>
            <AnatomyScene
              {...props}
              onStart={start}
              onMove={move}
              onStop={stop}
              dragging={dragging}
            />
            <ProjectLabels points={points} onProjection={project} />
          </Suspense>
          <OrbitControls
            ref={controls}
            enabled={!dragging}
            enablePan={false}
            minDistance={4.5}
            maxDistance={11}
            target={[-0.25, 0.05, 0]}
            maxPolarAngle={Math.PI * 0.82}
            minPolarAngle={Math.PI * 0.18}
          />
        </Canvas>
      </ModelBoundary>
      <div className="anatomy-overlays">
        <svg
          className="specimen-measurements"
          aria-label="Specimen measurements"
          data-testid="specimen-measurements"
        >
          {projection.tumorLeft && projection.tumorRight && (
            <g className="lesion-caliper">
              <line
                x1={projection.tumorLeft.x}
                y1={projection.tumorLeft.y}
                x2={projection.tumorRight.x}
                y2={projection.tumorRight.y}
              />
              {[projection.tumorLeft, projection.tumorRight].map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="2" />
              ))}
              <line
                className="handle-leader"
                x1={projection.tumorRight.x}
                y1={projection.tumorRight.y}
                x2={projection.tumor?.x}
                y2={projection.tumor?.y}
              />
            </g>
          )}
          {projection.rulerStart && projection.rulerEnd && (
            <g className="specimen-ruler" data-testid="specimen-ruler">
              <line
                x1={projection.rulerStart.x}
                y1={projection.rulerStart.y}
                x2={projection.rulerEnd.x}
                y2={projection.rulerEnd.y}
              />
              {[projection.rulerStart, projection.rulerEnd].map((p, i) => (
                <line key={i} x1={p.x} x2={p.x} y1={p.y - 4} y2={p.y + 4} />
              ))}
              <text
                x={(projection.rulerStart.x + projection.rulerEnd.x) / 2}
                y={(projection.rulerStart.y + projection.rulerEnd.y) / 2 + 17}
              >
                2 cm
              </text>
            </g>
          )}
        </svg>
        <div
          className="projected-label lesion-measurement"
          style={at("tumor")}
          data-testid="lesion-measurement"
        >
          {centimeters(state.diameterMm)} cm
        </div>
        <div className="projected-label" style={at("tumor")}>
          <button
            className="tumor-resize"
            data-testid="tumor-resize"
            role="slider"
            aria-label="Tumor diameter"
            aria-valuemin={centimeters(MODEL_MIN_MM)}
            aria-valuemax={centimeters(MODEL_MAX_MM)}
            aria-valuenow={centimeters(state.diameterMm)}
            aria-valuetext={`${centimeters(state.diameterMm)} centimeters`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              start(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => move(e.clientX, e.clientY)}
            onPointerUp={stop}
            onPointerCancel={stop}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                onChange({
                  ...state,
                  diameterMm: Math.max(
                    1,
                    Math.min(
                      80,
                      state.diameterMm + (e.key === "ArrowRight" ? 1 : -1),
                    ),
                  ),
                });
              }
            }}
          >
            <MoveHorizontal size={15} />
          </button>
        </div>
        {labels &&
          Object.entries(organLabels).map(([id, l]) => (
            <div
              className="projected-label"
              data-anatomy-landmark={id}
              style={at(id)}
              key={id}
            >
              <span className="model-label">{l.label}</span>
            </div>
          ))}
        {(Object.keys(vesselPositions) as Artery[]).map((a) => (
          <div className="projected-label" style={at(a)} key={a}>
            <button
              className={
                "vessel-target " +
                (state.arteries.includes(a) ? "involved" : "")
              }
              aria-label={`Toggle ${arteryNames[a]} involvement`}
              aria-pressed={state.arteries.includes(a)}
              onClick={() => toggle(a)}
              title="Model pathologically confirmed arterial involvement"
            >
              <i />
              {labels
                ? a === "sma"
                  ? "SMA"
                  : a === "celiac"
                    ? "Celiac axis"
                    : "Common hepatic artery"
                : ""}
            </button>
          </div>
        ))}
        {labels && (
          <>
            <div className="projected-label" style={at("portal")}>
              <button
                className={
                  "vein-target " + (state.portalVein ? "involved" : "")
                }
                aria-pressed={state.portalVein}
                onClick={() =>
                  onChange({ ...state, portalVein: !state.portalVein })
                }
              >
                Portal vein
              </button>
            </div>
            <div className="projected-label" style={at("smv")}>
              <button
                className={"vein-target " + (state.smv ? "involved" : "")}
                aria-pressed={state.smv}
                onClick={() => onChange({ ...state, smv: !state.smv })}
              >
                SMV
              </button>
            </div>
          </>
        )}
      </div>
      <div className="specimen-note">
        {props.cutaway
          ? "Pancreatic cutaway"
          : "Pancreatic surface · tumor overlay"}
      </div>
      <div className="view-orientation">
        {props.cutaway ? "ANTERIOR SECTION" : "ANTERIOR VIEW"}{" "}
        <span>R → L</span>
      </div>
      <div className="canvas-hint">
        <Rotate3D size={16} />
        <span>
          Rotate anatomy · Drag tumor edge to resize · Select a vessel
        </span>
      </div>
    </div>
  );
}
