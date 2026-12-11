// Two measurement route studies. All writes only in the existing disposable CI checkout.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.env.CI!=='true'||process.env.SIGNAL_ROUTE_CANDIDATE!=='1'||process.env.SIGNAL_MEASUREMENT_CANDIDATE!=='1'||process.env.CF_PAGES==='1'||process.env.GITHUB_REF_NAME!=='design/ui-v3-study-20261211')throw Error('Dedicated local study required');
execFileSync(process.execPath,['scripts/prepare-signal-advanced-candidate.mjs'],{stdio:'inherit'});
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,120));return s.replace(a,()=>b)}
const edit=(path,fn)=>{const old=readFileSync(path,'utf8'),next=fn(old);if(next===old)throw Error('No change '+path);writeFileSync(path,next)};
edit('src/layouts/BaseLayout.astro',s=>once(s,"import '../../design/signal-route-candidate.css';","import '../../design/signal-route-candidate.css';\nimport '../../design/signal-measurement-candidate.css';"));
edit('src/pages/[...slug].astro',s=>{
 s=once(s,'schema={structuredData ?? toolSchema} signal={signalRoute}>','schema={structuredData ?? toolSchema} signal={signalRoute || normalized==="/screen-resolution-test"}>');
 s=once(s,'signalRoute?"signal-route-head":"ui-landing-hero ui-enter rounded-2xl border border-[#DCE3EA] bg-white shadow-sm p-6 md:p-10"','signalRoute?"signal-route-head":normalized==="/screen-resolution-test"?"signal-measurement-head":"ui-landing-hero ui-enter rounded-2xl border border-[#DCE3EA] bg-white shadow-sm p-6 md:p-10"');
 return once(s,'{!signalRoute && !canvasTool && <div class="ui-swatch-track','{!signalRoute && normalized!=="/screen-resolution-test" && !canvasTool && <div class="ui-swatch-track');
});
edit('src/pages/display-size-planner.astro',s=>{
 s=once(s,'canonicalPath="/display-size-planner">','canonicalPath="/display-size-planner" signal>');
 return once(s,'class="mx-auto max-w-7xl px-4 py-10 md:px-8"','class="signal-planner mx-auto max-w-7xl px-4 py-10 md:px-8"');
});
const f='study-evidence/route-candidate-scope.json',scope=JSON.parse(readFileSync(f,'utf8'));
scope.routes.push('/display-size-planner','/screen-resolution-test');
scope.untouched='Other routes outside fourteen-route candidate remain unchanged; all measurement calculations, disclosure rules, result semantics and local report logic unmodified.';
writeFileSync(f,JSON.stringify(scope,null,2)+'\n');
