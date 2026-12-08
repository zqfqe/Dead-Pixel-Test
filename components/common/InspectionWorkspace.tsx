import React,{useState,useEffect} from 'react';
const KEY='deadpixeltest-inspections-v1';
const tools=[
 ['pixels','Dead pixels','/'],['burn','Image retention / burn-in','/image-retention-test'],['refresh','Refresh rate / frame skipping','/tests/refresh-rate'],['motion','Ghosting / motion','/tests/response-time'],['uniformity','Screen uniformity','/tests/uniformity'],['color','Gradients / color banding','/tests/color-gradient'],['touch','Touchscreen','/tools/touch'],['resolution','Resolution','/screen-resolution-test']
] as const;
const profiles={monitor:['pixels','uniformity','refresh','motion','color','resolution'],phone:['pixels','burn','touch','uniformity','resolution'],laptop:['pixels','uniformity','refresh','color','resolution'],tv:['pixels','burn','uniformity','motion','color']} as const;
type Profile=keyof typeof profiles;
type Status='untested'|'clear'|'issue'|'na';
type Session={id:string;created:string;profile:Profile;device:string;conditions:string;checks:Record<string,{status:Status;note:string}>};
const empty=(profile:Profile):Session=>({id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36),created:new Date().toISOString(),profile,device:'',conditions:'',checks:{}});
const labels:Record<Status,string>={untested:'Not tested',clear:'No issue observed',issue:'Issue observed',na:'Not applicable'};
function read():Session[]{try{const parsed:unknown=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(parsed)?parsed.filter((x):x is Session=>!!x&&typeof x.id==='string'&&typeof x.created==='string'&&Object.prototype.hasOwnProperty.call(profiles,x.profile)&&typeof x.device==='string'&&typeof x.conditions==='string'&&!!x.checks&&typeof x.checks==='object').slice(0,20):[];}catch{return [];}}
export default function InspectionWorkspace(){
 const [saved,setSaved]=useState<Session[]>([]);
 const [draft,setDraft]=useState<Session|null>(null);
 const [profile,setProfile]=useState<Profile>('monitor');
 const [message,setMessage]=useState('');
 const [compare,setCompare]=useState('');
 useEffect(()=>{setSaved(read());},[]);
 const persist=(next:Session[])=>{try{localStorage.setItem(KEY,JSON.stringify(next));setSaved(next);return true;}catch{setMessage('Local storage unavailable or full. Export JSON to retain your record.');return false;}};
 const update=(key:string,status:Status,note:string)=>setDraft(old=>old?{...old,checks:{...old.checks,[key]:{status,note}}}:old);
 const save=()=>{if(!draft)return;const next=[draft,...read().filter(x=>x.id!==draft.id)].slice(0,20);if(persist(next))setMessage('Saved on this browser. Up to 20 sessions are retained.');};
 const exportJson=()=>{if(!draft)return;const url=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1,kind:'user_observed_device_inspection',certified:false,session:draft},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='device-inspection.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const previous=saved.find(x=>x.id===compare&&x.id!==draft?.id);
 const field='w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900';
 const button='rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100';
 return <div className="space-y-4 text-slate-900">
  <p className="text-sm text-slate-600">Open the existing tests in another tab, then record your own observations here. Nothing is uploaded by this workspace. Results are not hardware certification or warranty decisions.</p>
  <div className="flex flex-wrap gap-2 items-end">
   <label className="text-sm font-semibold">Device type<select className={field} value={profile} onChange={e=>setProfile(e.target.value as Profile)}><option value="monitor">Monitor</option><option value="phone">Phone / tablet</option><option value="laptop">Laptop</option><option value="tv">TV</option></select></label>
   <button type="button" className={button} onClick={()=>{if(draft&&!window.confirm('Start a new session? Unsaved changes will be discarded.'))return;setDraft(empty(profile));setCompare('');setMessage('New local session. Save explicitly when ready.');}}>Start inspection</button>
   <label className="text-sm font-semibold">Saved sessions<select className={field} value="" onChange={e=>{const s=saved.find(x=>x.id===e.target.value);if(s&&(!draft||window.confirm('Open saved session? Unsaved changes will be discarded.'))){setDraft(s);setProfile(s.profile);setCompare('');setMessage('Opened saved session.');}}}><option value="">Open a session…</option>{saved.map(s=><option key={s.id} value={s.id}>{s.device||s.profile} · {new Date(s.created).toLocaleDateString()}</option>)}</select></label>
  </div>
  {draft&&<div className="space-y-4" data-testid="inspection-session">
   <div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-semibold">Device alias<input className={field} maxLength={100} value={draft.device} onChange={e=>setDraft({...draft,device:e.target.value})} placeholder="e.g. Desk monitor"/></label><label className="text-sm font-semibold">Test conditions<input className={field} maxLength={300} value={draft.conditions} onChange={e=>setDraft({...draft,conditions:e.target.value})} placeholder="Brightness, OS scaling, display mode"/></label></div>
   <label className="text-sm font-semibold">Compare saved session<select className={field} value={compare} onChange={e=>setCompare(e.target.value)}><option value="">No comparison</option>{saved.filter(s=>s.id!==draft.id).map(s=><option key={s.id} value={s.id}>{s.device||s.profile} · {new Date(s.created).toLocaleDateString()}</option>)}</select></label>
   <p className="text-sm font-semibold">{(profiles[draft.profile] as readonly string[]).filter(k=>draft.checks[k]&&draft.checks[k].status!=='untested').length}/{profiles[draft.profile].length} checks recorded · {new Date(draft.created).toLocaleString()}</p>
   {tools.filter(([key])=>(profiles[draft.profile] as readonly string[]).includes(key)).map(([key,label,path])=>{const item=draft.checks[key]||{status:'untested' as Status,note:''};return <div key={key} className="rounded-xl border border-slate-200 p-3 space-y-2"><div className="flex flex-wrap justify-between gap-2"><strong>{label}</strong><a className="text-blue-700 underline" href={path} target="_blank" rel="noopener noreferrer">Open test in new tab</a></div><label className="text-sm">Observation<select className={field} value={item.status} onChange={e=>update(key,e.target.value as Status,item.note)}>{Object.entries(labels).map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label><label className="text-sm">Notes<input className={field} maxLength={500} value={item.note} onChange={e=>update(key,item.status,e.target.value)}/></label>{previous&&<p className="text-xs text-slate-600 break-words">Previous: {labels[previous.checks[key]?.status||'untested']||'Unknown'} {previous.checks[key]?.note||''}</p>}</div>;})}
   <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={save}>Save session</button><button type="button" className={button} onClick={exportJson}>Export session JSON</button><button type="button" className={button} onClick={()=>{if(window.confirm('Delete this saved session and close it?')&&persist(read().filter(s=>s.id!==draft.id))){setDraft(null);setCompare('');setMessage('Session deleted.');}}}>Delete session</button></div>
  </div>}
  {saved.length>0&&<button type="button" className={button} onClick={()=>{if(window.confirm('Delete all saved inspection sessions?')&&persist([])){setDraft(null);setCompare('');setMessage('All saved sessions deleted.');}}}>Clear all saved sessions</button>}
  <p role="status" className="text-sm text-slate-600">{message}</p>
 </div>;
}
