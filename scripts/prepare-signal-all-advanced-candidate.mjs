// All remaining advanced display routes: disposable CI only, no publishable candidate.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.env.CI!=='true'||process.env.SIGNAL_ALL_ADVANCED_CANDIDATE!=='1'||process.env.SIGNAL_ROUTE_CANDIDATE!=='1'||process.env.CF_PAGES==='1'||process.env.GITHUB_REF_NAME!=='design/ui-v3-study-20261211')throw Error('Dedicated local study required');
execFileSync(process.execPath,['scripts/prepare-signal-legacy-measurement-candidate.mjs'],{stdio:'inherit'});
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,120));return s.replace(a,()=>b)}
const edit=(path,fn)=>{const old=readFileSync(path,'utf8'),next=fn(old);if(next===old)throw Error('No change '+path);writeFileSync(path,next)};
const fullscreen=['/tests/brightness','/tests/color-distance','/tests/color-gradient','/tests/contrast','/tests/gamma','/tests/matrix','/tests/test-patterns','/tests/text-clarity','/tests/uniformity','/tests/viewing-angle'];
const legacy=[...fullscreen,'/tools/burn-in-wiper','/tools/color-blindness'];
const specialists=['/hdr-test','/oled-screen-test','/monitor-color-calibration'];
const advanced=[...legacy,...specialists,'/tests/local-dimming'];
const list=JSON.stringify(legacy),all=JSON.stringify([...legacy,'/tests/local-dimming']);
edit('src/layouts/BaseLayout.astro',s=>once(s,"import '../../design/signal-legacy-measurement-candidate.css';","import '../../design/signal-legacy-measurement-candidate.css';\nimport '../../design/signal-all-advanced-candidate.css';"));
edit('src/pages/[...slug].astro',s=>{
 s=once(s,'schema={structuredData ?? toolSchema} signal={signalRoute || ["/screen-resolution-test","/tools/ppi-calculator","/tools/ruler"].includes(normalized)}>','schema={structuredData ?? toolSchema} signal={signalRoute || ["/screen-resolution-test","/tools/ppi-calculator","/tools/ruler"].includes(normalized) || '+all+'.includes(normalized)}>');
 // Retain existing semantic/SEO class and embedded tool wrappers, with scoped skin.
 s=once(s,'signalRoute?"signal-route-head":normalized==="/screen-resolution-test"?"signal-measurement-head":"ui-landing-hero ui-enter rounded-2xl border border-[#DCE3EA] bg-white shadow-sm p-6 md:p-10"','signalRoute?"signal-route-head":normalized==="/screen-resolution-test"?"signal-measurement-head":normalized==="/tests/local-dimming"?"ui-landing-hero signal-advanced-head":"ui-landing-hero ui-enter rounded-2xl border border-[#DCE3EA] bg-white shadow-sm p-6 md:p-10"');
 s=once(s,'<div class="ui-inspection-shell p-5 rounded-xl border border-[#20283C] bg-[#0A0B0E] text-white">\n           {isRefreshRate','<div class:list={[normalized==="/tests/local-dimming"?"signal-advanced-workspace":"ui-inspection-shell p-5 rounded-xl border border-[#20283C] bg-[#0A0B0E] text-white"]}>\n           {isRefreshRate');
 s=once(s,'[ "/tools/ppi-calculator","/tools/ruler"].includes(normalized)?"signal-measurement-head":"ui-landing-hero rounded-2xl border border-[#DCE3EA] p-5 md:p-9"','[ "/tools/ppi-calculator","/tools/ruler"].includes(normalized)?"signal-measurement-head":'+list+'.includes(normalized)?"ui-landing-hero signal-advanced-head":"ui-landing-hero rounded-2xl border border-[#DCE3EA] p-5 md:p-9"');
 return once(s,'[ "/tools/ppi-calculator","/tools/ruler"].includes(normalized)?"signal-legacy-measurement ui-tool-workspace min-w-0":"ui-inspection-shell ui-tool-workspace min-w-0 text-white"','[ "/tools/ppi-calculator","/tools/ruler"].includes(normalized)?"signal-legacy-measurement ui-tool-workspace min-w-0":'+list+'.includes(normalized)?"signal-advanced-workspace ui-tool-workspace min-w-0":"ui-inspection-shell ui-tool-workspace min-w-0 text-white"');
});
for(const route of specialists)edit('src/pages'+route+'.astro',s=>once(s,'canonicalPath="'+route+'" schema={schema}>','canonicalPath="'+route+'" schema={schema} signal>'));
edit('components/tools/ColorBlindnessTest.tsx',s=>{
 s=once(s,'className="max-w-6xl mx-auto py-12 px-6 animate-fade-in flex flex-col"','className="signal-cvd max-w-6xl mx-auto flex flex-col"');
 s=once(s,'className="grid md:grid-cols-2 gap-8 max-w-2xl mx-auto w-full"','className="signal-cvd-sources grid md:grid-cols-2 gap-4 max-w-2xl mx-auto w-full"');
 s=once(s,'className="bg-neutral-900/80 backdrop-blur border border-white/10 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 sticky top-24 z-30 shadow-2xl"','className="signal-cvd-controls border p-3 rounded-xl flex flex-wrap items-center justify-between gap-3"');
 return once(s,'onChange={handleFileUpload} className="hidden"','onChange={handleFileUpload} aria-label="Upload local image" className="sr-only"');
});
edit('components/tools/BurnInWiper.tsx',s=>once(s,'className="max-w-4xl mx-auto px-6 py-12 space-y-8 animate-slide-up"','className="signal-pattern-demo-settings max-w-4xl mx-auto py-4 space-y-4"'));
const f='study-evidence/route-candidate-scope.json',scope=JSON.parse(readFileSync(f,'utf8'));scope.routes.push(...advanced);
scope.untouched='22 other canonical routes unchanged; active full-screen patterns, original tests and reports preserved.';
writeFileSync(f,JSON.stringify(scope,null,2)+'\n');
