// Non-deployable integration rehearsal on a disposable CI checkout, before full design approval.
// This generator is never imported by the normal build. It may only execute on its dedicated study workflow.
import {readFileSync,writeFileSync,unlinkSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.env.CI!=='true'||process.env.SIGNAL_ROUTE_CANDIDATE!=='1'||process.env.CF_PAGES==='1'||process.env.GITHUB_REF_NAME!=='design/ui-v3-study-20261211')throw Error('Dedicated disposable study CI required');
function once(s,a,b){
 if(s.split(a).length!==2)throw Error('Expected exact unique anchor: '+a.slice(0,100));
 return s.replace(a,()=>b);
}
function edit(path,fn){const before=readFileSync(path,'utf8'),after=fn(before);if(after===before)throw Error('No change '+path);writeFileSync(path,after);}
execFileSync(process.execPath,['scripts/prepare-signal-strip-rehearsal.mjs'],{stdio:'inherit',env:{...process.env,SIGNAL_STRIP_REHEARSAL:'1'}});
for(const lang of ['en','pt'])unlinkSync('src/pages/signal-strip-rehearsal-'+lang+'.astro');
// Restore actual guided session and draft namespace; candidate runs only on localhost.
edit('components/tests/SignalStripRehearsal.tsx',s=>{
 s=once(s,'const linkedInspection: ReturnType<typeof inspectionId> = null as ReturnType<typeof inspectionId>;','const linkedInspection = inspectionId();');
 s=once(s,"'deadpixeltest:rehearsal:signal-strip:v1:'","'deadpixeltest:inspection:v1:'");
 return s;
});
edit('src/layouts/BaseLayout.astro',s=>{
 s=once(s,"import '../../index.css';","import '../../index.css';\nimport '../../design/signal-strip-rehearsal.css';\nimport '../../design/signal-route-candidate.css';");
 s=once(s,"lang?: 'en' | 'pt-BR'; legacy?: boolean; noindex?: boolean;","lang?: 'en' | 'pt-BR'; legacy?: boolean; noindex?: boolean; signal?: boolean;");
 s=once(s,"legacy=false,noindex=false,image=","legacy=false,noindex=false,signal=false,image=");
 s=once(s,"<body data-surface={legacy?'dark':'light'} class={legacy?'min-h-screen bg-[#08090c] text-white antialiased':'min-h-screen bg-[#F6F8FB] text-[#101827] antialiased'}>","<body data-surface={legacy?'dark':'light'} class:list={[legacy?'min-h-screen bg-[#08090c] text-white antialiased':'min-h-screen bg-[#F6F8FB] text-[#101827] antialiased',signal?'signal-page':'']}>");
 return s;
});
edit('src/pages/index.astro',s=>{
 s=once(s,"import ScreenInspection from '../../components/tests/ScreenInspection';","import ScreenInspection from '../../components/tests/SignalStripRehearsal';");
 s=once(s,'canonicalPath="/" lang="en" schema={schema}>','canonicalPath="/" lang="en" schema={schema} signal>');
 const a=s.indexOf('    <div class="ui-home-stage">'),b=s.indexOf('    <section id="quick-answer"',a);
 if(a<0||b<=a)throw Error('Homepage visual boundary missing');
 const old=s.slice(a,b);
 const noscript=old.match(/<noscript>[\s\S]*?<\/noscript>/)?.[0];if(!noscript)throw Error('No-JS message missing');
 const replacement='    <div class="signal-home">\n      <section class="signal-intro" aria-label="Dead pixel test introduction">\n        <p class="signal-kicker">DISPLAY DIAGNOSTICS / 01</p>\n        <h1>Dead Pixel Test</h1>\n        <p>Check any screen with eight solid colors. Find suspicious dots, compare what you see, and record your observations. No installation or automatic diagnosis.</p>\n      </section>\n      <section class="signal-workbench" aria-label="Interactive screen inspection workspace">\n        <ScreenInspection client:only="react" mode="pixels" lang="en" />\n        <div class="signal-workbench-context"><h2>Inspect your screen</h2><p>Start with a color. Observe the surface. Record only what you can actually see.</p></div>\n        '+noscript+'\n        <p class="signal-preview-note">Black, white, red, green, blue and more. Keyboard arrows and touch-friendly controls. Record suspect spots for manual rechecks.</p>\n        <a href="#device-inspection" class="signal-guide-link">Open device inspection checklist <span aria-hidden="true">↓</span></a>\n      </section>\n    </div>\n\n';
 return s.slice(0,a)+replacement+s.slice(b);
});
edit('src/pages/[...slug].astro',s=>{
 s=once(s,"import ScreenInspection from '../../components/tests/ScreenInspection';","import ScreenInspection from '../../components/tests/ScreenInspection';\nimport SignalStrip from '../../components/tests/SignalStripRehearsal';");
 s=once(s,"const canonicalPath=normalized==='/tests/dead-pixel'?'/':newPage?.path||route;","const canonicalPath=normalized==='/tests/dead-pixel'?'/':newPage?.path||route;\nconst signalRoute=newPage?.mode==='pixels';");
 s=once(s,'schema={structuredData ?? toolSchema}>','schema={structuredData ?? toolSchema} signal={signalRoute}>');
 s=once(s,'<header class="ui-landing-hero ui-enter rounded-2xl border border-[#DCE3EA] bg-white shadow-sm p-6 md:p-10">','<header class:list={[signalRoute?"signal-route-head":"ui-landing-hero ui-enter rounded-2xl border border-[#DCE3EA] bg-white shadow-sm p-6 md:p-10"]}>');
 s=once(s,'{!canvasTool && <div class="ui-swatch-track','{!signalRoute && !canvasTool && <div class="ui-swatch-track');
 const old='<div class="ui-inspection-shell p-5 rounded-xl border border-[#20283C] bg-[#0A0B0E] text-white">\n           <ScreenInspection client:only="react" mode={inspectionMode} lang={newPage.lang}\n             defaultDevice={/laptop|notebook/.test(normalized)?\'laptop\':/phone|iphone/.test(normalized)?\'phone\':\'monitor\'} />';
 const variant='<div class:list={[signalRoute?"signal-workbench":"ui-inspection-shell p-5 rounded-xl border border-[#20283C] bg-[#0A0B0E] text-white"]}>\n           {signalRoute ? <SignalStrip client:only="react" mode="pixels" lang={newPage.lang} defaultDevice={/laptop|notebook/.test(normalized)?\'laptop\':/phone|iphone/.test(normalized)?\'phone\':\'monitor\'} /> : <ScreenInspection client:only="react" mode={inspectionMode} lang={newPage.lang} defaultDevice={/laptop|notebook/.test(normalized)?\'laptop\':/phone|iphone/.test(normalized)?\'phone\':\'monitor\'} /> }';
 s=once(s,old,variant);
 return s;
});
mkdirSync('study-evidence',{recursive:true});
writeFileSync('study-evidence/route-candidate-scope.json',JSON.stringify({scope:'DISPOSABLE CI ROUTE CANDIDATE ONLY; no production implementation or release approval',routes:['/','/laptop-screen-dead-pixel-test','/phone-screen-dead-pixel-test','/pt-br','/pt-br/pixel-morto-notebook','/pt-br/pixel-morto-iphone'],preserved:'Same original session key, guided evidence, actual route navigation, SEO/GEO, lower content and original engine; changes confined to temporary checkout.',untouched:'Advanced, legacy, guides, information and calculator route layouts not selected.'},null,2)+'\n');
console.log('Created disposable full-site candidate. Never publish this checkout.');
