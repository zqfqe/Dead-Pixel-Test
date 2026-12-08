import React,{useEffect,useState} from 'react';
import {attachEvidence,inspectionId} from '../../data/inspectionEvidence';
export default function ResolutionEvidence(){
 const [linked,setLinked]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{setLinked(Boolean(inspectionId()));},[]);
 if(!linked)return null;
 return <div className="mt-3"><button type="button" className="min-h-[44px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold" onClick={()=>setMessage(attachEvidence('resolution',`Browser CSS screen ${screen.width}×${screen.height}; viewport ${innerWidth}×${innerHeight}; DPR ${devicePixelRatio}; color depth reported ${screen.colorDepth}. Not native panel resolution.`)?'Browser metrics attached.':'Could not attach metrics.')}>Attach to inspection</button><p role="status" className="mt-2 text-xs">{message}</p></div>;
}
