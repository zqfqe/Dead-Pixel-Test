// Generate test-only files in a disposable Actions checkout. Do not publish or commit them.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
if(process.env.SIGNAL_STRIP_REHEARSAL!=='1')throw Error('Explicit rehearsal flag required');
const original=readFileSync('components/tests/ScreenInspection.tsx','utf8');
let source=original;
function replaceOnce(before,after){
 if(source.split(before).length!==2)throw Error('Expected exactly one original anchor: '+before.slice(0,100));
 source=source.replace(before,()=>after);
}
replaceOnce("const linkedInspection = inspectionId();","const linkedInspection: ReturnType<typeof inspectionId> = null as ReturnType<typeof inspectionId>;"); // no guided session attachment in rehearsal
replaceOnce("'deadpixeltest:inspection:v1:'","'deadpixeltest:rehearsal:signal-strip:v1:'");
replaceOnce(" const root=useRef<HTMLDivElement>"," const [previewIndex,setPreviewIndex]=useState(0);\n const root=useRef<HTMLDivElement>");
const start=source.indexOf(" return <div ref={root}>");
const end=source.indexOf(' <p className="mt-3 text-xs text-neutral-400">{t.session}',start);
if(start<0||end<start)throw Error('entry boundaries missing');
const old=source.slice(start,end);
const entry=' return <div ref={root}>\n <div className="signal-entry">\n <div className="signal-launch">\n <div className="signal-lead"><p className="signal-kicker">01 / {lang==="pt-BR"?"Preparar":"Prepare"}</p><h2>{lang==="pt-BR"?"Pronto para inspecionar?":"Ready to inspect?"}</h2><p>{lang==="pt-BR"?"Limpe a tela. Nunca pressione ou aqueça o painel.":"Clean your screen. Never press or heat the panel."}</p></div>\n <label className="signal-device">{t.device}<select value={device} onChange={e=>setDevice(e.target.value as Device)}><option value="monitor">{t.monitor}</option><option value="laptop">{t.laptop}</option><option value="phone">{t.phone}</option><option value="tablet">{t.tablet}</option><option value="other">{t.other}</option></select></label>\n <button ref={startButton} type="button" onClick={start} className="signal-start">{t.start}</button>\n <p className="signal-disclaimer">{t.disclaimer}</p></div>\n <div className="signal-visual"><div className="signal-visual-head"><p className="signal-kicker">{lang==="pt-BR"?"02 / Amostra de cor":"02 / Color preview"}</p><span className="signal-count" aria-live="polite">{patternLabel(patterns[previewIndex].name)} · {previewIndex+1}/{patterns.length}</span></div>\n <div className="signal-preview" data-testid="signal-preview" aria-hidden="true" style={{backgroundColor:patterns[previewIndex].color||"#000",backgroundImage:patterns[previewIndex].background,backgroundSize:patterns[previewIndex].backgroundSize}}/>\n <div role="group" aria-label={lang==="pt-BR"?"Amostras de cor":"Color previews"} className="signal-palette">{patterns.map((p,i)=><button key={p.name} type="button" className="signal-swatch" aria-pressed={i===previewIndex} onClick={()=>setPreviewIndex(i)}><i aria-hidden="true" style={{backgroundColor:p.color||"#000",backgroundImage:p.background,backgroundSize:p.backgroundSize}}/>{patternLabel(p.name)}</button>)}</div>\n <p className="signal-preview-note">{lang==="pt-BR"?"Amostra apenas. Use a tela cheia para inspecionar.":"Preview only. Start full-screen inspection to check your display."}</p></div></div>\n <div className="signal-evidence"><h2>{t.report}</h2>{!marks.length&&<p className="text-sm text-neutral-400">{t.none}</p>}\n';
replaceOnce(old,entry);
replaceOnce(' {active&&<div ref={dialog}', ' </div>\n {active&&<div ref={dialog}');
const component='components/tests/SignalStripRehearsal.tsx';
writeFileSync(component,source,{flag:'wx'});
for(const [code,lang,heading,desc,guide] of [
 ['en','en','Dead Pixel Test','Inspect your screen with eight solid colors. Compare suspicious spots and record what you see.',[['Prepare','Clean your screen and reduce reflections.'],['Inspect','Compare the eight static color fields.'],['Record','Mark suspect spots and export your observations.']]],
 ['pt','pt-BR','Teste de pixel morto','Inspecione sua tela com oito cores sólidas. Compare pontos suspeitos e registre o que você vê.',[['Prepare','Limpe a tela e reduza os reflexos.'],['Inspecione','Compare os oito padrões de cor estática.'],['Registre','Marque pontos suspeitos e exporte suas observações.']]]
]){
 const html='---\nimport "../../index.css";\nimport "../../design/signal-strip-rehearsal.css";\nimport ScreenInspection from "../../components/tests/SignalStripRehearsal";\n---\n<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="robots" content="noindex,nofollow"/><title>'+heading+' — UI rehearsal</title></head><body class="signal-page"><header class="signal-top"><div class="signal-shell"><span class="signal-brand"><span aria-hidden="true" class="signal-pixel">'+ '<i></i>'.repeat(9)+'</span>DeadPixelTest</span><span class="signal-notice">DESIGN REHEARSAL · NOT LIVE</span></div></header><main class="signal-shell"><div class="signal-intro"><p class="signal-kicker">C / Signal Strip</p><h1>'+heading+'</h1><p>'+desc+'</p></div><div class="signal-workbench"><ScreenInspection client:only="react" mode="pixels" lang="'+lang+'" /></div><section class="signal-guide"><h2>'+(code==='pt'?'Como testar':'How to test')+'</h2><ol>'+guide.map(g=>'<li><b>'+g[0]+'</b><span>'+g[1]+'</span></li>').join('')+'</ol></section></main></body></html>\n';
 writeFileSync('src/pages/__signal-strip-rehearsal-'+code+'.astro',html,{flag:'wx'});
}
mkdirSync('study-evidence',{recursive:true});
writeFileSync('study-evidence/rehearsal-source.json',JSON.stringify({originalSha256:createHash('sha256').update(original).digest('hex'),rehearsalSha256:createHash('sha256').update(source).digest('hex'),scope:'Temporary UI-only copy, isolated draft namespace and guided attachment disabled; original production engine unchanged. No canonical page changed or generated preview deployed.'},null,2)+'\n');
console.log('Created isolated test-only rehearsal source; canonical source untouched.');
