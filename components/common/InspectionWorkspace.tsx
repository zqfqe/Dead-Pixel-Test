import React,{useState,useEffect} from 'react';
import {readEvidence,clearEvidence,clearAllEvidence,type InspectionEvidence} from '../../data/inspectionEvidence';
const KEY='deadpixeltest-inspections-v1';
const tools=[
 ['pixels','Dead pixels','/'],['burn','Image retention / burn-in','/image-retention-test'],['refresh','Refresh rate / frame skipping','/tests/refresh-rate'],['motion','Ghosting / motion','/tests/response-time'],['uniformity','Screen uniformity','/tests/uniformity'],['color','Gradients / color banding','/tests/color-gradient'],['touch','Touchscreen','/tools/touch'],['resolution','Resolution','/screen-resolution-test'],['hdr','HDR capability','/screen-contrast-test#hdr-test'],['calibration','Visual color calibration','/screen-contrast-test#monitor-calibration'],['webcam','Webcam & Mic','/tools/webcam'],['speaker','Speaker & Headphones','/tools/speaker-test'],['mic','Microphone Monitor','/hear-myself'],['bluetooth-delay','Bluetooth Audio Delay','/bluetooth-delay-test'],['keyboard','Keyboard Test','/tools/keyboard'],['controller','Controller Test','/tools/controller']
] as const;
const profiles={monitor:['pixels','uniformity','refresh','motion','color','resolution','hdr','calibration'],phone:['pixels','burn','touch','uniformity','resolution'],laptop:['pixels','uniformity','refresh','color','resolution'],tv:['pixels','burn','uniformity','motion','color','hdr'],gaming:['pixels','uniformity','refresh','motion','resolution','hdr'],design:['pixels','uniformity','color','calibration','resolution','hdr'],oled:['pixels','burn','uniformity','motion','color','hdr','calibration'],'used-phone':['pixels','burn','touch','uniformity','resolution','speaker','mic','bluetooth-delay'],'used-laptop':['pixels','uniformity','resolution','webcam','mic','speaker','keyboard'],'used-controller':['controller','bluetooth-delay']} as const;
type Profile=keyof typeof profiles;
type Status='untested'|'clear'|'issue'|'na';
type Session={id:string;created:string;profile:Profile;device:string;conditions:string;checks:Record<string,{status:Status;note:string}>;evidence?:InspectionEvidence[]};
const DRAFT_KEY=KEY+':draft';
const GUIDED_KEY=KEY+':guided';
const empty=(profile:Profile):Session=>({id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36),created:new Date().toISOString(),profile,device:'',conditions:'',checks:{}});
const labels:Record<Status,string>={untested:'Not tested',clear:'No issue observed',issue:'Issue observed',na:'Not applicable'};
function validSession(raw:unknown):Session|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const x=raw as Partial<Session>;
 if(typeof x.id!=='string'||!(/^[a-zA-Z0-9-]{1,64}$/).test(x.id)||typeof x.created!=='string'||!Number.isFinite(Date.parse(x.created))||typeof x.profile!=='string'||!Object.prototype.hasOwnProperty.call(profiles,x.profile)||typeof x.device!=='string'||x.device.length>100||typeof x.conditions!=='string'||x.conditions.length>300||!x.checks||typeof x.checks!=='object'||Array.isArray(x.checks))return null;
 const checks:Session['checks']={};
 for(const [key] of tools){const v=x.checks[key];if(v===undefined)continue;if(!v||!Object.prototype.hasOwnProperty.call(labels,v.status)||typeof v.note!=='string'||v.note.length>500)return null;checks[key]={status:v.status,note:v.note};}
 const evidence:InspectionEvidence[]=[];
 if(x.evidence!==undefined){if(!Array.isArray(x.evidence)||x.evidence.length>tools.length)return null;for(const e of x.evidence){if(!e||!tools.some(([key])=>key===e.key)||typeof e.summary!=='string'||e.summary.length>1000||typeof e.at!=='string'||!Number.isFinite(Date.parse(e.at))||(e.observation!==undefined&&!['clear','issue','na'].includes(e.observation)))return null;evidence.push({key:e.key,summary:e.summary,at:e.at,...(e.observation?{observation:e.observation}:{})});}}
 return {id:x.id,created:x.created,profile:x.profile,device:x.device,conditions:x.conditions,checks,evidence};
}
function read():Session[]{try{const parsed:unknown=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(parsed)?parsed.map(validSession).filter((x):x is Session=>x!==null).slice(0,20):[];}catch{return [];}}
const profileLabels:Record<Profile,string>={monitor:'Monitor',gaming:'Gaming monitor',design:'Design monitor',oled:'OLED display / TV',phone:'Phone / tablet',laptop:'Laptop',tv:'TV','used-phone':'Used phone / tablet','used-laptop':'Used laptop','used-controller':'Used game controller'};
function wrapCanvasText(ctx:CanvasRenderingContext2D,text:string,maxWidth:number):string[]{
 const words=text.split(/\s+/);const lines:string[]=[];let line='';
 for(const word of words){
  const test=line?line+' '+word:word;
  if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;
 }
 if(line)lines.push(line);
 return lines.length?lines:[''];
}
export default function InspectionWorkspace({defaultProfile='monitor'}:{defaultProfile?:Profile}){
 const [saved,setSaved]=useState<Session[]>([]);
 const [draft,setDraft]=useState<Session|null>(null);
 const [profile,setProfile]=useState<Profile>(defaultProfile);
 const [message,setMessage]=useState('');
 const [compare,setCompare]=useState('');
 const [returnedStep,setReturnedStep]=useState('');
 const [autoDraft,setAutoDraft]=useState(false),[recoverable,setRecoverable]=useState<Session|null>(null);
 useEffect(()=>{try{setRecoverable(validSession(JSON.parse(localStorage.getItem(DRAFT_KEY)||'null')));}catch{}},[]);
 useEffect(()=>{if(!autoDraft||!draft)return;try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));setRecoverable(draft);}catch{setMessage('Draft could not be stored; export JSON to retain it.');}},[autoDraft,draft]);
 const discardDraft=()=>{try{localStorage.removeItem(DRAFT_KEY);}catch{}setRecoverable(null);setAutoDraft(false);};
 const [evidence,setEvidence]=useState<{id:string;items:InspectionEvidence[]}>({id:'',items:[]});
 useEffect(()=>{if(!draft?.id){setEvidence({id:'',items:[]});return;}const refresh=()=>setEvidence({id:draft.id,items:readEvidence(draft.id)});refresh();window.addEventListener('storage',refresh);window.addEventListener('focus',refresh);return()=>{window.removeEventListener('storage',refresh);window.removeEventListener('focus',refresh);};},[draft?.id]);
 const launchGuided=(key:string,path:string)=>{if(!draft)return;try{const pKeys=profiles[draft.profile] as readonly string[];const currentIdx=pKeys.indexOf(key);const nextKey=pKeys.find((k,idx)=>idx>currentIdx&&(!draft.checks[k]||draft.checks[k].status==='untested'))||pKeys.find(k=>k!==key&&(!draft.checks[k]||draft.checks[k].status==='untested'));const nextTuple=nextKey?tools.find(([k])=>k===nextKey):undefined;const nextStep=nextTuple?{key:nextTuple[0],label:nextTuple[1],path:nextTuple[2]}:undefined;const returnPath=window.location.pathname==='/used-device-check'?'/used-device-check':'/';sessionStorage.setItem(GUIDED_KEY,JSON.stringify({session:{...draft,evidence:mergedEvidence()},step:key,compare,autoDraft,returnPath,nextStep}));const resume=new URL(window.location.href);resume.searchParams.delete('inspection');resume.searchParams.set('resumeInspection',draft.id);resume.hash='device-inspection';window.history.replaceState(window.history.state,'',resume);const target=new URL(path,window.location.origin);target.searchParams.set('inspection',draft.id);window.location.assign(target.href);}catch{setMessage('This browser could not preserve the session for same-tab testing. Use the new-tab link instead.');}};
 useEffect(()=>{const restore=()=>{try{const url=new URL(window.location.href);const id=url.searchParams.get('resumeInspection');if(!id)return;const payload=JSON.parse(sessionStorage.getItem(GUIDED_KEY)||'null');const session=validSession(payload?.session);if(!session||session.id!==id||!tools.some(([k])=>k===payload.step)||!(profiles[session.profile] as readonly string[]).includes(payload.step))return;setDraft(session);setProfile(session.profile);setCompare(typeof payload.compare==='string'?payload.compare:'');setAutoDraft(payload.autoDraft===true);setEvidence({id:session.id,items:readEvidence(session.id)});setReturnedStep(payload.step);setMessage('Returned from test. Record your observation before continuing.');sessionStorage.removeItem(GUIDED_KEY);url.searchParams.delete('resumeInspection');window.history.replaceState(window.history.state,'',url);}catch{setMessage('The guided session could not be restored. Open a saved session or recoverable draft.');}};restore();window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore);},[]);
 useEffect(()=>{if(!returnedStep)return;const card=document.getElementById('inspection-check-'+returnedStep);card?.scrollIntoView({block:'start'});card?.querySelector('select')?.focus({preventScroll:true});},[returnedStep]);
 const mergedEvidence=()=>{const current=draft&&evidence.id===draft.id?evidence.items:[];return [...(draft?.evidence||[]).filter(e=>!current.some(n=>n.key===e.key)),...current];};
 useEffect(()=>{setSaved(read());},[]);
 const persist=(next:Session[])=>{try{localStorage.setItem(KEY,JSON.stringify(next));setSaved(next);return true;}catch{setMessage('Local storage unavailable or full. Export JSON to retain your record.');return false;}};
 const update=(key:string,status:Status,note:string)=>setDraft(old=>old?{...old,checks:{...old.checks,[key]:{status,note}}}:old);
 const save=()=>{if(!draft)return;const previousSessions=read().filter(x=>x.id!==draft.id);const next=[{...draft,evidence:mergedEvidence()},...previousSessions].slice(0,20);if(persist(next)){previousSessions.filter(s=>!next.some(n=>n.id===s.id)).forEach(s=>clearEvidence(s.id));setMessage('Saved on this browser. Up to 20 sessions are retained.');}};
 const exportJson=()=>{if(!draft)return;const url=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1,kind:'user_observed_device_inspection',certified:false,session:{...draft,evidence:mergedEvidence()}},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='device-inspection.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const exportPdf=async()=>{if(!draft)return;try{const {jsPDF}=await import('jspdf');const doc=new jsPDF();let y=20;const line=(text:string)=>{for(const row of doc.splitTextToSize(text,175) as string[]){if(y>275){doc.addPage();y=20;}doc.text(row,15,y);y+=6;}};doc.setFontSize(16);line('Device inspection — user observations');doc.setFontSize(10);line('Not certified; not a warranty determination.');line(draft.device||draft.profile);line(draft.created);line(draft.conditions);for(const [key,label] of tools.filter(([k])=>(profiles[draft.profile] as readonly string[]).includes(k))){const item=draft.checks[key];line(label+': '+(labels[item?.status||'untested'])+(item?.note?' — '+item.note:''));const ev=mergedEvidence().find(e=>e.key===key);if(ev)line('Attached: '+ev.summary+' ('+ev.at+')');}doc.save('device-inspection.pdf');}catch{setMessage('PDF export failed. Try JSON instead.');}};
 const exportPng=()=>{
  if(!draft)return;
  try{
   const width=880;const pad=40;const contentW=width-pad*2;
   const rows=profileChecks.map(([key,label])=>{
    const item=draft.checks[key]||{status:'untested' as Status,note:''};
    const ev=mergedEvidence().find(e=>e.key===key);
    return {label,status:item.status,statusLabel:labels[item.status],note:item.note,evidence:ev?.summary||''};
   });
   const measureCanvas=document.createElement('canvas');const mctx=measureCanvas.getContext('2d');if(!mctx)throw Error('Canvas unavailable');
   mctx.font='13px system-ui, -apple-system, Segoe UI, sans-serif';
   const rowHeights=rows.map(r=>{
    const extraLines=(r.note?wrapCanvasText(mctx,'Note: '+r.note,contentW-210).length:0)+(r.evidence?wrapCanvasText(mctx,'Evidence: '+r.evidence,contentW-210).length:0);
    return Math.max(44,28+extraLines*18+12);
   });
   const headerH=160;const countsH=92;const footerH=64;const totalRowsH=rowHeights.reduce((a,b)=>a+b,0);
   const height=headerH+countsH+totalRowsH+footerH+40;
   const dpr=2;const canvas=document.createElement('canvas');canvas.width=width*dpr;canvas.height=height*dpr;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
   ctx.scale(dpr,dpr);
   ctx.fillStyle='#f6f8fb';ctx.fillRect(0,0,width,height);
   ctx.fillStyle='#17221f';ctx.fillRect(0,0,width,headerH);
   ctx.fillStyle='#a4cf75';ctx.font='bold 12px system-ui, -apple-system, Segoe UI, sans-serif';ctx.fillText('DEADPIXELTEST · USER-OBSERVED INSPECTION RECORD',pad,42);
   ctx.fillStyle='#ffffff';ctx.font='bold 28px system-ui, -apple-system, Segoe UI, sans-serif';ctx.fillText(draft.device||profileLabels[draft.profile],pad,82);
   ctx.fillStyle='#d2dfd6';ctx.font='14px system-ui, -apple-system, Segoe UI, sans-serif';
   ctx.fillText(`Profile: ${profileLabels[draft.profile]}  ·  Created: ${new Date(draft.created).toLocaleString()}`,pad,112);
   if(draft.conditions)ctx.fillText('Conditions: '+draft.conditions.slice(0,95),pad,136);
   let y=headerH+24;
   const statItems:[string,number,string,string][]=[['No issue observed',counts.clear,'#edf5e9','#23452f'],['Issue observed',counts.issue,'#fef2f2','#991b1b'],['Not applicable',counts.na,'#f1f5f9','#334155'],['Not tested',counts.untested,'#f8fafc','#475569']];
   const boxW=(contentW-36)/4;
   statItems.forEach(([lbl,val,bg,fg],i)=>{
    const x=pad+i*(boxW+12);
    ctx.fillStyle=bg;ctx.fillRect(x,y,boxW,64);ctx.strokeStyle='#dce3ea';ctx.strokeRect(x,y,boxW,64);
    ctx.fillStyle=fg;ctx.font='bold 22px system-ui, -apple-system, Segoe UI, sans-serif';ctx.fillText(String(val),x+14,y+30);
    ctx.font='12px system-ui, -apple-system, Segoe UI, sans-serif';ctx.fillText(lbl,x+14,y+50);
   });
   y+=countsH;
   const badgeColors:Record<Status,[string,string]>={clear:['#edf5e9','#23452f'],issue:['#fee2e2','#991b1b'],na:['#e2e8f0','#334155'],untested:['#f1f5f9','#475569']};
   rows.forEach((r,idx)=>{
    const rh=rowHeights[idx];
    ctx.fillStyle='#ffffff';ctx.fillRect(pad,y,contentW,rh-4);ctx.strokeStyle='#dce3ea';ctx.strokeRect(pad,y,contentW,rh-4);
    ctx.fillStyle='#101827';ctx.font='bold 14px system-ui, -apple-system, Segoe UI, sans-serif';ctx.fillText(r.label,pad+14,y+24);
    const [bbg,bfg]=badgeColors[r.status];ctx.fillStyle=bbg;ctx.fillRect(width-pad-170,y+8,156,24);
    ctx.fillStyle=bfg;ctx.font='bold 12px system-ui, -apple-system, Segoe UI, sans-serif';ctx.fillText(r.statusLabel,width-pad-158,y+24);
    let ly=y+42;ctx.fillStyle='#344256';ctx.font='13px system-ui, -apple-system, Segoe UI, sans-serif';
    if(r.note){for(const line of wrapCanvasText(ctx,'Note: '+r.note,contentW-210)){ctx.fillText(line,pad+14,ly);ly+=18;}}
    if(r.evidence){ctx.fillStyle='#31583f';for(const line of wrapCanvasText(ctx,'Evidence: '+r.evidence,contentW-210)){ctx.fillText(line,pad+14,ly);ly+=18;}}
    y+=rh;
   });
   y+=14;ctx.fillStyle='#475569';ctx.font='12px system-ui, -apple-system, Segoe UI, sans-serif';
   ctx.fillText('User-observed local record only — not a hardware certification or warranty determination.',pad,y+16);
   ctx.fillText('Generated locally on deadpixeltest.cc · Zero data uploaded.',pad,y+36);
   const triggerDownload=(href:string,revoke:boolean)=>{const a=document.createElement('a');a.href=href;a.download='device-inspection-summary.png';a.click();if(revoke)window.setTimeout(()=>URL.revokeObjectURL(href),1500);setMessage('PNG summary exported.');};
   if(typeof canvas.toBlob==='function'){
    canvas.toBlob(blob=>{if(blob)triggerDownload(URL.createObjectURL(blob),true);else triggerDownload(canvas.toDataURL('image/png'),false);},'image/png');
   }else{
    triggerDownload(canvas.toDataURL('image/png'),false);
   }
  }catch{setMessage('PNG export failed. Try JSON or PDF instead.');}
 };
 const importSession=async(file:File|undefined)=>{if(!file)return;try{if(file.size>128000)throw Error('File exceeds 128 KB');const payload=JSON.parse(await file.text());if(payload?.schemaVersion!==1||payload.kind!=='user_observed_device_inspection'||payload.certified!==false)throw Error('Unsupported report format');const imported=validSession(payload.session);if(!imported)throw Error('Invalid session fields');if(draft&&!window.confirm('Open imported copy? Current unsaved changes will be discarded.'))return;if(draft&&!saved.some(s=>s.id===draft.id))clearEvidence(draft.id);discardDraft();setDraft({...imported,id:empty(imported.profile).id});setReturnedStep('');setProfile(imported.profile);setCompare('');setMessage('Report opened as a new local copy. Save explicitly when ready.');}catch(e){setMessage('Import failed: '+(e instanceof Error?e.message:'Invalid report'));}};
 const previous=saved.find(x=>x.id===compare&&x.id!==draft?.id);
 const profileChecks=draft?tools.filter(([key])=>(profiles[draft.profile] as readonly string[]).includes(key)):[];
 const counts=profileChecks.reduce((acc,[key])=>{acc[draft?.checks[key]?.status||'untested']++;return acc;},{untested:0,clear:0,issue:0,na:0});
 const jumpToCheck=(key:string)=>{const card=document.getElementById('inspection-check-'+key);card?.scrollIntoView({block:'start'});card?.querySelector('select')?.focus({preventScroll:true});};
 const nextCheck=draft?tools.find(([key])=>(profiles[draft.profile] as readonly string[]).includes(key)&&(!draft.checks[key]||draft.checks[key].status==='untested')):undefined;
 const field='mt-1 block min-h-[44px] min-w-0 max-w-full w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
 const button='min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#31583F]';
 return <div className="lab-workbench space-y-4 text-slate-900" data-workbench="inspection">
  <p className="text-sm text-slate-600">Follow the next recommended test in this tab, return to record your observation, then continue. You can also open individual tests in new tabs. Guided navigation temporarily stores the current session in this tab; saving it across visits is optional. Results are not hardware certification or warranty decisions. Avoid entering personal or confidential details in device aliases and notes. See the <a href="/privacy-policy" className="underline text-[#31583F]">privacy policy</a> for third-party script limitations.</p>
  <div className="lab-inspection-setup grid min-w-0 grid-cols-1 items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
   <label className="text-sm font-semibold">Device type<select aria-label="Device type" className={field} value={profile} onChange={e=>setProfile(e.target.value as Profile)}><option value="monitor">Monitor</option><option value="gaming">Gaming monitor</option><option value="design">Design monitor</option><option value="oled">OLED display / TV</option><option value="phone">Phone / tablet</option><option value="laptop">Laptop</option><option value="tv">TV</option><option value="used-phone">Used phone / tablet</option><option value="used-laptop">Used laptop</option><option value="used-controller">Used game controller</option></select></label>
   <button type="button" className="lab-primary min-h-[44px] rounded-lg bg-[#31583F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#244631]" onClick={()=>{if(draft&&!window.confirm('Start a new session? Unsaved changes will be discarded.'))return;if(draft&&!saved.some(s=>s.id===draft.id))clearEvidence(draft.id);discardDraft();setDraft(empty(profile));setReturnedStep('');setCompare('');setMessage('New local session. Save explicitly when ready.');}}>Start inspection</button>
   <label className="text-sm font-semibold">Saved sessions<select aria-label="Saved sessions" className={field} value="" onChange={e=>{const s=saved.find(x=>x.id===e.target.value);if(s&&(!draft||window.confirm('Open saved session? Unsaved changes will be discarded.'))){if(draft&&draft.id!==s.id&&!saved.some(old=>old.id===draft.id))clearEvidence(draft.id);discardDraft();setDraft(s);setReturnedStep('');setProfile(s.profile);setCompare('');setMessage('Opened saved session.');}}}><option value="">Open a session…</option>{saved.map(s=><option key={s.id} value={s.id}>{s.device||s.profile} · {new Date(s.created).toLocaleDateString()}</option>)}</select></label>
  </div>
  <div className="flex flex-wrap items-center gap-3"><label className="min-w-0 max-w-full text-sm font-semibold">Import saved JSON<input type="file" accept=".json,application/json" aria-label="Import inspection JSON" className="block mt-1 w-full min-w-0 max-w-full text-sm" onChange={e=>{void importSession(e.target.files?.[0]);e.target.value='';}}/></label>{recoverable&&!draft&&<button type="button" className={button} onClick={()=>{setDraft(recoverable);setProfile(recoverable.profile);setAutoDraft(true);setMessage('Local draft restored.');}}>Restore local draft</button>}</div>
  {draft&&<div className="space-y-4" data-testid="inspection-session">
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={autoDraft} onChange={e=>{if(e.target.checked)setAutoDraft(true);else discardDraft();}}/> Keep a recoverable draft on this browser</label>
   <div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-semibold">Device alias<input className={field} maxLength={100} value={draft.device} onChange={e=>setDraft({...draft,device:e.target.value})} placeholder="e.g. Desk monitor"/></label><label className="text-sm font-semibold">Test conditions<input className={field} maxLength={300} value={draft.conditions} onChange={e=>setDraft({...draft,conditions:e.target.value})} placeholder="Brightness, OS scaling, display mode"/></label></div>
   <label className="text-sm font-semibold">Compare saved session<select aria-label="Compare saved session" className={field} value={compare} onChange={e=>setCompare(e.target.value)}><option value="">No comparison</option>{saved.filter(s=>s.id!==draft.id).map(s=><option key={s.id} value={s.id}>{s.device||s.profile} · {new Date(s.created).toLocaleDateString()}</option>)}</select></label>
   <div className="lab-inspection-summary rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-sm font-semibold">{(profiles[draft.profile] as readonly string[]).filter(k=>draft.checks[k]&&draft.checks[k].status!=='untested').length}/{profiles[draft.profile].length} checks recorded · {new Date(draft.created).toLocaleString()}</p><progress className="mt-2 w-full accent-[#31583F]" aria-label="Recorded checks" value={(profiles[draft.profile] as readonly string[]).filter(k=>draft.checks[k]&&draft.checks[k].status!=='untested').length} max={profiles[draft.profile].length}/>{nextCheck?<div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" className="min-h-[44px] rounded-lg bg-[#31583F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#244631]" onClick={()=>launchGuided(nextCheck[0],nextCheck[2])}>Run next test: {nextCheck[1]}</button><button type="button" className={button} onClick={()=>{const card=document.getElementById('inspection-check-'+nextCheck[0]);card?.scrollIntoView({block:'start'});card?.querySelector('select')?.focus({preventScroll:true});}}>Record next observation</button></div>:<p className="mt-3 text-sm font-semibold text-[#31583F]">All observations recorded. Review and save or export your report.</p>}</div>
   <div className="lab-inspection-counts" aria-label="Observation summary">{([["clear","No issue observed"],["issue","Issue observed"],["na","Not applicable"],["untested","Not tested"]] as const).map(([key,label])=><div key={key} className="lab-count" data-status={key}><span className="lab-count-value" data-testid={"inspection-count-"+key}>{counts[key]}</span><span className="lab-count-label">{label}</span></div>)}</div>
   <p className="text-xs text-slate-600">Counts summarize your observations, not a hardware pass or certification.</p>
   <div className="lab-workbench-layout"><nav className="lab-step-list" aria-label="Jump to inspection check">{profileChecks.map(([key,label],i)=><button key={key} type="button" className="lab-step-button" aria-current={returnedStep===key?"step":undefined} onClick={()=>{setReturnedStep(key);jumpToCheck(key);}}><span className="lab-step-number">{String(i+1).padStart(2,"0")}</span><span className="lab-step-copy"><span className="lab-step-name">{label}</span><span className="lab-step-state">{labels[draft.checks[key]?.status||"untested"]}</span></span><span aria-hidden="true" className="lab-step-chevron">›</span></button>)}</nav><div className="min-w-0 space-y-3">
   {profileChecks.map(([key,label,path])=>{const item=draft.checks[key]||{status:'untested' as Status,note:''};return <div key={key} id={'inspection-check-'+key} className={`lab-inspection-card scroll-mt-32 rounded-xl border p-3 space-y-2 ${returnedStep===key?'border-[#31583F] bg-[#F0F6ED]':'border-slate-200'}`}><div className="flex flex-wrap justify-between gap-2"><strong>{label}</strong><div className="flex flex-wrap items-center gap-3"><button type="button" className={button} onClick={()=>launchGuided(key,path)}>Run in this tab</button><a className="text-blue-700 underline" href={path.split('#')[0]+'?inspection='+encodeURIComponent(draft.id)+(path.includes('#')?'#'+path.split('#')[1]:'')} target="_blank" rel="noopener noreferrer">Open test in new tab</a></div></div><label className="text-sm">Observation<select aria-label="Observation" className={field} value={item.status} onChange={e=>update(key,e.target.value as Status,item.note)}>{Object.entries(labels).map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label><label className="text-sm">Notes<input className={field} maxLength={500} value={item.note} onChange={e=>update(key,item.status,e.target.value)}/></label>{mergedEvidence().filter(e=>e.key===key).map(e=><div key={e.key} className="rounded-lg bg-[#EDF5E9] p-3 text-xs text-[#23452F] break-words"><strong>Attached test evidence</strong><p>{e.summary}</p><p>{new Date(e.at).toLocaleString()}</p>{e.observation&&<button type="button" className="mt-2 underline" onClick={()=>update(key,e.observation!,item.note)}>Use recorded observation</button>}</div>)}{previous&&<p className="text-xs text-slate-600 break-words">Previous: {labels[previous.checks[key]?.status||'untested']||'Unknown'} {previous.checks[key]?.note||''} {previous.evidence?.find(e=>e.key===key)?.summary||''}</p>}</div>;})}
   </div></div>
   <div className="lab-report-actions flex flex-wrap gap-2"><button type="button" className="lab-primary min-h-[44px] rounded-lg bg-[#31583F] px-4 py-2 text-sm font-semibold text-white" onClick={save}>Save session</button><button type="button" className={button} onClick={exportPng}>Export summary PNG</button><button type="button" className={button} onClick={exportJson}>Export session JSON</button><button type="button" className={button} onClick={exportPdf}>Export session PDF</button><button type="button" className={button} onClick={()=>{if(window.confirm('Delete this saved session and close it?')&&persist(read().filter(s=>s.id!==draft.id))){clearEvidence(draft.id);discardDraft();setDraft(null);setCompare('');setMessage('Session deleted.');}}}>Delete session</button></div>
  </div>}
  {saved.length>0&&<button type="button" className={button} onClick={()=>{if(window.confirm('Delete all saved inspection sessions?')&&persist([])){clearAllEvidence();discardDraft();setDraft(null);setCompare('');setMessage('All saved sessions deleted.');}}}>Clear all saved sessions</button>}
  <p role="status" className="text-sm text-slate-600">{message}</p>
 </div>;
}
