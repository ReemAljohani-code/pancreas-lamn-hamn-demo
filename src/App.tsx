import {lazy, Suspense, useState, useEffect} from 'react';
import {Eye, Layers3, RotateCcw, ArrowUpRight} from 'lucide-react';
import {ThemeToggle} from './ThemeToggle';
import {Modal} from './Modal';
import {PancreasControls} from './PancreasControls';
import {StagePanel} from './StagePanel';
import {stagePancreas, initialPancreas} from './pancreas';
import {pancreasSource} from './sources';
import {appendix} from './profiles';
import type {ProtocolProfile, ReferenceStage} from './profiles';
import {netPreset, netStage} from './appendixNet';
import {NetControls} from './NetControls';
import {AppendixHistology} from './AppendixHistology';

const PancreasAnatomy = lazy(() => import('./PancreasAnatomy'));
const links = {pancreas:'Pancreas', net:'Appendiceal NET', hamn:'HAMN'};
type Module = keyof typeof links;
function activeModule():Module {
  const hash = location.hash.slice(1).toLowerCase();
  if (hash === 'pancreas' || hash === 'net' || hash === 'hamn') return hash;
  if (hash === 'lamn' || location.pathname.endsWith('/net.html')) return 'net';
  return 'pancreas';
}

function AppendixPanel({profile, stage}:{profile:ProtocolProfile; stage:ReferenceStage}) {
  return <aside className="stage-panel reference-panel" aria-label="Category reference">
    <div className="stage-result" aria-live="polite" aria-atomic="true">
      <div className="eyebrow"><span className="live-dot"/>pT CATEGORY</div>
      <div className="stage-value" data-testid="stage-category">{stage.code}</div>
      <div className="stage-divider"/>
      <h3>Illustrated criterion</h3>
      <p>{stage.summary}</p>
      <div className="structure-pill"><Layers3 size={14}/>{stage.structure}</div>
    </div>
    <div className="reference-scope"><h3>Scope</h3><p>{profile.scope}</p></div>
    <div className="clinical-note"><p>{profile.caveat}</p></div>
    <a className="reference-source" href={profile.source.url+'#page='+profile.source.pages} target="_blank" rel="noreferrer">
      CAP source · p. {profile.source.pages} <ArrowUpRight size={15}/>
    </a>
    <div className="review-label"><span/>Medical review pending</div>
  </aside>;
}

function Workspace({module}:{module:Module}) {
  const [labels, setLabels] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  const [pancreas, setPancreas] = useState(initialPancreas);
  const [transparent, setTransparent] = useState(false);
  const [cutaway, setCutaway] = useState(false);
  const [isolate, setIsolate] = useState(false);
  const [hamnIndex, setHamnIndex] = useState(0);
  const [net, setNet] = useState(() => netPreset(0));
  const profile = module === 'pancreas' ? null : appendix[module];
  const stage = module === 'net' ? netStage(net) : appendix.hamn.stages[hamnIndex];
  const index = profile?.stages.findIndex(item => item.code === stage.code) ?? 0;
  function select(next:number) {
    if (module === 'net') setNet(netPreset(next));
    else setHamnIndex(next);
  }
  function reset() {
    select(0);
    setLabels(true);
    setTransparent(false);
    setCutaway(false);
    setIsolate(false);
    setPancreas(initialPancreas);
    setResetKey(k => k+1);
  }
  return <>
    <div className="workspace-breadcrumb">{profile ? 'Gastrointestinal · Appendix' : 'Hepatopancreatobiliary · Pancreas'}</div>
    <section className="module-heading">
      <div className="module-title"><div>
        <h1>{profile?.name ?? 'Pancreatic ductal adenocarcinoma'}</h1>
        <div className="module-meta">{profile?.edition ?? pancreasSource.edition}</div>
      </div></div>
    </section>
    <div className="explorer-grid">
      <section className="anatomy-workspace" aria-label={links[module]+' interactive model'}>
        <div className="canvas-toolbar">
          <span><span className="live-dot"/>{profile ? 'Histology' : '3D spatial anatomy'}</span>
          <div>
            <button className="toolbar-button" aria-pressed={labels} onClick={() => setLabels(!labels)}><Eye size={15}/>Labels</button>
            <button className="toolbar-button" onClick={reset}><RotateCcw size={15}/>Reset</button>
          </div>
        </div>
        {profile ? <>
          <div className="reference-controls">
            <span className="eyebrow">EXPLORE A CATEGORY</span>
            <div className="reference-stage-tabs" role="group" aria-label="Category scenarios">
              {profile.stages.map((stage,i) =>
                <button key={stage.code} className={index===i?'active':''} aria-pressed={index===i} onClick={()=>select(i)}>{stage.code}</button>)}
            </div>
            <div className="reference-control-bottom">
              <span>{index+1} / {profile.stages.length}</span>
              <button disabled={index===0} onClick={()=>select(index-1)}>Previous</button>
              <button disabled={index===profile.stages.length-1} onClick={()=>select(index+1)}>Next</button>
            </div>
            {module === 'net' && <NetControls key={resetKey} value={net} onChange={setNet}/>}
          </div>
          <AppendixHistology key={resetKey} profile={profile} labels={labels} stage={stage}
            index={module === 'net' ? net.extent : index}
            onSelect={i=> module === 'net' ? setNet({...net,extent:i}) : select(i)}
            sizeMm={module === 'net' ? net.sizeMm : undefined}
            onResize={mm=>setNet({...net,sizeMm:mm})}/>
        </> : <>
          <PancreasControls key={resetKey} state={pancreas} onChange={setPancreas}
            transparent={transparent} setTransparent={setTransparent} cutaway={cutaway}
            setCutaway={setCutaway} isolate={isolate} setIsolate={setIsolate}/>
          <Suspense fallback={<div className="model-loading">Loading pancreas…</div>}>
            <PancreasAnatomy state={pancreas} onChange={setPancreas} transparent={transparent}
              cutaway={cutaway} isolate={isolate} labels={labels} resetKey={resetKey}/>
          </Suspense>
        </>}
        <div className="canvas-bottom">
          <span className="tumor-key"><i/>{profile ? stage.structure : 'Invasive tumor'}</span>
          <span className="model-review">CAP {profile?.source.version ?? pancreasSource.version}</span>
        </div>
      </section>
      {profile ? <AppendixPanel profile={profile} stage={stage}/> : <StagePanel result={stagePancreas(pancreas)}/>}
    </div>
  </>;
}

export default function App() {
  const [module,setModule] = useState(activeModule);
  const [about,setAbout] = useState(false);
  useEffect(() => {
    const navigate = () => { setModule(activeModule()); setAbout(false); window.scrollTo(0,0); };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  return <div className="app-shell demo">
    <a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>Skip to anatomy</a>
    <header className="app-header">
      <nav aria-label="Modules">
        {(Object.keys(links) as Module[]).map(key =>
          <a key={key} href={'#'+key} aria-current={module===key?'page':undefined}>{links[key]}</a>)}
        <button onClick={()=>setAbout(true)}>About &amp; sources</button>
      </nav>
      <div className="header-meta">
        <div className="creator-credit"><span>Developed by</span><strong>Reem Aljohani</strong></div>
        <ThemeToggle/>
      </div>
    </header>
    <main id="main-content" className="main-content" tabIndex={-1}>
      <Workspace key={module} module={module}/>
      <footer className="page-footer">
        <span>Developed by Reem Aljohani · Educational use</span>
        <button onClick={()=>setAbout(true)}>About &amp; sources</button>
      </footer>
    </main>
    {about && <Modal title="About & sources" onClose={()=>setAbout(false)}>
      <div className="source-content">
        <p>Developed by <strong>Reem Aljohani</strong>.</p>
        <p>Rotate the pancreas and drag the tumor edge, or enter its diameter in centimeters. In either appendix diagram, drag vertically to explore depth. In Appendiceal NET, drag horizontally or enter a size to change the tumor diameter independently.</p>
        <h3>College of American Pathologists protocols</h3>
        <p><a href={pancreasSource.url+'#page=9'} target="_blank" rel="noreferrer">Pancreas (Exocrine) · {pancreasSource.version}</a><br/>
          {pancreasSource.edition} · pp. {pancreasSource.pages}<br/>{pancreasSource.note}</p>
        <p><a href={appendix.net.source.url+'#page=7'} target="_blank" rel="noreferrer">Appendix NET · {appendix.net.source.version}</a>
          <br/>{appendix.net.edition} · p. {appendix.net.source.pages}</p>
        <p><a href={appendix.hamn.source.url+'#page=8'} target="_blank" rel="noreferrer">Appendix · {appendix.hamn.source.version}</a>
          <br/>{appendix.hamn.edition} · p. {appendix.hamn.source.pages}</p>
        <p>These illustrations are for education only. The examples are separate scenarios. Medical and anatomical review is pending. Do not use the models for patient care or treatment decisions.</p>
      </div>
    </Modal>}
  </div>;
}
