import React,{useEffect,useState} from 'react';
import {attachEvidence,inspectionId} from '../../data/inspectionEvidence';
// Original 128×32, 10-bit full-range AVIF, BT.2020 nonconstant luminance, SMPTE ST 2084.
// Encoded grayscale patches at nominal 100, 200, 400, 600 cd/m² (not measured output).
// ffprobe verified yuv444p10le, pc, bt2020nc, smpte2084, bt2020.
const PQ='data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAnAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAACAAAAAIAAAABBwaXhpAAAAAAMKCgoAAAAMYXYxQ4EgQAAAAAATY29scm5jbHgACQAQAAmAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAvbWRhdAoJOBk//bwkQCZAMhoQAABUJVgr6QlQQL/Pl//6HHf83e433GXBLg==';
// Original 192x32, six reference patches. ffprobe and decoded 10-bit samples verified.
const HIGH_PQ='data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAwAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAADAAAAAIAAAABBwaXhpAAAAAAMKCgoAAAAMYXYxQ4EgQAAAAAATY29scm5jbHgACQAQAAmAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAA4bWRhdAoJOB0v/t4SIBMgMiMQAABUJVgr6QlQQL/Pl//6HHf83e433GXBLVCYT3j0RlT3sA==';
export default function HDRCheck(){
 const [cap,setCap]=useState({display:'Unknown',video:'Unknown',gamut:'Unknown'});
 const [show,setShow]=useState(false);
 const [mode,setMode]=useState<'pq'|'compare'|'gamut'>('pq');
 const [observations,setObservations]=useState<Record<string,string>>({});
 const [highlights,setHighlights]=useState(false);
 const [seen,setSeen]=useState<string[]>([]);
 const [p3Supported,setP3Supported]=useState(false);
 const observation=observations[mode]||'';
 const levels=highlights?[100,200,400,600,800,1000]:[100,200,400,600];
 const [decode,setDecode]=useState('Not attempted');
 const [notice,setNotice]=useState('');
 const [linked,setLinked]=useState(false);
 const download=()=>{const report={schemaVersion:1,kind:'browser_hdr_visual_observations',certified:false,created:new Date().toISOString(),capabilities:cap,p3CssSyntaxSupported:p3Supported,referenceModesOpened:seen,selectedPQReferences:levels,decodeStatus:decode,observations};const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='hdr-visual-observations.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};
 useEffect(()=>{
  setLinked(Boolean(inspectionId()));
  setP3Supported(typeof CSS!=='undefined'&&CSS.supports('color','color(display-p3 1 0 0)'));
  const queries=['(dynamic-range: high)','(dynamic-range: standard)','(video-dynamic-range: high)','(video-dynamic-range: standard)','(color-gamut: rec2020)','(color-gamut: p3)','(color-gamut: srgb)'].map(q=>matchMedia(q));
  const read=()=>setCap({display:queries[0].matches?'High reported':queries[1].matches?'Standard reported':'Unknown',video:queries[2].matches?'High reported':queries[3].matches?'Standard reported':'Unknown',gamut:queries[4].matches?'Rec.2020 reported':queries[5].matches?'P3 reported':queries[6].matches?'sRGB reported':'Unknown'});
  read();queries.forEach(q=>q.addEventListener?.('change',read));window.addEventListener('resize',read);
  return()=>{queries.forEach(q=>q.removeEventListener?.('change',read));window.removeEventListener('resize',read);};
 },[]);
 useEffect(()=>{if(!show)return;const stop=()=>setShow(false);const hidden=()=>{if(document.hidden)stop();};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')stop();};const timer=window.setTimeout(stop,15000);document.addEventListener('visibilitychange',hidden);window.addEventListener('keydown',escape);return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('keydown',escape);};},[show]);
 return <div className="lab-workbench space-y-4" data-workbench="hdr">
  <p className="text-sm text-slate-600">Browser-reported capabilities are not proof that HDR is active. Color-gamut queries do not measure panel coverage or accuracy.</p>
  <dl className="lab-instrument-metrics grid gap-3 sm:grid-cols-3">{[['Display dynamic range',cap.display],['Video dynamic range',cap.video],['Reported gamut',cap.gamut]].map(([k,v])=><div key={k} className="lab-metric rounded-xl border border-slate-200 p-4"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-2 font-semibold text-slate-900">{v}</dd></div>)}</dl>
  <fieldset className="lab-mode-switch rounded-xl border border-slate-200 p-3"><legend className="px-2 text-sm font-semibold">Reference mode</legend><div className="lab-hdr-mode-options flex flex-wrap gap-2">{(['pq','compare','gamut'] as const).map(m=><button key={m} type="button" disabled={show} aria-pressed={mode===m} onClick={()=>{setMode(m);setDecode('Not attempted');}} className={'min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm '+(mode===m?'bg-[#EDF5E9] font-bold':'bg-white')}>{({pq:'PQ highlights',compare:'SDR / PQ reference',gamut:'Gamut reference'})[m]}</button>)}</div></fieldset>
  {mode!=='gamut'&&<fieldset className="flex flex-wrap items-center gap-3 text-sm"><legend className="font-semibold">Encoded PQ reference</legend><label><input type="radio" name="pq-levels" checked={!highlights} disabled={show} onChange={()=>{setHighlights(false);setDecode('Not attempted');}}/> 100–600 nominal nits</label><label><input type="radio" name="pq-levels" checked={highlights} disabled={show} onChange={()=>{setHighlights(true);setDecode('Not attempted');}}/> 100–1000 nominal nits</label></fieldset>}
  {mode==='gamut'&&<p className="text-sm text-slate-600">CSS Display-P3 syntax: {p3Supported?'supported':'unavailable'}. Syntax support does not establish wide-gamut output.</p>}
  <button type="button" className="lab-primary min-h-[44px] rounded-lg bg-[#31583F] px-4 py-2 font-semibold text-white" onClick={()=>{if(show){setShow(false);}else{setDecode(mode==='gamut'?'PQ image not used in gamut mode':'Loading PQ image');setSeen(old=>old.includes(mode)?old:[...old,mode]);setShow(true);}}}>{show?'Hide HDR pattern':mode==='gamut'?'Show gamut reference (15 seconds)':'Show HDR PQ pattern (15 seconds)'}</button>
  {show&&mode==='compare'&&<div className="lab-hdr-reference max-w-sm rounded-xl border border-slate-200 bg-black p-3 text-white"><p className="mb-2 text-xs">SDR encoded RGB reference (not matched luminance)</p><div className="grid h-16 grid-cols-4">{[128,170,212,255].map(n=><div key={n} style={{backgroundColor:'rgb('+n+','+n+','+n+')'}}/>)}</div><div className="grid grid-cols-4 text-center text-xs">{[128,170,212,255].map(n=><span key={n}>{n}</span>)}</div></div>}
  {show&&mode==='gamut'&&<div className="max-w-sm rounded-xl border border-slate-200 bg-white p-3"><p className="text-xs text-slate-600">CSS sRGB and Display-P3 reference (may be clipped or mapped). No measured gamut coverage.</p>{['red','green','blue'].map((name,i)=><div key={name} className="mt-2 grid grid-cols-2 gap-1"><div className="h-12 rounded" style={{backgroundColor:['rgb(255,0,0)','rgb(0,255,0)','rgb(0,0,255)'][i]}}/><div className="h-12 rounded border border-slate-300" style={{backgroundColor:['color(display-p3 1 0 0)','color(display-p3 0 1 0)','color(display-p3 0 0 1)'][i]}}/></div>)}<div className="grid grid-cols-2 text-center text-xs"><span>sRGB</span><span>Display-P3 (if supported)</span></div></div>}
  {show&&mode!=='gamut'&&<div className="max-w-sm rounded-xl border border-slate-200 bg-black p-3 text-white"><img src={highlights?HIGH_PQ:PQ} width={highlights?192:128} height={32} className="w-full h-auto" alt={'Encoded PQ grayscale patches: '+levels.join(', ')+' nominal nits'} onLoad={()=>setDecode('AVIF decoded; output HDR not verified')} onError={()=>{setDecode('AVIF decoding unavailable');setShow(false);}}/><div className="mt-2 grid text-center text-xs" style={{gridTemplateColumns:'repeat('+levels.length+',minmax(0,1fr))'}}>{levels.map(n=><span key={n}>{n}</span>)}</div></div>}
  <p role="status" data-testid="hdr-decode" className="text-sm font-medium text-slate-700">{decode}</p>
  <p className="text-sm text-slate-600">The original 10-bit AVIF uses BT.2020 / PQ. Numbers label encoded reference luminance only, not actual screen nits. SDR tone mapping can make the pattern visible even without HDR. Use ordinary brightness; the small pattern closes automatically. Do not use it to calibrate brightness or certify a panel.</p>
  <label className="block text-sm font-semibold">Visual observations<textarea className="mt-1 block w-full rounded-lg border border-slate-300 p-2 font-normal" rows={2} maxLength={500} value={observation} onChange={e=>setObservations(old=>({...old,[mode]:e.target.value}))} placeholder="Which patches look distinct? Any apparent clipping or tint?"/></label>
  <button type="button" className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold" onClick={download}>Export HDR observations JSON</button>
  {linked&&<button type="button" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold" onClick={()=>setNotice(attachEvidence('hdr',`Display: ${cap.display}; video: ${cap.video}; gamut: ${cap.gamut}; ${decode}; modes opened ${seen.join(', ')}; selected reference ${levels.join('/')}; visual notes ${Object.entries(observations).map(([k,n])=>k+': '+n).join('; ')}`)?'HDR observations attached.':'Could not attach.')}>Attach to inspection</button>}
  {notice&&<p role="status">{notice}</p>}
 </div>;
}
