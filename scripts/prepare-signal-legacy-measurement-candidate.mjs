// Extend disposable measurement study to PPI and calibrated ruler; no deployable output.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.env.CI!=='true'||process.env.SIGNAL_ROUTE_CANDIDATE!=='1'||process.env.SIGNAL_MEASUREMENT_CANDIDATE!=='1'||process.env.SIGNAL_LEGACY_MEASUREMENT_CANDIDATE!=='1'||process.env.CF_PAGES==='1'||process.env.GITHUB_REF_NAME!=='design/ui-v3-study-20261211')throw Error('Dedicated local study required');
execFileSync(process.execPath,['scripts/prepare-signal-measurement-candidate.mjs'],{stdio:'inherit'});
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,120));return s.replace(a,()=>b)}
const edit=(path,fn)=>{const old=readFileSync(path,'utf8'),next=fn(old);if(next===old)throw Error('No change '+path);writeFileSync(path,next)};
edit('src/layouts/BaseLayout.astro',s=>once(s,"import '../../design/signal-measurement-candidate.css';","import '../../design/signal-measurement-candidate.css';\nimport '../../design/signal-legacy-measurement-candidate.css';"));
edit('src/pages/[...slug].astro',s=>{
 s=once(s,'schema={structuredData ?? toolSchema} signal={signalRoute || normalized==="/screen-resolution-test"}>','schema={structuredData ?? toolSchema} signal={signalRoute || ["/screen-resolution-test","/tools/ppi-calculator","/tools/ruler"].includes(normalized)}>');
 s=once(s,'<header class="ui-landing-hero rounded-2xl border border-[#DCE3EA] p-5 md:p-9">','<header class:list={[[ "/tools/ppi-calculator","/tools/ruler"].includes(normalized)?"signal-measurement-head":"ui-landing-hero rounded-2xl border border-[#DCE3EA] p-5 md:p-9"]}>');
 return once(s,'<div class="ui-inspection-shell ui-tool-workspace min-w-0 text-white">','<div class:list={[[ "/tools/ppi-calculator","/tools/ruler"].includes(normalized)?"signal-legacy-measurement ui-tool-workspace min-w-0":"ui-inspection-shell ui-tool-workspace min-w-0 text-white"]}>');
});
edit('components/tools/PPICalculator.tsx',s=>{
 for(const [label,key] of [['Width (px)','width'],['Height (px)','height'],['Diagonal Size (inches)','diagonal']]){
  s=once(s,'<label className="text-xs font-bold text-neutral-500 mb-1.5 block">'+label+'</label>','<label htmlFor="signal-ppi-'+key+'" className="text-xs font-bold text-neutral-500 mb-1.5 block">'+label+'</label>');
  s=once(s,'value={'+key+'}', 'id="signal-ppi-'+key+'" value={'+key+'}');
 }
 s=once(s,'className="max-w-6xl mx-auto py-4 sm:py-12 sm:px-6 animate-fade-in font-sans"','className="signal-ppi max-w-6xl mx-auto font-sans"');
 const a=s.indexOf('{/* Quick Load Presets */}'),z=s.indexOf('{!stats &&',a);
 if(a<0||z<=a)throw Error('Preset bounds missing');
 let part=s.slice(a,z);
 part=once(part,'<div className="bg-neutral-900/80 border border-white/10 p-3 sm:p-6 rounded-2xl backdrop-blur-md">','<details className="signal-ppi-presets bg-neutral-900/80 border border-white/10 p-3 sm:p-6 rounded-2xl">');
 part=once(part,'<h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-4">Quick Load</h3>','<summary className="text-sm font-bold text-neutral-400 uppercase tracking-wider">Quick Load</summary>');
 const close=part.lastIndexOf('</div>',part.lastIndexOf('</div>')-1);
 if(close<0)throw Error('Preset end missing');
 part=part.slice(0,close)+'</details>'+part.slice(close+6);
 s=s.slice(0,a)+part+s.slice(z);
 s=once(s,'<div className="text-4xl sm:text-6xl font-bold text-white tracking-tighter leading-none mb-2">{stats.ppi}','<div data-testid="signal-ppi-result" className="text-4xl sm:text-6xl font-bold text-white tracking-tighter leading-none mb-2">{stats.ppi}');
 return s;
});
edit('components/tools/PhysicalRuler.tsx',s=>{
 s=once(s,'className="w-full flex-1 flex flex-col"','className="signal-ruler-setup w-full flex-1 flex flex-col"');
 s=once(s,'className="max-w-3xl mx-auto py-12 px-6 flex-1 flex flex-col items-center"','className="signal-ruler-flow max-w-3xl mx-auto flex-1 flex flex-col items-center"');
 s=once(s,'className="w-full max-w-xl bg-neutral-900/50 border border-white/10 rounded-3xl p-4 sm:p-8 md:p-12 flex flex-col items-center"','className="signal-ruler-panel w-full max-w-xl border rounded-xl p-4 sm:p-6 flex flex-col items-center"');
 return once(s,'className="mt-12 bg-white text-black px-8 py-4 rounded-full font-bold hover:bg-neutral-200 transition-transform active:scale-95 flex items-center gap-2"','className="signal-ruler-start mt-5 px-6 py-3 rounded-lg font-bold flex items-center gap-2"');
});
// Put specialist selector before preview in DOM, preserving keyboard order and exact pattern styles.
edit('components/tests/SignalStripRehearsal.tsx',s=>{
 const controlsStart=s.indexOf('<div className="signal-pattern-controls">'),controlsEnd=s.indexOf('</div><p className="signal-preview-note">{modeHint}</p>',controlsStart);
 if(controlsStart<0||controlsEnd<controlsStart)throw Error('Missing advanced controls');
 const controls=s.slice(controlsStart,controlsEnd+6);
 s=once(s,controls,'');
 const preview=s.indexOf('<div className="signal-preview"');
 if(preview<0)throw Error('Missing preview');
 s=s.slice(0,preview)+'{mode!=="pixels"&&('+controls+')}'+s.slice(preview);
 return s;
});
const f='study-evidence/route-candidate-scope.json',scope=JSON.parse(readFileSync(f,'utf8'));
scope.routes.push('/tools/ppi-calculator','/tools/ruler');
scope.untouched='38 other canonical routes are unchanged; all formulas, scale calibration, tick geometry, device presets and report semantics retained. Specialist controls precede preview.';
writeFileSync(f,JSON.stringify(scope,null,2)+'\n');
