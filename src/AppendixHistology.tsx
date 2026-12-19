import {memo, useEffect, useId, useMemo, useRef, useState} from 'react';
import type {PointerEvent} from 'react';
import {Layers3, MoveVertical, Minus, Plus} from 'lucide-react';
import {histologyLayers,histologyStageDepth,snapHistologyDepthScenario,HISTOLOGY_TOP} from './histologyGeometry';
import type {HistologyLayer} from './histologyGeometry';
import type {ProtocolProfile, ReferenceStage} from './profiles';
import {netDepths, netWidth, NET_UNITS_PER_MM} from './histologyGeometry';
import {NET_MIN_MM, NET_MAX_MM, clampSize} from './appendixNet';
import {centimeters} from './pancreas';
import './ProtocolHistology.css';

// Original H&E-style tissue illustration. Geometry and textures use stable seeds:
// anatomy never deforms or changes its cellular pattern when a scenario changes.
const LEFT = 48, RIGHT = 648, FRONT = 340, HANDLE = 482;
const random = (n: number, seed = 1) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
const boundary = (y: number, reverse = false) => reverse
  ? `L${RIGHT} ${y - 4} C552 ${y - 7} 471 ${y} 430 ${y} H260 C195 ${y} 136 ${y - 5} ${LEFT} ${y - 4}`
  : `M${LEFT} ${y - 4} C136 ${y - 5} 195 ${y} 260 ${y} H430 C471 ${y} 552 ${y - 7} ${RIGHT} ${y - 4}`;
const band = (top: number, bottom: number) => boundary(top) + boundary(bottom, true) + 'Z';
const tissueColor = (l: HistologyLayer) => ({lining:'#d6b5ca',stroma:'#ecd9dc',muscle:'#c695a9',fat:'#e8decd',surface:'#c6acb0',bone:'#d7acb1',cavernous:'#d3a9b4',endometrium:'#d4b2c6',adjacent:'#d2b9b1'}[l.kind]);
const glandPaths = [
  'M-11-8C-15-16-5-19-1-12C2-7 3-9 7-14C14-20 19-11 13-4C9 0 5 0 6 6C10 17 2 20-3 12C-5 8-2 4-7 3C-16 2-18-4-11-8Z',
  'M-6-19C3-22 8-15 5-7C3-2 13 0 11 7C9 13 2 11 3 17C2 23-7 21-9 14C-12 7-5 3-7-3C-12-11-13-15-6-19Z',
  'M-13-8C-11-16-4-13 0-16C7-20 14-12 10-6C8-2 16 0 13 6C10 12 5 8 1 14C-4 20-13 12-10 5C-8 0-17-1-13-8Z',
  'M-16-3C-19-9-10-14-4-9C1-5 4-13 10-10C19-5 13 3 7 3C2 4 2 12-4 12C-13 12-9 4-16-3Z',
];

function StromalDetail({top,bottom,seed=1}:{top:number;bottom:number;seed?:number}) {
  const rows = Math.ceil((bottom-top)/9);
  return <>{Array.from({length:rows*9},(_,i) => {
    const x=LEFT-20+(i%9)*77, y=top+Math.floor(i/9)*9+random(i,seed)*5;
    return <g key={i}><path d={`M${x} ${y}q22-8 43 1t39 2m-80 1q22-7 43 1t39 2`} fill="none" stroke={i%4===0?'#fbefeb':'#ba96ad'} strokeWidth={i%4===0?1.7:.55} opacity=".5"/><ellipse cx={x+29} cy={y+5} rx="2.25" ry=".65" fill="#8b6687" opacity=".62" transform={`rotate(-18 ${x+29} ${y+5})`}/></g>;
  })}<path d={`M105 ${top+(bottom-top)*.67}C160 ${top+(bottom-top)*.36} 192 ${top+(bottom-top)*.89} 242 ${top+(bottom-top)*.59}M475 ${top+(bottom-top)*.64}C530 ${top+(bottom-top)*.33} 554 ${top+(bottom-top)*.77} 606 ${top+(bottom-top)*.47}`} stroke="#c193a1" strokeWidth="4.5" opacity=".6" fill="none"/><path d={`M105 ${top+(bottom-top)*.67}C160 ${top+(bottom-top)*.36} 192 ${top+(bottom-top)*.89} 242 ${top+(bottom-top)*.59}M475 ${top+(bottom-top)*.64}C530 ${top+(bottom-top)*.33} 554 ${top+(bottom-top)*.77} 606 ${top+(bottom-top)*.47}`} stroke="#fff0eb" strokeWidth="1.8" fill="none"/></>;
}
function MuscleDetail({top,bottom,vertical=false}:{top:number;bottom:number;vertical?:boolean}) {
  return <>{Array.from({length:Math.ceil((bottom-top)/3.8)},(_,i) => {
    const y=top+i*3.8;
    return <g key={i}><path d={`M36 ${y}C176 ${y-5} 238 ${y+5} 364 ${y+1}S525 ${y-5} 665 ${y-2}`} stroke={i%3===0?'#efcdd3':'#966986'} strokeWidth={i%3===0?1.4:.55} fill="none" opacity=".5"/>{Array.from({length:14},(_,j)=><ellipse key={j} cx={51+j*43+random(i*14+j,3)*20} cy={y+random(i*14+j,7)*3} rx={vertical?1.1:2.6} ry={vertical?2.6:.55} fill="#795172" opacity=".5"/>)}</g>;
  })}</>;
}
function Glands({top,bottom,gastric=false,seed=1}:{top:number;bottom:number;gastric?:boolean;seed?:number}) {
  const h=bottom-top;
  return <>{Array.from({length:38},(_,i)=>{
    const x=LEFT+7+i*16, lean=(random(i,seed)-.5)*5,base=bottom-6-random(i,8)*5,width=5.1+random(i,9)*1.1;
    return <g key={i}><path d={`M${x-width} ${top}C${x-width-lean} ${top+h*.3} ${x-width+lean} ${base-13} ${x-width+lean} ${base-7}Q${x+lean} ${base+4} ${x+width+lean} ${base-7}C${x+width+lean} ${base-13} ${x+width-lean} ${top+h*.3} ${x+width} ${top}`} fill={gastric?'#d6a7bc':'#c4a3bf'} stroke="#96739b" strokeWidth=".55"/><path d={`M${x-1.7} ${top}C${x-lean-2} ${top+h*.3} ${x+lean-2} ${base-14} ${x+lean-1.5} ${base-7}Q${x+lean} ${base-3} ${x+lean+1.5} ${base-7}C${x+lean+2} ${base-14} ${x-lean+2} ${top+h*.3} ${x+1.7} ${top}Z`} fill="#fcf0e9"/>{Array.from({length:Math.max(3,Math.floor(h/6))},(_,j)=>{
      const y=top+6+j*5.8;if(y>base-7)return null;const shift=lean*Math.sin((y-top)/h*Math.PI);
      return <g key={j}><ellipse cx={x-width+1.2+shift} cy={y} rx=".8" ry="1.5" fill="#694a72"/><ellipse cx={x+width-1.2+shift} cy={y+1.1} rx=".8" ry="1.5" fill="#78547e"/>{(i+j)%2===0&&<><ellipse cx={x-2.6+shift} cy={y} rx="1.3" ry="1.9" fill={gastric?'#edcad2':'#ecdee7'}/><ellipse cx={x+2.6+shift} cy={y+2} rx="1.35" ry="1.9" fill="#eee0e7"/></>}</g>;
    })}</g>;
  })}</>;
}
const Tissue = memo(function Tissue({id,layers,hidden}:{id:string;layers:HistologyLayer[];hidden:string[]}) {
  const glandBase=layers.find(l=>/Lamina propria/i.test(l.name))?.bottom??HISTOLOGY_TOP+95;
  return <><defs><linearGradient id={`${id}-muscle`} x2="0" y2="1"><stop stopColor="#d3a5b0"/><stop offset=".64" stopColor="#bb8aa2"/><stop offset="1" stopColor="#d5adb7"/></linearGradient><linearGradient id={`${id}-stroma`} x2=".8" y2="1"><stop stopColor="#ead5d9"/><stop offset="1" stopColor="#f0e2de"/></linearGradient>{layers.map(l=><clipPath key={l.name} id={`${id}-layer-${l.index}`}><path d={band(l.top,l.bottom)}/></clipPath>)}</defs>
  {layers.map(l=> <g key={l.name} className="ph-layer-art" data-layer={l.name} opacity={hidden.includes(l.name)?.07:1}>
    {l.kind==='adjacent'?<g><path d="M243 537C287 496 383 486 446 512Q495 530 521 558L239 562Z" fill="#d9c0b8" stroke="#af8e9c" strokeWidth=".8"/>{Array.from({length:8},(_,i)=><path key={i} d={`M${257+i*3} ${536+i*3.1}Q355 ${495+i*6} ${464+i*5} ${534+i*3}`} stroke="#bd9da6" strokeWidth=".65" fill="none"/>)}</g>:<g clipPath={`url(#${id}-layer-${l.index})`}>
      <path d={band(l.top,l.bottom)} fill={l.kind==='muscle'?`url(#${id}-muscle)`:l.kind==='stroma'?`url(#${id}-stroma)`:tissueColor(l)} stroke="#b59aac" strokeWidth=".45"/>
      {l.kind==='muscle'&&<MuscleDetail top={l.top} bottom={l.bottom} vertical={/Outer/.test(l.name)}/>}
      {l.kind==='stroma'&&<StromalDetail top={l.top} bottom={l.bottom} seed={l.index+1}/>}
      {l.kind==='lining'&&<Glands top={HISTOLOGY_TOP} bottom={glandBase-12}/>}
      {/Lamina propria/.test(l.name)&&<><Glands top={HISTOLOGY_TOP} bottom={l.bottom-12}/><g opacity=".8"><MuscleDetail top={l.bottom-11} bottom={l.bottom}/></g></>}
      {l.kind==='surface'&&<><path d={boundary(l.top+2)} fill="none" stroke="#997a92" strokeWidth="1.5"/><path d={boundary(l.top+4)} fill="none" stroke="#eee0d9" strokeWidth="1.3"/>{Array.from({length:28},(_,i)=><ellipse key={i} cx={55+i*22} cy={l.top+2} rx="2.1" ry=".65" fill="#82677f"/>)}</>}
      {Array.from({length:l.kind==='muscle'?35:70},(_,i)=><ellipse key={i} cx={LEFT+random(i,l.index+17)*600} cy={l.top+random(i,l.index+21)*(l.bottom-l.top)} rx=".65" ry=".9" fill="#826180" opacity=".27"/>)}
    </g>}
  </g>)}</>;
});

function TumorProfile({x,y,variant,scale,net}:{x:number;y:number;variant:number;scale:number;net:boolean}) {
  const d=glandPaths[variant%4];
  if (net) return <g transform={`translate(${x} ${y}) rotate(${variant*47%110-55}) scale(${scale})`}>
    <path d={d} transform="scale(1.12)" fill="#e6cbd5" opacity=".65"/>
    <path d={d} fill="#b28fae" stroke="#8e638b" strokeWidth=".6"/>
    {Array.from({length:23},(_,i)=>{
      const angle=i*2.399, r=3+random(i,variant+2)*10;
      return <circle key={i} cx={Math.cos(angle)*r} cy={Math.sin(angle)*r} r="1.35" fill="#795179" opacity=".9"/>;
    })}
  </g>;
  return <g transform={`translate(${x} ${y}) rotate(${variant*47}) scale(${scale})`}><path d={d} fill="#e6e0f0" stroke="#b7a7c3" strokeWidth=".7" opacity=".9"/><path d={d} transform="scale(.81)" fill="none" stroke="#c4b1d0" strokeWidth="1.3" strokeDasharray="2 5"/><ellipse cx="5" cy="-5" rx="3.2" ry="1.8" fill="#b99bbc"/></g>;
}
function Tumor({id,stage,depth,width,netOrigin}:{
  id:string; stage:ReferenceStage; depth:number; width:number; netOrigin?:number
}) {
  const net = netOrigin !== undefined;
  const inSitu=stage.visualCue==="in-situ",origin=netOrigin ?? HISTOLOGY_TOP;
  const h=Math.max(18,depth-origin), rows=Math.ceil(h/25), columns=19;
  const surfacePath=`M${FRONT-71} 100C${FRONT-42} 96 ${FRONT-17} 107 ${FRONT+9} 101S${FRONT+47} 101 ${FRONT+72} 100L${FRONT+56} 192Q${FRONT} 207 ${FRONT-65} 191Z`;
  return <g data-testid="reference-histology-tumor" data-pattern={net?'neuroendocrine':'mucin'} data-width={width} data-depth={depth}>
    <defs><linearGradient id={`${id}-lesion`} x1="0" x2="0" y1="100" y2="220" gradientUnits="userSpaceOnUse"><stop stopColor="#ddc2d2"/><stop offset=".6" stopColor="#e7d3db" stopOpacity=".96"/><stop offset="1" stopColor="#e7d3db" stopOpacity="0"/></linearGradient><clipPath id={`${id}-lesion-clip`}><rect x={FRONT-width/2} y={origin-9} width={width} height={Math.max(20,h+9)}/></clipPath></defs>
      <g clipPath={`url(#${id}-lesion-clip)`}>{!net && <path d={surfacePath} fill={`url(#${id}-lesion)`}/>}
      {Array.from({length:rows*columns},(_,i)=>{const row=Math.floor(i/columns), col=i%columns,y=origin+9+row*25+(random(i,8)-.5)*10,x=FRONT+(col-(columns-1)/2)*22+Math.sin(row*.8)*4+(random(i,2)-.5)*7;if(y>depth-18||Math.abs(x-FRONT)>width/2+15)return null;if(row>3&&(random(i,6)<.18||(y>depth-42&&Math.abs(x-FRONT)>width*.3)))return null;return <TumorProfile net={net} key={i} x={x} y={y} scale={.58+random(i,4)*.2} variant={i}/>;})}
      {Array.from({length:Math.ceil(h/5)},(_,i)=>{const y=origin+i*5;return <path key={i} d={`M${FRONT-66} ${y}q28-8 58 0t71-2`} fill="none" stroke="#ad87a2" strokeWidth=".45" opacity={inSitu?.12:.15}/>;})}</g>
      {inSitu&&<g>{Array.from({length:74},(_,i)=><ellipse key={i} cx={FRONT-65+random(i,31)*130} cy={HISTOLOGY_TOP+3+random(i,32)*Math.max(6,h-5)} rx={1.1+random(i,3)*.55} ry="1.8" fill="#785078" opacity=".9"/>)}</g>}
      {!inSitu&&<><path d={`M${FRONT-4} ${depth-18}C${FRONT-11} ${depth-15} ${FRONT-6} ${depth-8} ${FRONT-4} ${depth-7}C${FRONT-6} ${depth-3} ${FRONT-3} ${depth} ${FRONT} ${depth}C${FRONT+6} ${depth} ${FRONT+8} ${depth-6} ${FRONT+4} ${depth-9}C${FRONT+11} ${depth-16} ${FRONT+4} ${depth-21} ${FRONT} ${depth-16}Z`} fill={!net?'#cebbdb':'#9b729a'}/>{!net?<path d={`M${FRONT-1} ${depth-14}q-4 5 1 8q-2 5 3 3q3-4-1-7q4-5-3-4`} fill="#efdadd"/>:<>{[-4,0,3,5].map((dx,i)=><ellipse key={dx} cx={FRONT+dx} cy={depth-12+i*3} rx="1" ry="1.5" fill="#624465"/>)}</>}</>}
  </g>;
}

function wrapLabel(text:string, max=21) { const words=text.split(' ');const lines:string[]=[];let line='';for(const word of words){if((line+' '+word).trim().length>max&&line){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines; }
function LayerLabels({layers,hidden}:{layers:HistologyLayer[];hidden:string[]}) {
  return layers.map(l=>{const y=l.top+(l.bottom-l.top)*.5;return <g key={l.name} opacity={hidden.includes(l.name)?.22:1}><path d={`M${l.kind==='adjacent'?500:630} ${y}L674 ${y+2}H690`} stroke="#91818c" strokeWidth=".85" fill="none"/>{l.kind!=='adjacent'&&<path d={`M632 ${y-2.5}l-7 2.5 7 2.5`} fill="#91818c"/>}<text x="705" y={y+6} className="ph-label">{wrapLabel(l.name).map((line,i)=><tspan key={i} x="705" dy={i?15:0}>{line}</tspan>)}</text></g>;});
}

interface Props {
  profile: ProtocolProfile;
  labels: boolean;
  index: number;
  onSelect: (i:number) => void;
  stage:ReferenceStage;
  sizeMm?:number;
  onResize:(mm:number)=>void;
}

export function AppendixHistology({profile, labels, index, stage, onSelect, sizeMm, onResize}:Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const [zoom,setZoom] = useState(1);
  const [scale,setScale] = useState(1);
  const [hidden,setHidden] = useState<string[]>([]);
  const [dragging,setDragging] = useState<'size'|'depth'|null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{pointer:number; offset:number; axis:'size'|'depth'} | null>(null);
  const layers = useMemo(() => histologyLayers(profile), [profile]);
  const net = sizeMm !== undefined;
  const depths = useMemo(() => net ? netDepths(layers) : profile.stages.map(item => histologyStageDepth(item,layers)),[net,layers,profile]);
  const depth = depths[index];
  const radius = Math.max(16, 17 / Math.max(.1,scale));
  const hit = Math.max(26, 24 / Math.max(.1,scale));
  const width = net ? netWidth(sizeMm) : 174;
  const handleX = Math.max(HANDLE, FRONT + width/2 + radius + 12);
  const sizeX = FRONT + width/2 + radius + 8;
  // Keep the two touch targets apart when the field is scaled down.
  const sizeY = Math.max(radius+12, depths[0] - Math.max(64,hit*2+12));
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 900));
    observer.observe(svg.current!);
    return () => observer.disconnect();
  }, []);
  function coords(event:PointerEvent<SVGElement>) {
    const point = svg.current!.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.current!.getScreenCTM()!.inverse());
  }
  function start(event:PointerEvent<SVGGElement>,axis:'size'|'depth') {
    if (drag.current || event.button !== 0) return;
    event.preventDefault();
    const point=coords(event);
    const offset=axis==='size' && net ? sizeMm - point.x*2/NET_UNITS_PER_MM : depth - point.y;
    drag.current = {pointer:event.pointerId, offset, axis};
    svg.current!.setPointerCapture(event.pointerId);
    setDragging(axis);
  }
  function move(event:PointerEvent<SVGSVGElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const point=coords(event);
    if (drag.current.axis==='size') onResize(clampSize(point.x*2/NET_UNITS_PER_MM + drag.current.offset));
    else onSelect(snapHistologyDepthScenario(depths, point.y + drag.current.offset));
  }
  function end(event:PointerEvent<SVGSVGElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    setDragging(null);
  }
  return <div className={'protocol-histology' + (dragging==='size'?' is-dragging is-resizing':dragging?' is-dragging':'')}>
    <div className="ph-tools">
      <details className="ph-layers">
        <summary><Layers3 size={15}/> Tissue layers · {layers.length-hidden.length} / {layers.length}</summary>
        <div className="ph-layer-list">{layers.map(({name}) =>
          <label key={name} data-hidden={hidden.includes(name)}>
            <input type="checkbox" checked={!hidden.includes(name)} onChange={e =>
              setHidden(e.target.checked ? hidden.filter(l=>l!==name) : [...hidden,name])}/>{name}
          </label>)}
        </div>
      </details>
      <div className="ph-zoom">
        <button aria-label="Zoom out" disabled={zoom<=1} onClick={()=>setZoom(zoom-.25)}><Minus size={15}/></button>
        <output>{zoom*100}%</output>
        <button aria-label="Zoom in" disabled={zoom>=2} onClick={()=>setZoom(zoom+.25)}><Plus size={15}/></button>
      </div>
    </div>
    <div className="ph-scroll">
      <svg ref={svg} className="ph-artwork" data-draggable={zoom===1} style={{width:zoom*100+'%'}} viewBox="0 0 900 620"
        role="group" aria-label="Appendiceal wall cross-section" onPointerMove={move}
        onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        <text x="338" y="52" textAnchor="middle" className="ph-caption">LUMINAL SURFACE</text>
        <Tissue id={id} layers={layers} hidden={hidden}/>
        <Tumor id={id} stage={stage} depth={depth} width={width} netOrigin={net ? layers[2].top-12 : undefined}/>
        {labels && <LayerLabels layers={layers} hidden={hidden}/>}
        <line x1={FRONT+10} x2={handleX-radius} y1={depth} y2={depth} stroke="#765271" strokeDasharray="4 3"/>
        <g className="ph-front" data-testid="reference-invasive-front" role="slider" tabIndex={0}
          aria-label="Tumor invasive front" aria-orientation="vertical"
          aria-valuemin={1} aria-valuemax={depths.length} aria-valuenow={index+1}
          aria-valuetext={stage.code+' · '+stage.structure} transform={'translate('+handleX+' '+depth+')'}
          onPointerDown={event=>start(event,'depth')} onKeyDown={event => {
            const keys:Record<string,number> = {ArrowUp:index-1,ArrowDown:index+1,Home:0,End:depths.length-1};
            if (!Object.hasOwn(keys,event.key)) return;
            event.preventDefault();
            onSelect(Math.max(0,Math.min(depths.length-1,keys[event.key])));
          }}>
          <title>Drag up or down to change depth</title>
          <circle r={hit} fill="transparent"/>
          <circle className="ph-handle-ring" r={radius} fill="#fffdfa" stroke="#895b7e" strokeWidth="1.4"/>
          <path d="M0-7V7M-3-4L0-7L3-4M-3 4L0 7L3 4" fill="none" stroke="#765271"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" transform={'scale('+radius/15+')'}/>
        </g>
        {net && <g>
          <path d={`M${FRONT-width/2} ${sizeY}h${width}m-${width} -5v10m${width}-10v10`} fill="none" stroke="#745072" strokeWidth="1.6"/>
          <rect x={FRONT-42} y={sizeY-33} width="84" height="24" rx="4" fill="#fffdfa" opacity=".96"/>
          <text x={FRONT} y={sizeY-16} textAnchor="middle" className="ph-size-text">{centimeters(sizeMm)} cm</text>
          <g className="ph-size-handle" role="slider" tabIndex={0} aria-label="Tumor size" aria-orientation="horizontal"
            aria-valuemin={centimeters(NET_MIN_MM)} aria-valuemax={centimeters(NET_MAX_MM)} aria-valuenow={centimeters(sizeMm)}
            aria-valuetext={centimeters(sizeMm)+' cm · '+stage.code} transform={`translate(${sizeX} ${sizeY})`}
            onPointerDown={event=>start(event,'size')} onKeyDown={event=>{
              const delta=event.shiftKey ? .1 : 1;
              const keys:Record<string,number>={ArrowLeft:sizeMm-delta,ArrowRight:sizeMm+delta,Home:NET_MIN_MM,End:NET_MAX_MM};
              if (!Object.hasOwn(keys,event.key)) return;
              event.preventDefault();
              onResize(clampSize(keys[event.key]));
            }}>
            <title>Drag horizontally to resize the tumor</title>
            <circle r={hit} fill="transparent"/>
            <circle className="ph-handle-ring" r={radius} fill="#fffdfa" stroke="#895b7e" strokeWidth="1.4"/>
            <path d="M-7 0H7M-4-3L-7 0L-4 3M4-3L7 0L4 3" fill="none" stroke="#765271" strokeWidth="1.7"
              strokeLinecap="round" strokeLinejoin="round" transform={'scale('+radius/15+')'}/>
          </g>
        </g>}
        <text x="48" y="591" className="ph-caption">H&amp;E-INSPIRED SCHEMATIC · TISSUE PROPORTIONS ARE ILLUSTRATIVE</text>
      </svg>
    </div>
    <div className="ph-hint"><MoveVertical size={15}/> {net ? 'Use ← and → for size, or ↑ and ↓ for depth.' : 'Drag the arrow up or down to change depth, or use the ↑ and ↓ keys.'}</div>
  </div>;
}
