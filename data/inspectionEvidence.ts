// Session-scoped, opt-in evidence. Never infer a hardware pass or reuse unrelated tests.
export type InspectionEvidence={key:string;summary:string;at:string;observation?:'clear'|'issue'|'na'};
const prefix='deadpixeltest-inspection-evidence-v1:';
const keys=['pixels','burn','refresh','motion','uniformity','color','touch','resolution','hdr','calibration','webcam','speaker','mic','bluetooth-delay','keyboard','controller'];
export function inspectionId():string|null{
 if(typeof window==='undefined')return null;
 const id=new URLSearchParams(window.location.search).get('inspection');
 return id&&/^[a-zA-Z0-9-]{1,64}$/.test(id)?id:null;
}
export function readEvidence(id:string):InspectionEvidence[]{
 try{const raw:unknown=JSON.parse(localStorage.getItem(prefix+id)||'[]');return Array.isArray(raw)?raw.filter(e=>e&&keys.includes(e.key)&&typeof e.summary==='string'&&e.summary.length<=1000&&typeof e.at==='string'&&Number.isFinite(Date.parse(e.at))).slice(0,keys.length):[];}catch{return [];}
}
export function attachEvidence(key:string,summary:string,observation?:InspectionEvidence['observation']):boolean{
 const id=inspectionId();if(!id||!keys.includes(key))return false;
 try{const record={key,summary:summary.slice(0,1000),at:new Date().toISOString(),...(observation?{observation}:{})};localStorage.setItem(prefix+id,JSON.stringify([...readEvidence(id).filter(e=>e.key!==key),record]));return true;}catch{return false;}
}
export function clearEvidence(id:string){try{localStorage.removeItem(prefix+id);}catch{}}
export function clearAllEvidence(){try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith(prefix))localStorage.removeItem(k);}}catch{}}
