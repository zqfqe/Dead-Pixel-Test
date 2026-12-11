// Extend the actual-route study to six specialist routes; never publish generated files.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(process.env.CI!=='true'||process.env.SIGNAL_ROUTE_CANDIDATE!=='1'||process.env.CF_PAGES==='1'||process.env.GITHUB_REF_NAME!=='design/ui-v3-study-20261211')throw Error('Dedicated study CI required');
execFileSync(process.execPath,['scripts/prepare-signal-route-candidate.mjs'],{stdio:'inherit'});
const edit=(path,fn)=>{const old=readFileSync(path,'utf8'),next=fn(old);if(next===old)throw Error('No change '+path);writeFileSync(path,next)};
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique anchor: '+a.slice(0,90));return s.replace(a,()=>b)}
edit('src/pages/[...slug].astro',s=>{
 s=once(s,"const signalRoute=newPage?.mode==='pixels';","const signalRoute=Boolean(newPage && ['pixels','fixer','lines','retention','contrast'].includes(newPage.mode));");
 return once(s,'<SignalStrip client:only="react" mode="pixels" lang={newPage.lang}','<SignalStrip client:only="react" mode={inspectionMode} lang={newPage.lang}');
});
edit('components/tests/SignalStripRehearsal.tsx',s=>{
 s=once(s,'<div className="signal-entry">','<div className={"signal-entry"+(mode!=="pixels"?" signal-specialist":"")} data-inspection-mode={mode}>');
 const a=s.indexOf('<div role="group" aria-label={lang==="pt-BR"?"Amostras de cor":"Color previews"}');
 const b=s.indexOf('<p className="signal-preview-note">',a);
 if(a<0||b<=a)throw Error('Original palette missing');
 const palette=s.slice(a,b);
 const advanced='<div className="signal-pattern-controls"><label>{t.patterns}<select value={previewIndex} onChange={e=>setPreviewIndex(Number(e.target.value))}>{patterns.map((p,i)=><option key={p.name} value={i}>{patternLabel(p.name)}</option>)}</select></label><button type="button" aria-label={t.prev} onClick={()=>setPreviewIndex(i=>(i+patterns.length-1)%patterns.length)}>←</button><button type="button" aria-label={t.next} onClick={()=>setPreviewIndex(i=>(i+1)%patterns.length)}>→</button></div><p className="signal-preview-note">{modeHint}</p>';
 return s.slice(0,a)+'{mode==="pixels"?('+palette.trim()+'): (<>'+advanced+'</>)}\n '+s.slice(b);
});
const f='study-evidence/route-candidate-scope.json',scope=JSON.parse(readFileSync(f,'utf8'));
scope.routes.push('/dead-pixel-fixer','/dead-pixel-line-test','/image-retention-test','/screen-contrast-test','/pt-br/reparar-pixel-preso','/pt-br/teste-de-cores');
scope.untouched='Other advanced, legacy, guides and calculators outside the twelve-route candidate remain unchanged.';
writeFileSync(f,JSON.stringify(scope,null,2)+'\n');
