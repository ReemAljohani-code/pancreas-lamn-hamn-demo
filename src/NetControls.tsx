import {useState} from 'react';
import {clampSize,netExtents,NET_MIN_MM,NET_MAX_MM} from './appendixNet';
import type {NetState} from './appendixNet';
import {centimeters} from './pancreas';

export function NetControls({value,onChange}:{value:NetState;onChange:(next:NetState)=>void}) {
  const [draft,setDraft] = useState<string|null>(null);
  const min = centimeters(NET_MIN_MM), max = centimeters(NET_MAX_MM);
  const resize = (cm:number) => onChange({...value,sizeMm:clampSize(cm*10)});
  return <div className="net-controls">
    <label className="console-diameter">Tumor size
      <input type="number" inputMode="decimal" min={min} max={max} step="0.01"
        aria-label="Tumor size in centimeters" value={draft ?? centimeters(value.sizeMm)}
        onChange={e=>{
          setDraft(e.currentTarget.value);
          const cm = e.currentTarget.valueAsNumber;
          if (cm >= min && cm <= max) resize(cm);
        }}
        onBlur={e=>{
          const cm = e.currentTarget.valueAsNumber;
          if (Number.isFinite(cm)) resize(cm);
          setDraft(null);
        }}
        onKeyDown={e=>{if (e.key==='Enter') e.currentTarget.blur();}}/>
      cm
    </label>
    <label className="extent-select">Extent
      <select aria-label="Tumor extent" value={value.extent} onChange={e=>onChange({...value,extent:Number(e.target.value)})}>
        {netExtents.map((item,i)=><option key={item} value={i}>{item}</option>)}
      </select>
    </label>
    <p>Drag ↔ to resize the tumor ({min}–{max} cm) and ↕ to change its depth.</p>
  </div>;
}
