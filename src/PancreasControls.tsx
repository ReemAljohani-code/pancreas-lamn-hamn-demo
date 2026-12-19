import {useState} from "react";
import type { PancreasState, Artery } from "./pancreas";
import { arteryNames, centimeters } from "./pancreas";
import { MODEL_MIN_MM, MODEL_MAX_MM } from "./pancreaticScale";

function Chip({
  label,
  text,
  checked,
  onChange,
}: {
  label: string;
  text: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={`control-chip ${checked ? "is-active" : ""}`}>
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{text}</span>
    </label>
  );
}
export function PancreasControls({
  state,
  onChange,
  transparent,
  setTransparent,
  cutaway,
  setCutaway,
  isolate,
  setIsolate,
}: {
  state: PancreasState;
  onChange: (v: PancreasState) => void;
  transparent: boolean;
  setTransparent: (v: boolean) => void;
  cutaway: boolean;
  setCutaway: (v: boolean) => void;
  isolate: boolean;
  setIsolate: (v: boolean) => void;
}) {
  // Keep partial values such as "0." editable during decimal entry.
  const [draft, setDraft] = useState<string | null>(null);
  const current = centimeters(state.diameterMm);
  const min = centimeters(MODEL_MIN_MM), max = centimeters(MODEL_MAX_MM);
  function resize(cm: number) {
    if (Number.isFinite(cm) && cm >= min && cm <= max)
      onChange({...state, diameterMm: Math.round(cm * 100) / 10});
  }
  return (
    <div className="anatomy-console" aria-label="Pancreatic anatomy controls">
      <div className="console-row">
        <label className="console-diameter">
          Diameter
          <input
            type="number" inputMode="decimal"
            aria-label="Invasive tumor diameter in centimeters"
            min={min} max={max} step="0.01"
            value={draft ?? current}
            onChange={e => { setDraft(e.currentTarget.value); resize(e.currentTarget.valueAsNumber); }}
            onBlur={e => {
              const cm = e.currentTarget.valueAsNumber;
              if (Number.isFinite(cm)) resize(Math.max(min, Math.min(max, cm)));
              setDraft(null);
            }}
            onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
          />
          <span>cm</span>
        </label>
        <div className="console-views" role="group" aria-label="Anatomy view">
          <Chip
            label="Transparent organ"
            text="Transparent"
            checked={transparent}
            onChange={setTransparent}
          />
          <Chip
            label="Anatomical cutaway"
            text="Cutaway"
            checked={cutaway}
            onChange={setCutaway}
          />
          <Chip
            label="Isolate vessels"
            text="Vessels"
            checked={isolate}
            onChange={setIsolate}
          />
        </div>
      </div>
      <div className="console-invasion">
        <div
          className="vessel-chip-group"
          role="group"
          aria-label="Major arterial invasion"
        >
          <span className="console-label">
            Arteries <b>pT4</b>
          </span>
          {(Object.keys(arteryNames) as Artery[]).map((a) => (
            <Chip
              key={a}
              label={arteryNames[a]}
              text={{ sma: "SMA", celiac: "Celiac", hepatic: "CHA" }[a]}
              checked={state.arteries.includes(a)}
              onChange={(v) =>
                onChange({
                  ...state,
                  arteries: v
                    ? [...state.arteries, a]
                    : state.arteries.filter((x) => x !== a),
                })
              }
            />
          ))}
        </div>
        <div
          className="vessel-chip-group"
          role="group"
          aria-label="Other anatomical involvement"
        >
          <span className="console-label">Other</span>
          <Chip
            label="Portal vein involvement"
            text="Portal vein"
            checked={state.portalVein}
            onChange={(v) => onChange({ ...state, portalVein: v })}
          />
          <Chip
            label="Superior mesenteric vein involvement"
            text="SMV"
            checked={state.smv}
            onChange={(v) => onChange({ ...state, smv: v })}
          />
          <Chip
            label="Duodenal involvement"
            text="Duodenum"
            checked={state.duodenum}
            onChange={(v) => onChange({ ...state, duodenum: v })}
          />
        </div>
      </div>
      <p className="console-footnote">
        Select confirmed invasion. Venous or duodenal involvement alone does not
        establish pT4.
        {state.diameterMm === MODEL_MAX_MM &&
          " The model displays up to 8 cm."}
      </p>
    </div>
  );
}
