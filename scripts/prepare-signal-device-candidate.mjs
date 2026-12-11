// Remaining device and timing route shells; no new runtime dependencies or live deployment.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.env.CI!=='true'||process.env.SIGNAL_DEVICE_CANDIDATE!=='1'||process.env.SIGNAL_ROUTE_CANDIDATE!=='1'||process.env.CF_PAGES==='1'||process.env.GITHUB_REF_NAME!=='design/ui-v3-study-20261211')throw Error('Dedicated local study required');
execFileSync(process.execPath,['scripts/prepare-signal-all-advanced-candidate.mjs'],{stdio:'inherit'});
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,120));return s.replace(a,()=>b)}
const edit=(path,fn)=>{const old=readFileSync(path,'utf8'),next=fn(old);if(next===old)throw Error('No change '+path);writeFileSync(path,next)};
const legacy=['/tests/audio-sync','/tests/response-time','/tools/controller','/tools/double-click-test','/tools/input-lag','/tools/keyboard','/tools/mouse-polling','/tools/reaction-time','/tools/speaker-test','/tools/touch','/tools/webcam'];
const routes=[...legacy,'/tests/refresh-rate'];
const list=JSON.stringify(legacy),all=JSON.stringify(routes);
edit('src/layouts/BaseLayout.astro',s=>once(s,"import '../../design/signal-all-advanced-candidate.css';","import '../../design/signal-all-advanced-candidate.css';\nimport '../../design/signal-device-candidate.css';"));
edit('src/pages/[...slug].astro',s=>{
 s=once(s,'.includes(normalized)}>\n', '.includes(normalized) || '+all+'.includes(normalized)}>\n');
 s=once(s,'normalized==="/tests/local-dimming"?"ui-landing-hero signal-advanced-head"','normalized==="/tests/refresh-rate"?"ui-landing-hero signal-advanced-head signal-device-head":normalized==="/tests/local-dimming"?"ui-landing-hero signal-advanced-head"');
 s=once(s,'normalized==="/tests/local-dimming"?"signal-advanced-workspace"','normalized==="/tests/refresh-rate"?"signal-advanced-workspace signal-device-refresh":normalized==="/tests/local-dimming"?"signal-advanced-workspace"');
 s=once(s,'?"ui-landing-hero signal-advanced-head":"ui-landing-hero rounded-2xl border border-[#DCE3EA] p-5 md:p-9"','?"ui-landing-hero signal-advanced-head":'+list+'.includes(normalized)?"ui-landing-hero signal-advanced-head signal-device-head":"ui-landing-hero rounded-2xl border border-[#DCE3EA] p-5 md:p-9"');
 return once(s,'?"signal-advanced-workspace ui-tool-workspace min-w-0":"ui-inspection-shell ui-tool-workspace min-w-0 text-white"','?"signal-advanced-workspace ui-tool-workspace min-w-0":'+list+'.includes(normalized)?"signal-advanced-workspace signal-device-workspace ui-tool-workspace min-w-0":"ui-inspection-shell ui-tool-workspace min-w-0 text-white"');
});
// Do not globally recolor active keyboard keys, timing stimuli, waveforms, camera, or controller diagram.
// Only tag initial layout roots with scoped names, leaving state logic intact.
const roots={
 'KeyboardTest.tsx':'max-w-[1600px] mx-auto py-12 px-4 lg:px-8 animate-fade-in font-sans',
 'MousePollingTest.tsx':'max-w-5xl mx-auto py-12 px-6 animate-fade-in',
 'DoubleClickTest.tsx':'max-w-6xl mx-auto py-4 sm:py-12 sm:px-6 animate-fade-in',
 'ReactionTimeTest.tsx':'max-w-5xl mx-auto py-12 px-6 animate-fade-in select-none',
 'SpeakerTest.tsx':'max-w-5xl mx-auto py-4 sm:py-12 sm:px-6 animate-fade-in',
 'WebcamTest.tsx':'max-w-5xl mx-auto py-12 px-6 animate-fade-in',
};
for(const [file,cls] of Object.entries(roots))edit('components/tools/'+file,s=>once(s,'className="'+cls+'"','className="signal-device-root '+cls+'"'));
edit('components/tools/ControllerTest.tsx',s=>{
 s=once(s,'className="max-w-4xl mx-auto py-20 px-6 text-center animate-fade-in"','className="signal-controller-empty max-w-4xl mx-auto text-center"');
 return once(s,'className="max-w-7xl mx-auto py-12 px-4 lg:px-8 animate-fade-in"','className="signal-device-root max-w-7xl mx-auto py-12 px-4 lg:px-8"');
});
const f='study-evidence/route-candidate-scope.json',scope=JSON.parse(readFileSync(f,'utf8'));
scope.routes.push(...routes);scope.untouched='Ten reading and trust canonical routes unchanged. Active device surfaces, real event/measurement algorithms and all original reports remain unchanged.';
writeFileSync(f,JSON.stringify(scope,null,2)+'\n');
