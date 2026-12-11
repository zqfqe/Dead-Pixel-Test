// Final reading/trust family: disposable all-canonical route study.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.env.CI!=='true'||process.env.SIGNAL_READING_CANDIDATE!=='1'||process.env.SIGNAL_ROUTE_CANDIDATE!=='1'||process.env.CF_PAGES==='1'||process.env.GITHUB_REF_NAME!=='design/ui-v3-study-20261211')throw Error('Dedicated local study required');
execFileSync(process.execPath,['scripts/prepare-signal-device-candidate.mjs'],{stdio:'inherit'});
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,120));return s.replace(a,()=>b)}
const edit=(path,fn)=>{const old=readFileSync(path,'utf8'),next=fn(old);if(next===old)throw Error('No change '+path);writeFileSync(path,next)};
const routes=['/about','/blog','/blog/dead-pixel-vs-stuck-pixel-ultimate-guide','/blog/ips-glow-vs-backlight-bleed-guide','/blog/monitor-calibration-guide-no-hardware','/contact','/privacy-policy','/pt-br/o-que-e-dead-pixel','/terms-of-service','/what-is-a-dead-pixel'];
edit('src/layouts/BaseLayout.astro',s=>once(s,"import '../../design/signal-device-candidate.css';","import '../../design/signal-device-candidate.css';\nimport '../../design/signal-reading-candidate.css';"));
edit('src/pages/[...slug].astro',s=>{
 // Add reading routes to exact BaseLayout signal expression; do not change SEO content.
 const anchor=s.match(/signal=\{signalRoute[^\n]*\}>/g);
 if(!anchor||anchor.length!==1)throw Error('Expected exact one signal route expression');
 s=once(s,anchor[0],anchor[0].slice(0,-2)+' || '+JSON.stringify(routes)+'.includes(normalized)}>');
 s=once(s,'<main id="main-content" tabindex="-1" class="ui-site-main max-w-6xl mx-auto px-4 pt-7 md:px-8 md:pt-10">\n    <nav aria-label="Breadcrumb"','<main id="main-content" tabindex="-1" class:list={["ui-site-main max-w-6xl mx-auto px-4 pt-7 md:px-8 md:pt-10",newPage.mode==="guide"?"signal-reading-guide":""]}>\n    <nav aria-label="Breadcrumb"');
 s=once(s,'class="max-w-4xl mx-auto px-5 pt-12"','class="signal-reading-article max-w-4xl mx-auto px-5 pt-12"');
 return once(s,'class="max-w-6xl mx-auto px-5 py-12"','class="signal-reading-index max-w-6xl mx-auto px-5 py-12"');
});
edit('src/components/SiteInformation.astro',s=>once(s,'class="mx-auto max-w-4xl px-5 py-12 text-[#101827] md:py-16"','class="signal-reading-trust mx-auto max-w-4xl px-5 py-12 text-[#101827] md:py-16"'));
// Input lag overlay needs its own focus, independent of the launch button or other controls.
edit('components/tools/InputLagTest.tsx',s=>{
 s=once(s,'const startRef = useRef(0);','const startRef = useRef(0);\n  const activeFieldRef = useRef<HTMLDivElement>(null);');
 s=once(s,'  if (isActive) {\n    return (','  useEffect(() => { if (isActive) activeFieldRef.current?.focus({preventScroll:true}); }, [isActive]);\n\n  if (isActive) {\n    return (');
 return once(s,'className={`fixed inset-0 z-50 flex flex-col items-center justify-center font-mono cursor-crosshair','ref={activeFieldRef} tabIndex={-1} data-testid="input-lag-active-field" aria-label="Input lag visual test area"\n        className={`fixed inset-0 z-50 flex flex-col items-center justify-center font-mono cursor-crosshair');
});
const f='study-evidence/route-candidate-scope.json',scope=JSON.parse(readFileSync(f,'utf8'));scope.routes.push(...routes);
if(scope.routes.length!==54||new Set(scope.routes).size!==54)throw Error('Unexpected full route inventory');
scope.untouched='54 canonical page shells covered; original text, sources, links, legal terms, algorithms and report contracts preserved. Noncanonical 404 and alias untouched.';
writeFileSync(f,JSON.stringify(scope,null,2)+'\n');
