import React,{useEffect,useState} from 'react';
type Tool={title:string;path:string;description?:string;group?:string};
export default function ToolSearch({tools}:{tools:Tool[]}){
 const [query,setQuery]=useState('');
 const [ready,setReady]=useState(false);
 useEffect(()=>setReady(true),[]);
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=terms.length?tools.filter(t=>terms.every(w=>(t.title+' '+(t.description||'')+' '+(t.group||'')+' '+t.path.replace(/[-/]/g,' ')).toLowerCase().includes(w))):[];
 return <div className="mb-5 rounded-xl border border-[#DCE3EA] bg-white p-4 text-slate-900">
  <label htmlFor="display-tool-search" className="text-sm font-semibold">Find a display or device test</label>
  <div className="mt-2 flex flex-wrap gap-2"><input id="display-tool-search" type="search" disabled={!ready} className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try refresh rate, OLED, touch…"/>{query&&<button type="button" className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm" onClick={()=>setQuery('')}>Clear search</button>}</div>
  {terms.length>0&&<><p role="status" className="mt-3 text-sm text-slate-600">{matches.length} matching tests</p><ul className="mt-2 grid gap-2 sm:grid-cols-2">{matches.map(t=><li key={t.path}><a href={t.path} className="block rounded-lg border border-slate-200 p-3 hover:bg-slate-50"><strong className="text-sm text-[#31583F]">{t.title}</strong><span className="block text-xs text-slate-600">{t.description||t.group}</span></a></li>)}</ul></>}
 </div>;
}
