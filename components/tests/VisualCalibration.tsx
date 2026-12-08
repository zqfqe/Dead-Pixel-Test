import React,{useState,useEffect} from 'react';
import {useFullscreenTest} from '../../hooks/useFullscreenTest';
import {attachEvidence,inspectionId} from '../../data/inspectionEvidence';
import {codeGray,gray,graySteps,nearBlack,nearWhite,gammaReference,lowGray} from '../../data/visualPatterns';
type Outcome='unrecorded'|'clear'|'issue'|'na';
const outcomeLabels:Record<Outcome,string>={unrecorded:'Not recorded',clear:'No issue observed',issue:'Issue observed',na:'Not applicable'};
type Pattern='black'|'white'|'gamma'|'neutral'|'steps'|'gradient'|'bleed'|'oled'|'bands'|'retention-gray'|'retention-color';
const calibration:{id:Pattern;name:string;guide:string}[]=[
{id:'black',name:'Near-black / brightness',guide:'With ordinary room lighting and normal screen brightness, look for separable dark patches. Adjust the monitor controls if needed; do not force every patch to be visible.'},
{id:'white',name:'Near-white / contrast',guide:'Look for distinguishable bright patches. Reduce contrast if several patches merge. Keep bright patterns brief.'},
{id:'gamma',name:'Gamma reference',guide:'Compare a fine black-white checker with its reference gray at your normal viewing distance. Browser scaling and color management affect the comparison; this is not a gamma measurement.'},
{id:'neutral',name:'Neutral gray / RGB reference',guide:'Look for an unwanted tint in neutral patches. RGB patches are reference signals only, not a colorimeter target.'},
{id:'steps',name:'21-step grayscale',guide:'Check whether neighboring steps remain distinguishable and neutral.'},
{id:'gradient',name:'Smooth gradient / banding',guide:'Look for visible abrupt bands in the continuous grayscale gradient. Browser rendering and panel processing can both contribute.'}];
const panel:{id:Pattern;name:string;guide:string}[]=[
{id:'bleed',name:'Black screen / backlight bleed',guide:'Use normal brightness in a dim room. Observe straight on and from a small angle. Angle-dependent glow may be IPS glow; fixed bright regions may have other causes. This does not diagnose panel defects.'},
{id:'oled',name:'OLED low-gray uniformity',guide:'Choose low-gray digital signal levels. Look for uneven regions or tint; these percentages are encoded RGB values, not measured luminance.'},
{id:'bands',name:'Low-gray vertical bands',guide:'Compare a uniform low gray with adjacent vertical reference strips. Mark suspected non-uniform areas on the solid pattern instead of confusing reference boundaries with defects.'},
{id:'black',name:'Near-black detail',guide:'Look for separable encoded dark patches at comfortable brightness. Merged patches may come from the signal or display settings.'},
{id:'retention-gray',name:'Mid-gray retention check',guide:'Look for persistent outlines of menus or logos on a neutral mid-gray field. A brief check cannot distinguish temporary retention from permanent burn-in.'},
{id:'retention-color',name:'Solid-color retention check',guide:'Inspect one red, green or blue field at ordinary brightness. Compare suspect outlines with the gray field.'},
...calibration.filter(s=>s.id==='steps'||s.id==='gradient')];
type Mark={pattern:string;code:number;x:number;y:number};
const button='min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100';
export default function VisualCalibration({mode='calibration'}:{mode?:'calibration'|'panel'}){
 const steps=mode==='calibration'?calibration:panel;
 const [index,setIndex]=useState(0),[level,setLevel]=useState(5),[gamma,setGamma]=useState(2.2);
 const [outcomes,setOutcomes]=useState<Partial<Record<Pattern,Outcome>>>({});
 const [retentionColor,setRetentionColor]=useState<'red'|'green'|'blue'>('red');
 const [before,setBefore]=useState<Record<string,string>>({}),[after,setAfter]=useState<Record<string,string>>({});
 const [seen,setSeen]=useState<string[]>([]),[conditions,setConditions]=useState(''),[marks,setMarks]=useState<Mark[]>([]),[marking,setMarking]=useState(false),[notice,setNotice]=useState('');
 const {isActive,startTest,stopTest}=useFullscreenTest();
 const step=steps[index];
 const stepCode=step.id==='bleed'?0:codeGray(level);
 useEffect(()=>{if(!isActive)return;const timer=window.setTimeout(stopTest,20000);return()=>window.clearTimeout(timer);},[isActive,step.id,stopTest]);
 const mark=(e:React.MouseEvent<HTMLDivElement>)=>{if(!marking||!['bleed','oled'].includes(step.id))return;const r=e.currentTarget.getBoundingClientRect();if(r.width<=0||r.height<=0)return;setMarks(old=>[...old.slice(-49),{pattern:step.id,code:stepCode,x:Math.round((e.clientX-r.left)/r.width*1000)/1000,y:Math.round((e.clientY-r.top)/r.height*1000)/1000}]);};
 const renderPattern=(id:Pattern)=>{
  if(id==='bleed'||id==='oled')return <div className="absolute inset-0" style={{background:gray(stepCode)}}/>;
  if(id==='retention-gray'||id==='retention-color')return <div className="absolute inset-0" style={{background:id==='retention-gray'?gray(128):({red:'#800000',green:'#008000',blue:'#000080'}[retentionColor])}}/>;
  if(id==='gradient')return <div className="absolute inset-0" style={{background:'linear-gradient(to right, #000, #fff)'}}/>;
  if(id==='gamma')return <div className="absolute inset-0 flex items-center justify-center gap-0 bg-[#333]"><div className="w-1/3 h-1/2" style={{backgroundColor:'#fff',backgroundImage:'conic-gradient(#000 25%,#fff 0 50%,#000 0 75%,#fff 0)',backgroundSize:'2px 2px'}}/><div className="w-1/3 h-1/2" style={{background:gray(gammaReference(gamma))}}/></div>;
  const colors=id==='black'?nearBlack.map(gray):id==='white'?nearWhite.map(gray):id==='steps'?graySteps.map(gray):id==='bands'?[0,1,2,5,10,20].map(p=>gray(codeGray(p))):['#505050','#808080','#B0B0B0','#B00000','#00B000','#0000B0'];
  return <div className="absolute inset-0 flex" style={{background:id==='white'?'#e0e0e0':'#000'}}>{colors.map((color,i)=><div key={i} className="flex-1 min-w-0" style={{background:color}}/>)}</div>;
 };
 const open=()=>{setSeen(old=>old.includes(step.id)?old:[...old,step.id]);setMarking(false);startTest();};
 const report=()=>({schemaVersion:1,kind:'visual_display_observations',certified:false,mode,created:new Date().toISOString(),conditions,viewed:seen,outcomes,before,after,marks});
 const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=mode+'-visual-observations.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <div className="space-y-4">
  <p className="text-sm leading-6 text-slate-600">Use brief visual comparisons at normal brightness. These patterns cannot measure physical luminance, color accuracy, native gamma or diagnose a panel. Every pattern closes after 20 seconds; Escape exits immediately.</p>
  <div className="rounded-xl border border-[#DCE3EA] bg-slate-50 p-3"><p className="text-sm font-semibold" role="status">{seen.length}/{steps.length} patterns opened · {steps.filter(s=>outcomes[s.id]&&outcomes[s.id]!=='unrecorded').length}/{steps.length} observations recorded</p><progress aria-label="Visual observations recorded" className="mt-2 w-full accent-[#31583F]" max={steps.length} value={steps.filter(s=>outcomes[s.id]&&outcomes[s.id]!=='unrecorded').length}/>{mode==='calibration'&&<p className="mt-2 text-xs text-slate-600">For SDR checks, consider disabling night-light filters, automatic brightness and dynamic contrast when suitable. Record original settings and change one setting at a time.</p>}</div>
  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Visual test steps">{steps.map((s,i)=><button key={s.id} type="button" aria-pressed={index===i} className={'min-h-[52px] rounded-xl border p-3 text-left text-sm '+(index===i?'border-[#31583F] bg-[#EDF5E9] font-semibold':'border-slate-200 bg-white')} onClick={()=>{setIndex(i);setMarking(false);}}><span className="text-xs font-mono text-slate-500">{String(i+1).padStart(2,'0')} · {outcomes[s.id]&&outcomes[s.id]!=='unrecorded'?'Recorded':seen.includes(s.id)?'Viewed':'Ready'}</span><br/>{s.name}</button>)}</div>
  <div className="rounded-xl border border-slate-200 p-4 md:p-5">
   <p className="text-xs font-semibold text-[#31583F]">STEP {index+1} / {steps.length}</p><h3 className="mt-1 text-lg font-bold">{step.name}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{step.guide}</p>
   {step.id==='oled'&&<fieldset className="mt-3"><legend className="text-sm font-semibold">Encoded gray level</legend><div className="mt-2 flex flex-wrap gap-2">{lowGray.map(p=><button key={p} type="button" aria-pressed={level===p} onClick={()=>setLevel(p)} className={button+(level===p?' ring-2 ring-[#31583F]':'')}>{p}%</button>)}</div><p className="mt-1 text-xs">RGB code {codeGray(level)} of 255; not percent luminance.</p></fieldset>}
   {step.id==='retention-color'&&<fieldset className="mt-3"><legend className="text-sm font-semibold">Retention comparison color</legend><div className="mt-2 flex flex-wrap gap-2">{(['red','green','blue'] as const).map(c=><button type="button" key={c} aria-pressed={retentionColor===c} className={button+(retentionColor===c?' ring-2 ring-[#31583F]':'')} onClick={()=>setRetentionColor(c)}>{c[0].toUpperCase()+c.slice(1)}</button>)}</div></fieldset>}
   {step.id==='gamma'&&<label className="mt-3 block text-sm">Reference gamma<select aria-label="Reference gamma" className="ml-2 min-h-[44px] rounded border border-slate-300 bg-white p-2" value={gamma} onChange={e=>setGamma(Number(e.target.value))}>{[1.8,2,2.2,2.4,2.6].map(g=><option key={g}>{g}</option>)}</select></label>}
   <div className="mt-4 relative h-24 overflow-hidden rounded-lg border border-slate-200" aria-hidden="true">{renderPattern(step.id)}</div>
   <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={open} className="min-h-[44px] rounded-lg bg-[#31583F] px-4 py-3 text-sm font-bold text-white">View full-screen pattern</button><button type="button" className={button} disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Previous pattern</button><button type="button" className={button} disabled={index===steps.length-1} onClick={()=>setIndex(i=>i+1)}>Next pattern</button></div>
   <label className="mt-4 block text-sm font-semibold">Step observation<select aria-label="Step observation" className="mt-1 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white p-2 font-normal" value={outcomes[step.id]||'unrecorded'} onChange={e=>setOutcomes(old=>({...old,[step.id]:e.target.value as Outcome}))}>{Object.entries(outcomeLabels).map(([key,label])=><option key={key} value={key} disabled={(key==='clear'||key==='issue')&&!seen.includes(step.id)}>{label}</option>)}</select></label>
   <div className="mt-4 grid gap-3 md:grid-cols-2">{([['Before adjustment',before,setBefore],['After adjustment',after,setAfter]] as const).map(([label,values,set])=><label key={label} className="text-sm font-semibold">{label}<textarea rows={2} maxLength={500} className="mt-1 block w-full rounded-lg border border-slate-300 p-2 font-normal" value={values[step.id]||''} onChange={e=>set(old=>({...old,[step.id]:e.target.value}))}/></label>)}</div>
  </div>
  <label className="block text-sm font-semibold">Viewing conditions (brightness, distance, angle, ambient light)<input className="mt-1 block min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm font-normal" value={conditions} maxLength={300} onChange={e=>setConditions(e.target.value)}/></label>
  {!!marks.length&&<div className="rounded-lg border border-slate-200 p-3 text-sm"><strong>{marks.length} manually marked positions</strong><ul className="mt-2 space-y-1">{marks.map((m,i)=><li key={i} className="flex justify-between gap-2">{m.pattern} · RGB {m.code} · {Math.round(m.x*100)}% x, {Math.round(m.y*100)}% y <button type="button" className="underline" onClick={()=>setMarks(old=>old.filter((_,j)=>i!==j))}>Remove {i+1}</button></li>)}</ul></div>}
  <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={!seen.length} onClick={download}>Export visual observations JSON</button>{inspectionId()&&<button type="button" className={button} disabled={!seen.length} onClick={()=>setNotice(attachEvidence(mode==='panel'?'uniformity':'calibration',`Visual ${mode}: ${seen.length}/${steps.length} patterns viewed; ${marks.length} marked positions. Conditions: ${conditions}; observations: ${steps.map(s=>s.name+': '+outcomeLabels[outcomes[s.id]||'unrecorded']+' '+(after[s.id]||before[s.id]||'')).join('; ')}`)?'Attached to inspection.':'Could not attach evidence.')}>Attach visual observations</button>}</div><p role="status" className="text-sm text-slate-600">{notice}</p>
  {isActive&&<div role="dialog" aria-label="Visual comparison pattern" aria-modal="true" className="fixed inset-0 z-[100] bg-black overflow-hidden">
    <div className="absolute inset-0" onClick={mark} data-testid="visual-pattern">{renderPattern(step.id)}{marking&&marks.filter(m=>m.pattern===step.id&&m.code===stepCode).map((m,i)=><span key={i} className="absolute block w-5 h-5 rounded-full border-2 border-yellow-400 pointer-events-none -translate-x-1/2 -translate-y-1/2" style={{left:m.x*100+'%',top:m.y*100+'%'}}/>)}</div>
    <div className="absolute flex flex-wrap items-center gap-2 left-3 top-[max(12px,env(safe-area-inset-top))] right-3 pointer-events-none"><button data-fullscreen-test-exit type="button" className="pointer-events-auto min-h-[44px] rounded-lg bg-neutral-900 text-white px-4 py-2 font-semibold" onClick={stopTest}>Exit pattern</button>{['bleed','oled'].includes(step.id)&&<button type="button" className="pointer-events-auto min-h-[44px] rounded-lg bg-neutral-900 text-white px-3 py-2" aria-pressed={marking} onClick={()=>setMarking(v=>!v)}>{marking?'Stop marking':'Mark suspect area'}</button>}<span className="bg-neutral-900 text-white text-xs p-2 rounded">{step.name} · 20s max</span></div>
  </div>}
 </div>;
}
