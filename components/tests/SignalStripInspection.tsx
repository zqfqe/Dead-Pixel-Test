import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {attachEvidence,inspectionId} from '../../data/inspectionEvidence';
type Name='Black'|'White'|'Red'|'Green'|'Blue'|'Cyan'|'Magenta'|'Yellow'|'Gray'|'Gray steps'|'Near black'|'Near white'|'Horizontal'|'Vertical'|'Horizontal fine'|'Vertical fine'|'Grid'|'Checkerboard'|'Gradient'|'Red gradient'|'Green gradient'|'Blue gradient'|'Black levels'|'White levels'|'Color bars';
type Pattern={name:Name;color?:string;background?:string;backgroundSize?:string};
type Category='unclassified'|'dark'|'bright'|'stuck-color'|'dust-or-surface'|'line-or-other'|'uncertain';
type Device='monitor'|'laptop'|'phone'|'tablet'|'other';
type Mark={id:string;x:number;y:number;colors:string[];notVisibleOn:string[];category:Category;notes:string;viewport:{width:number;height:number;dpr:number;orientation:string}};
const CORNER_STYLES:React.CSSProperties[]=[
 {top:'max(0.75rem,env(safe-area-inset-top))',right:'max(0.75rem,env(safe-area-inset-right))'},
 {bottom:'max(0.75rem,env(safe-area-inset-bottom))',right:'max(0.75rem,env(safe-area-inset-right))'},
 {bottom:'max(0.75rem,env(safe-area-inset-bottom))',left:'max(0.75rem,env(safe-area-inset-left))'},
 {top:'max(0.75rem,env(safe-area-inset-top))',left:'max(0.75rem,env(safe-area-inset-left))'}
];
const CORE:Name[]=['Black','White','Red','Green','Blue','Cyan','Magenta','Yellow'];
const PATTERNS:Pattern[]=[
{name:'Black',color:'#000'},{name:'White',color:'#fff'},{name:'Red',color:'#f00'},{name:'Green',color:'#0f0'},
{name:'Blue',color:'#00f'},{name:'Cyan',color:'#0ff'},{name:'Magenta',color:'#f0f'},{name:'Yellow',color:'#ff0'},
{name:'Gray',color:'#808080'},
{name:'Gray steps',background:'linear-gradient(90deg,#000 0 12.5%,#101010 12.5% 25%,#202020 25% 37.5%,#404040 37.5% 50%,#808080 50% 62.5%,#b0b0b0 62.5% 75%,#e0e0e0 75% 87.5%,#fff 87.5% 100%)'},
{name:'Near black',background:'linear-gradient(90deg,#000 0 12.5%,#010101 12.5% 25%,#020202 25% 37.5%,#030303 37.5% 50%,#050505 50% 62.5%,#080808 62.5% 75%,#0c0c0c 75% 87.5%,#101010 87.5% 100%)'},
{name:'Near white',background:'linear-gradient(90deg,#efefef 0 12.5%,#f2f2f2 12.5% 25%,#f5f5f5 25% 37.5%,#f7f7f7 37.5% 50%,#f9f9f9 50% 62.5%,#fbfbfb 62.5% 75%,#fdfdfd 75% 87.5%,#fff 87.5% 100%)'},
{name:'Horizontal',background:'repeating-linear-gradient(0deg,#000 0 12px,#fff 12px 24px)'},
{name:'Vertical',background:'repeating-linear-gradient(90deg,#000 0 12px,#fff 12px 24px)'},
{name:'Horizontal fine',background:'repeating-linear-gradient(0deg,#000 0 1px,#fff 1px 2px)'},
{name:'Vertical fine',background:'repeating-linear-gradient(90deg,#000 0 1px,#fff 1px 2px)'},
{name:'Grid',color:'#000',background:'repeating-linear-gradient(0deg,transparent 0 15px,#fff 15px 16px),repeating-linear-gradient(90deg,transparent 0 15px,#fff 15px 16px)'},
{name:'Checkerboard',background:'repeating-conic-gradient(#222 0% 25%,#ddd 0% 50%)',backgroundSize:'64px 64px'},
{name:'Gradient',background:'linear-gradient(90deg,#000,#444,#888,#ccc,#fff)'},
{name:'Red gradient',background:'linear-gradient(90deg,#000000,#550000,#aa0000,#ff0000)'},
{name:'Green gradient',background:'linear-gradient(90deg,#000000,#005500,#00aa00,#00ff00)'},
{name:'Blue gradient',background:'linear-gradient(90deg,#000000,#000055,#0000aa,#0000ff)'},
{name:'Black levels',background:'linear-gradient(90deg,#000 0 12.5%,#020202 12.5% 25%,#040404 25% 37.5%,#060606 37.5% 50%,#080808 50% 62.5%,#0b0b0b 62.5% 75%,#0d0d0d 75% 87.5%,#101010 87.5% 100%)'},
{name:'White levels',background:'linear-gradient(90deg,#efefef 0 12.5%,#f2f2f2 12.5% 25%,#f5f5f5 25% 37.5%,#f8f8f8 37.5% 50%,#fafafa 50% 62.5%,#fcfcfc 62.5% 75%,#fefefe 75% 87.5%,#ffffff 87.5% 100%)'},
{name:'Color bars',background:'linear-gradient(90deg,#fff 0 14.285%,#ff0 14.285% 28.57%,#0ff 28.57% 42.855%,#0f0 42.855% 57.14%,#f0f 57.14% 71.425%,#f00 71.425% 85.71%,#00f 85.71% 100%)'}
];
const PT_PATTERN_NAMES: Partial<Record<Name,string>>={
 Black:'Preto',White:'Branco',Red:'Vermelho',Green:'Verde',Blue:'Azul',
 Cyan:'Ciano',Magenta:'Magenta',Yellow:'Amarelo',Gray:'Cinza',
 'Gray steps':'Escala de cinza','Near black':'Quase preto','Near white':'Quase branco',
 Horizontal:'Linhas horizontais',Vertical:'Linhas verticais',
 'Horizontal fine':'Linhas horizontais finas','Vertical fine':'Linhas verticais finas',
 Grid:'Grade',Checkerboard:'Xadrez',Gradient:'Gradiente','Red gradient':'Gradiente vermelho','Green gradient':'Gradiente verde','Blue gradient':'Gradiente azul','Black levels':'Níveis próximos do preto','White levels':'Níveis próximos do branco','Color bars':'Barras de cores'
};
const TEXT={
 en:{start:'Start full-screen inspection',exit:'Exit test',prev:'Previous color',next:'Next color',mark:'Mark suspect spot',stop:'Stop marking',show:'Show marks',hide:'Hide marks',undo:'Undo mark',export:'Export self-check JSON',print:'Download printable HTML report',hint:'Inspect this static pattern. Arrow keys move between patterns. Marked positions are approximate CSS viewport ratios, not physical panel pixels.',disclaimer:'User-observed self-check only. Not an automated hardware diagnosis, certification or warranty decision.',fullscreen:'Native fullscreen was denied or unavailable. The on-page overlay remains usable.',device:'Device',monitor:'Monitor',laptop:'Laptop',phone:'Phone',tablet:'Tablet',other:'Other',marks:'Suspect spots',category:'Observation',uncategorized:'Not classified',dark:'Dark / black spot',bright:'Bright spot',stuck:'Color appears stuck',line:'Line or other pattern',unknown:'Not sure',dust:'Dust / surface mark',notes:'Notes',remove:'Remove',selected:'Selected spot',recheck:'Still visible on this color',notSeen:'Not visible on this color',clearCheck:'Clear this color check',recheckState:'This color',recordedVisible:'Visible',recordedAbsent:'Not visible',recordedUnknown:'Not checked',absentColors:'Not visible on',reviewMatrix:'Color-by-color observation matrix',layoutWarning:'The display viewport, scaling or orientation has changed since a spot was recorded. Positions are approximate; check the same physical location again before comparing or sharing this report.',exported:'Report exported',reviewGuide:'Observed colors are manual notes, not confirmed hardware results.',patch:'Static patch',patchSize:'Patch size',printAction:'Print this report',none:'No suspect spots recorded.',report:'Screen self-check report',created:'Created',screen:'Browser screen (CSS px)',viewport:'Viewport (CSS px)',dpr:'Device pixel ratio',orientation:'Orientation',colors:'Observed on',position:'Approximate position',clear:'Clear marks',patterns:'Patterns',jump:'Jump to',swipe:'Swipe horizontally on the test area to change patterns (or use the arrow keys).',maximum:'Maximum 50 spots. Remove a mark to add another.',preflight:'Before you start',preflightNote:'This checklist is a guide, not a requirement to start. Press Escape or use Exit test at any time.',session:'Session only — no automatic upload or saved account.',progress:'Patterns viewed',newSession:'New empty session',import:'Import previous JSON report (local only)',importHeading:'Resume a previous self-check',importOk:'Previous self-check loaded locally. Review each marked spot before continuing.',importInvalid:'This JSON is not a valid self-check report (up to 50 spots, max 128 KB).',minimal:'Hide controls',controls:'Show controls',move:'Move controls to next corner'},
 pt:{start:'Iniciar inspeção em tela cheia',exit:'Sair do teste',prev:'Cor anterior',next:'Próxima cor',mark:'Marcar ponto suspeito',stop:'Parar marcação',show:'Mostrar marcas',hide:'Ocultar marcas',undo:'Desfazer marca',export:'Exportar inspeção JSON',print:'Baixar relatório HTML para impressão',hint:'Observe este padrão estático. Use as setas para alternar. As posições são proporções aproximadas da área CSS visível, não pixels físicos.',disclaimer:'Registro visual do usuário. Não é diagnóstico automático, laudo técnico ou garantia.',fullscreen:'A tela cheia nativa não está disponível. A sobreposição continua funcionando.',device:'Dispositivo',monitor:'Monitor',laptop:'Notebook',phone:'Celular',tablet:'Tablet',other:'Outro',marks:'Pontos suspeitos',category:'Observação',uncategorized:'Não classificado',dark:'Ponto escuro / preto',bright:'Ponto brilhante',stuck:'Cor aparentemente presa',line:'Linha ou outro padrão',unknown:'Não sei',dust:'Poeira / marca na superfície',notes:'Observações',remove:'Remover',selected:'Ponto selecionado',recheck:'Ainda visível nesta cor',notSeen:'Não visível nesta cor',clearCheck:'Limpar confirmação desta cor',recheckState:'Nesta cor',recordedVisible:'Visível',recordedAbsent:'Não visível',recordedUnknown:'Não verificado',absentColors:'Não visível em',reviewMatrix:'Tabela de observações por cor',layoutWarning:'A área da tela, a escala ou a orientação mudou desde a marcação. As posições são aproximadas; confira o mesmo local físico antes de comparar ou compartilhar o relatório.',exported:'Relatório exportado',reviewGuide:'As cores registradas são observações manuais, não um laudo de hardware.',patch:'Área de cor estática',patchSize:'Tamanho da área',printAction:'Imprimir este relatório',none:'Nenhum ponto suspeito registrado.',report:'Relatório de inspeção visual',created:'Criado em',screen:'Tela do navegador (px CSS)',viewport:'Área visível (px CSS)',dpr:'Proporção de pixels do dispositivo',orientation:'Orientação',colors:'Observado em',position:'Posição aproximada',clear:'Limpar marcas',patterns:'Padrões',jump:'Ir para',swipe:'Deslize na horizontal sobre a área do teste para mudar o padrão (ou use as setas do teclado).',maximum:'Limite de 50 pontos. Remova uma marca para adicionar outra.',preflight:'Antes de começar',preflightNote:'Este roteiro é uma orientação, não é obrigatório para iniciar. Pressione Escape ou use Sair do teste quando desejar.',session:'Somente nesta sessão — sem envio automático ou conta salva.',progress:'Padrões observados',newSession:'Nova sessão vazia',import:'Importar relatório JSON anterior (somente local)',importHeading:'Continuar uma inspeção anterior',importOk:'Inspeção anterior carregada localmente. Revise os pontos antes de continuar.',importInvalid:'O arquivo JSON não é um relatório de inspeção válido (até 50 pontos e 128 KB).',minimal:'Ocultar controles',controls:'Mostrar controles',move:'Mover controles para o próximo canto'}
};
const PRECHECK={
 en:[
  'Clean the glass gently and check whether dust or a screen protector could explain a spot.',
  'Move the browser window to the screen being checked and reduce bright reflections.',
  'Note Night Shift, HDR, display scaling and adaptive brightness before interpreting colors.',
  'Use comfortable brightness; never press, heat or strike the panel.'
 ],
 pt:[
  'Limpe o vidro com cuidado e veja se poeira ou película podem explicar o ponto.',
  'Mova a janela para a tela a testar e reduza reflexos intensos.',
  'Observe Night Shift, HDR, escala da tela e brilho automático antes de interpretar as cores.',
  'Use brilho confortável; nunca pressione, aqueça ou bata no painel.'
 ]
};
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const save=(body:string,type:string,name:string)=>{const u=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
export const ScreenInspection:React.FC<{mode?:'pixels'|'fixer'|'lines'|'retention'|'contrast';lang?:'en'|'pt-BR';defaultDevice?:Device}>=({mode='pixels',lang='en',defaultDevice='monitor'})=>{
 const t=lang==='pt-BR'?TEXT.pt:TEXT.en;
 const patterns=useMemo(()=>{
 const select=(names:Name[])=>names.map(name=>PATTERNS.find(p=>p.name===name)).filter((p):p is Pattern=>Boolean(p));
 if(mode==='lines')return select(['Black','White','Red','Green','Blue','Horizontal','Vertical','Horizontal fine','Vertical fine','Grid']);
 if(mode==='retention')return select(['Gray','Near black','Near white','White','Black','Red','Green','Blue']);
 if(mode==='contrast')return select(['Black','White','Gray','Gray steps','Black levels','White levels','Gradient','Red gradient','Green gradient','Blue gradient','Color bars','Checkerboard','Near black','Near white']);
 return select(CORE);
},[mode]);
const modeHint=mode==='lines'
 ? (lang==='pt-BR'?'Compare fundos sólidos e padrões de linhas grossas e finas. Linhas finas são pixels CSS e podem não coincidir com pixels físicos do painel.':'Compare solid-color fields with coarse and fine line patterns. Fine lines are CSS pixels and may not align with physical panel pixels.')
 : mode==='retention'
 ? (lang==='pt-BR'?'Observe um fundo cinza neutro em busca de contornos residuais. Alterne cores por pouco tempo; este teste não distingue nem repara burn-in permanente.':'Look for a ghost outline on neutral gray. Change patterns briefly; this test cannot distinguish or repair permanent burn-in.')
 : mode==='contrast' ? (lang==='pt-BR'?'Compare níveis de preto e branco, gradientes suaves e barras de cor. Isto não mede nits, contraste físico ou cobertura de gama.':'Compare black and white levels, smooth color ramps and color bars. This is not a calibrated measurement of nits, physical contrast or gamut.') : t.hint;
 const linkedInspection = inspectionId();
 // Linked device sessions start independently: never restore a generic draft.
 const draftKey = 'deadpixeltest:inspection:v1:' + mode + ':' + defaultDevice;
 const [restoredDraftKey, setRestoredDraftKey] = useState('');
 const [draftStatus, setDraftStatus] = useState<'idle' | 'saved' | 'unavailable'>('idle');
 const [,setViewportRevision]=useState(0);
 const [importStatus,setImportStatus]=useState(''),[active,setActive]=useState(false),[index,setIndex]=useState(0),[viewed,setViewed]=useState<Name[]>([]),[hideControls,setHideControls]=useState(false),[compactCorner,setCompactCorner]=useState(0),[markMode,setMarkMode]=useState(false),[showMarks,setShowMarks]=useState(false),[marks,setMarks]=useState<Mark[]>([]),[selected,setSelected]=useState(''),[device,setDevice]=useState<Device>(defaultDevice),[started,setStarted]=useState(''),[ran,setRan]=useState(false),[warning,setWarning]=useState(false),[patchColor,setPatchColor]=useState('#f00'),[patchSize,setPatchSize]=useState(140),[patchPos,setPatchPos]=useState({x:50,y:50});
 const [previewIndex,setPreviewIndex]=useState(0);
 const [hydrated,setHydrated]=useState(false);
 useEffect(()=>{setHydrated(true);},[]);
 const root=useRef<HTMLDivElement>(null),dialog=useRef<HTMLDivElement>(null),startButton=useRef<HTMLButtonElement>(null),native=useRef(false);
 const touchStart=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{
   let frame=0;
   const onLayoutChange=()=>{
     if(frame)cancelAnimationFrame(frame);
     frame=requestAnimationFrame(()=>{frame=0;setViewportRevision(v=>v+1);});
   };
   window.addEventListener('resize',onLayoutChange,{passive:true});
   window.addEventListener('orientationchange',onLayoutChange);
   window.visualViewport?.addEventListener('resize',onLayoutChange);
   return ()=>{
     window.removeEventListener('resize',onLayoutChange);
     window.removeEventListener('orientationchange',onLayoutChange);
     window.visualViewport?.removeEventListener('resize',onLayoutChange);
     if(frame)cancelAnimationFrame(frame);
   };
 },[]);
 const patternLabel=(name:Name)=>lang==='pt-BR'?(PT_PATTERN_NAMES[name]??name):name;
 const current=patterns[index]??patterns[0],isFixer=mode==='fixer';
 const layoutChanged=marks.some(m=>{
   const old=m.viewport;
   const currentOrientation=screen.orientation?.type??(innerWidth>=innerHeight?'landscape':'portrait');
   const oldOrientation=old.orientation.startsWith('landscape')?'landscape':old.orientation.startsWith('portrait')?'portrait':old.orientation;
   const newOrientation=currentOrientation.startsWith('landscape')?'landscape':currentOrientation.startsWith('portrait')?'portrait':currentOrientation;
   return Math.abs(old.width-innerWidth)>Math.max(20,old.width*0.05)
    ||Math.abs(old.height-innerHeight)>Math.max(30,old.height*0.05)
    ||Math.abs(old.dpr-devicePixelRatio)>0.05||oldOrientation!==newOrientation;
 });
 useEffect(()=>{if(active)setViewed(prev=>prev.includes(current.name)?prev:[...prev,current.name]);},[active,current.name]);
 const beginNewSession=()=>{setImportStatus('');setMarks([]);setSelected('');setStarted('');setViewed([]);setRan(false);setShowMarks(false);setMarkMode(false);};
 const next=useCallback(()=>setIndex(i=>(i+1)%patterns.length),[patterns.length]),prev=useCallback(()=>setIndex(i=>(i-1+patterns.length)%patterns.length),[patterns.length]);
 const onTouchStart=(e:React.TouchEvent<HTMLDivElement>)=>{
   if(markMode||isFixer||e.touches.length!==1){touchStart.current=null;return;}
   touchStart.current={x:e.touches[0].clientX,y:e.touches[0].clientY};
 };
 const onTouchEnd=(e:React.TouchEvent<HTMLDivElement>)=>{
   const begin=touchStart.current;touchStart.current=null;
   if(!begin||markMode||isFixer||!e.changedTouches.length)return;
   const dx=e.changedTouches[0].clientX-begin.x;
   const dy=e.changedTouches[0].clientY-begin.y;
   if(Math.abs(dx)>=50&&Math.abs(dx)>Math.abs(dy)*1.4){dx<0?next():prev();}
 };
 const view=()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,orientation:screen.orientation?.type??(innerWidth>=innerHeight?'landscape':'portrait')});
 const exit=useCallback(()=>{setActive(false);setMarkMode(false);if(native.current&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});native.current=false;requestAnimationFrame(()=>startButton.current?.focus());},[]);
 useEffect(()=>{if(!active)return;const old=document.body.style.overflow;document.body.style.overflow='hidden';
 const key=(e:KeyboardEvent)=>{const el=e.target as HTMLElement;const form=['INPUT','SELECT','TEXTAREA'].includes(el?.tagName)||el?.isContentEditable;if(e.key==='Escape'){e.preventDefault();exit();}else if(e.key==='Tab'){const list=dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])');if(list?.length){const first=list[0],last=list[list.length-1];if(!dialog.current?.contains(document.activeElement)){e.preventDefault();first.focus();}else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}else if(!form&&e.key==='ArrowRight'){e.preventDefault();next();}else if(!form&&e.key==='ArrowLeft'){e.preventDefault();prev();}};
 const visibility=()=>{if(document.visibilityState==='hidden')exit();},full=()=>{if(native.current&&!document.fullscreenElement)exit();};
 const focusGuard=(e:FocusEvent)=>{
   const panel=dialog.current;
   if(panel&&e.target instanceof Node&&!panel.contains(e.target)){
     panel.querySelector<HTMLElement>('button')?.focus();
   }
 };
 document.addEventListener('keydown',key);
 document.addEventListener('focusin',focusGuard);
 document.addEventListener('visibilitychange',visibility);
 document.addEventListener('fullscreenchange',full);
 dialog.current?.querySelector<HTMLElement>('button')?.focus();
 return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',key);document.removeEventListener('focusin',focusGuard);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('fullscreenchange',full);};
 },[active,exit,next,prev]);
 useEffect(()=>{
   if(!active)return;
   const frame=requestAnimationFrame(()=>{
     const panel=dialog.current;
     if(panel&&!panel.contains(document.activeElement)){
       panel.querySelector<HTMLElement>('button')?.focus();
     }
   });
   return()=>cancelAnimationFrame(frame);
 },[active,hideControls]);
 const start=async()=>{touchStart.current=null;setHideControls(false);setCompactCorner(0);setIndex(0);setMarkMode(false);setShowMarks(false);setActive(true);setWarning(false);setRan(true);setStarted(x=>x||new Date().toISOString());if(root.current&&typeof root.current.requestFullscreen==='function'){try{await root.current.requestFullscreen();native.current=true;}catch{setWarning(true);}}else setWarning(true);};
 const mark=(e:React.MouseEvent<HTMLDivElement>)=>{if(!markMode&&!isFixer)return;const b=e.currentTarget.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height));if(isFixer&&!markMode){setPatchPos({x:x*100,y:y*100});return;}if(marks.length>=50)return;const id=crypto.randomUUID?.()??String(Date.now());setMarks(v=>[...v,{id,x,y,colors:[current.name],notVisibleOn:[],category:'unclassified',notes:'',viewport:view()}]);setSelected(id);setShowMarks(true);};
 const update=(id:string,p:Partial<Mark>)=>setMarks(v=>v.map(m=>m.id===id?{...m,...p}:m));
 const setColorObservation=(id:string,color:Name,status:'visible'|'absent'|'unknown')=>{
   setMarks(items=>items.map(item=>{
     if(item.id!==id)return item;
     const colors=item.colors.filter(name=>name!==color);
     const notVisibleOn=item.notVisibleOn.filter(name=>name!==color);
     if(status==='visible')colors.push(color);
     if(status==='absent')notVisibleOn.push(color);
     return {...item,colors,notVisibleOn};
   }));
 };
 const currentMark=marks.find(m=>m.id===selected);
 const currentObservation=currentMark?.colors.includes(current.name)?'visible':currentMark?.notVisibleOn.includes(current.name)?'absent':'unknown';
 const payload=()=>({kind:'user_observed_screen_inspection',certified:false,testMode:mode,disclaimer:t.disclaimer,createdAt:started||new Date().toISOString(),exportedAt:new Date().toISOString(),viewportChangedSinceMark:layoutChanged,deviceType:device,browserScreen:{cssWidth:screen.width,cssHeight:screen.height},viewport:view(),observedPatterns:viewed,observedCount:viewed.length,totalPatterns:patterns.length,marks:marks.map(m=>({xRatio:m.x,yRatio:m.y,observedOn:m.colors,notObservedOn:m.notVisibleOn,category:m.category,notes:m.notes,viewportAtMark:m.viewport}))});
 const applyReport = (raw: unknown) => {
    if (!raw || typeof raw !== 'object') throw Error('invalid JSON');
    const report = raw as Record<string, unknown>;
    if(report.kind!=='user_observed_screen_inspection'||report.certified!==false||!Array.isArray(report.marks)||report.marks.length>50||(report.testMode!==undefined&&report.testMode!==mode))throw Error('incorrect report type or mode');
    const allowedCategories=new Set<Category>(['unclassified','dark','bright','stuck-color','dust-or-surface','line-or-other','uncertain']);
    const allowedPatterns=new Set<string>(patterns.map(p=>p.name));
    const normalizeNames=(value:unknown):string[]=>{
      if(!Array.isArray(value)||value.length>30||!value.every(x=>typeof x==='string'&&allowedPatterns.has(x)))throw Error('invalid pattern names');
      return [...new Set(value as string[])];
    };
    const imported:Mark[]=report.marks.map((row:unknown)=>{
      if(!row||typeof row!=='object')throw Error('invalid mark');
      const m=row as Record<string,unknown>;
      const x=Number(m.xRatio),y=Number(m.yRatio);
      if(typeof m.xRatio!=='number'||typeof m.yRatio!=='number'||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1)throw Error('invalid coordinates');
      const colors=normalizeNames(m.observedOn);
      const notVisibleOn=normalizeNames(m.notObservedOn??[]);
      if(colors.some(c=>notVisibleOn.includes(c)))throw Error('conflicting observations');
      if(typeof m.category!=='string'||!allowedCategories.has(m.category as Category))throw Error('unknown category');
      if(typeof m.notes!=='string'||m.notes.length>500)throw Error('invalid notes');
      const v=m.viewportAtMark;
      const viewport= v&&typeof v==='object' ? v as Record<string,unknown> : null;
      const measured=viewport&&
        typeof viewport.width==='number'&&Number.isFinite(viewport.width)&&viewport.width>0&&viewport.width<25000&&
        typeof viewport.height==='number'&&Number.isFinite(viewport.height)&&viewport.height>0&&viewport.height<25000&&
        typeof viewport.dpr==='number'&&Number.isFinite(viewport.dpr)&&viewport.dpr>0&&viewport.dpr<=20&&
        typeof viewport.orientation==='string'&&viewport.orientation.length<=80
        ? {width:viewport.width as number,height:viewport.height as number,dpr:viewport.dpr as number,orientation:viewport.orientation as string}
        : view();
      return {id:crypto.randomUUID?.()??String(Date.now()+Math.random()),x,y,colors,notVisibleOn,category:m.category as Category,notes:m.notes,viewport:measured};
    });
    const currentPatterns=new Set<string>(patterns.map(p=>p.name));
    const observed=(report.observedPatterns===undefined?[]:normalizeNames(report.observedPatterns)).filter(p=>currentPatterns.has(p));
    const validDate=typeof report.createdAt==='string'&&report.createdAt.length<=40&&!Number.isNaN(Date.parse(report.createdAt));
    const deviceType=typeof report.deviceType==='string'&&['monitor','laptop','phone','tablet','other'].includes(report.deviceType)?report.deviceType:'other';
    setMarks(imported);
    setSelected(imported[0]?.id??'');
    setShowMarks(imported.length>0);
    setViewed(observed as Name[]);
    setDevice(deviceType as Device);
    setStarted(validDate?report.createdAt as string:new Date().toISOString());
    setRan(true);
 };
 useEffect(() => {
   try {
     const stored = linkedInspection ? null : window.localStorage.getItem(draftKey);
     if (stored) applyReport(JSON.parse(stored));
   } catch {
     // A blocked store or a corrupt draft must not prevent a new inspection.
   }
   setRestoredDraftKey(draftKey);
 }, [draftKey, linkedInspection]);

 useEffect(() => {
   if (linkedInspection || restoredDraftKey !== draftKey) return;
   try {
     if (ran) {
       window.localStorage.setItem(draftKey, JSON.stringify(payload()));
       setDraftStatus('saved');
     } else {
       window.localStorage.removeItem(draftKey);
       setDraftStatus('idle');
     }
   } catch {
     setDraftStatus('unavailable');
   }
 }, [restoredDraftKey, draftKey, linkedInspection, ran, marks, viewed, started, device]);

 const importJson = async (event: React.ChangeEvent<HTMLInputElement>) => {
   const file = event.currentTarget.files?.[0];
   event.currentTarget.value = '';
   if (!file) return;
   try {
     if (file.size < 2 || file.size > 128 * 1024) throw Error('invalid file size');
     applyReport(JSON.parse(await file.text()));
     setImportStatus(t.importOk);
   } catch {
     setImportStatus(t.importInvalid);
   }
 };
 const exportJson=()=>save(JSON.stringify(payload(),null,2),'application/json;charset=utf-8','screen-self-check.json');
 const printReport=()=>{
  const report=payload();
  const isBR=lang==='pt-BR';
  const labels=isBR
   ? {mode:'Modo de teste',marked:'Área ao marcar',current:'Área atual',matrix:'Observações por cor',status:'Resultado',visible:'Visível',absent:'Não visível',unknown:'Não verificado',point:'Ponto',summary:'Resumo dos pontos',visited:'Padrões vistos',category:'Classificação'}
   : {mode:'Test mode',marked:'Viewport at mark',current:'Current viewport',matrix:'Color-by-color observations',status:'Observation',visible:'Visible',absent:'Not visible',unknown:'Not checked',point:'Spot',summary:'Suspect spot summary',visited:'Patterns viewed',category:'Category'};
  const categoryLabels:Record<Category,string>={
   unclassified:t.uncategorized,dark:t.dark,bright:t.bright,'stuck-color':t.stuck,
   'dust-or-surface':t.dust,'line-or-other':t.line,uncertain:t.unknown
  };
  const geometry=(g:{width:number;height:number;dpr:number;orientation:string})=>
   String(g.width)+' × '+String(g.height)+' CSS px; DPR '+String(g.dpr)+'; '+esc(g.orientation);
  const summary=report.marks.map((m,i)=>
   '<tr><th scope="row">'+(i+1)+'</th><td>'+(m.xRatio*100).toFixed(1)+'%, '+(m.yRatio*100).toFixed(1)+
   '%</td><td>'+esc(categoryLabels[m.category]||m.category)+'</td><td>'+esc(m.notes||'—')+
   '</td><td>'+esc(m.observedOn.join(', ')||'—')+'</td><td>'+esc(m.notObservedOn.join(', ')||'—')+'</td><td>'+geometry(m.viewportAtMark)+'</td></tr>').join('');
  const matrices=report.marks.map((m,i)=>{
   const rows=patterns.map(p=>{
    const status=m.observedOn.includes(p.name)?labels.visible:m.notObservedOn.includes(p.name)?labels.absent:labels.unknown;
    return '<tr><th scope="row">'+esc(patternLabel(p.name))+'</th><td>'+esc(status)+'</td></tr>';
   }).join('');
   return '<section class="spot"><h3>'+esc(labels.point)+' '+(i+1)+'</h3><p>'+esc(t.position)+': '+
    (m.xRatio*100).toFixed(1)+'%, '+(m.yRatio*100).toFixed(1)+'% · '+esc(labels.marked)+': '+
    geometry(m.viewportAtMark)+'</p><table><thead><tr><th>'+esc(t.patterns)+
    '</th><th>'+esc(labels.status)+'</th></tr></thead><tbody>'+rows+'</tbody></table></section>';
  }).join('');
  const html='<!doctype html><html lang="'+(isBR?'pt-BR':'en')+
   '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
   '<title>'+esc(t.report)+'</title><style>'+
   'body{font:15px/1.55 system-ui,sans-serif;max-width:1050px;margin:30px auto;padding:0 18px;color:#17202c}'+
   'table{border-collapse:collapse;width:100%;margin:10px 0 24px}th,td{border:1px solid #cbd5e1;padding:9px;text-align:left;vertical-align:top;overflow-wrap:anywhere}'+
   'thead{background:#f1f5f9}.scroll{overflow-x:auto}.notice{padding:12px;background:#eef2f7;border-left:3px solid #475569}'+
   '.spot{break-inside:avoid;page-break-inside:avoid;border-top:1px solid #cbd5e1;padding-top:12px}'+
   'button{font:inherit;padding:10px 18px;cursor:pointer}'+
   '@media print{body{margin:0;max-width:none;font-size:11pt}.print-control{display:none}th,td{padding:5px}}'+
   '</style></head><body><h1>'+esc(t.report)+'</h1><p class="notice">'+esc(t.disclaimer)+'</p>'+
   '<p>'+esc(t.created)+': '+esc(report.createdAt)+'</p><p>'+esc(t.exported)+': '+esc(report.exportedAt)+'</p>'+
   '<p>'+esc(t.device)+': '+esc(device)+'</p><p>'+esc(labels.mode)+': '+esc(mode)+'</p>'+
   '<p>'+esc(t.screen)+': '+String(report.browserScreen.cssWidth)+' × '+String(report.browserScreen.cssHeight)+' CSS px</p>'+
   '<p>'+esc(labels.current)+': '+geometry(view())+'</p>'+
   '<p>'+esc(labels.visited)+': '+report.observedPatterns.map(name=>esc(patternLabel(name as Name))).join(', ')+' ('+
    String(report.observedCount)+'/'+String(report.totalPatterns)+')</p>'+
   '<h2>'+esc(labels.summary)+': '+String(report.marks.length)+'</h2>'+
   (summary?'<div class="scroll"><table><thead><tr><th>#</th><th>'+esc(t.position)+'</th><th>'+esc(labels.category)+
    '</th><th>'+esc(t.notes)+'</th><th>'+esc(t.colors)+'</th><th>'+esc(t.absentColors)+'</th><th>'+esc(labels.marked)+'</th></tr></thead><tbody>'+summary+'</tbody></table></div>'
    :'<p>'+esc(t.none)+'</p>')+
   (report.marks.length?'<h2>'+esc(labels.matrix)+'</h2>'+matrices:'')+
   '<p class="notice">'+esc(t.hint)+'</p>'+
   (report.viewportChangedSinceMark?'<p class="notice">'+esc(t.layoutWarning)+'</p>':'')+
   '<p class="print-control"><button type="button" onclick="window.print()">'+esc(t.printAction)+'</button></p>'+
   '<small>'+(isBR?'As coordenadas são proporções CSS, não pixels físicos.':'Coordinates use CSS viewport ratios, not physical pixels.')+'</small></body></html>';
  save(html,'text/html;charset=utf-8','screen-self-check-report.html');
 };
 return <div ref={root}>
 <div className={"signal-entry"+(mode!=="pixels"?" signal-specialist":"")} data-inspection-mode={mode}>
 <div className="signal-launch">
 <div className="signal-lead"><p className="signal-kicker">01 / {lang==="pt-BR"?"Preparar":"Prepare"}</p><h2>{lang==="pt-BR"?"Pronto para inspecionar?":"Ready to inspect?"}</h2><p>{lang==="pt-BR"?"Limpe a tela. Nunca pressione ou aqueça o painel.":"Clean your screen. Never press or heat the panel."}</p></div>
 <label className="signal-device">{t.device}<select disabled={!hydrated} value={device} onChange={e=>setDevice(e.target.value as Device)}><option value="monitor">{t.monitor}</option><option value="laptop">{t.laptop}</option><option value="phone">{t.phone}</option><option value="tablet">{t.tablet}</option><option value="other">{t.other}</option></select></label>
 <button ref={startButton} type="button" disabled={!hydrated} onClick={start} className="signal-start">{t.start}</button>
 <p className="signal-disclaimer">{t.disclaimer}</p></div>
 <div className="signal-visual"><div className="signal-visual-head"><p className="signal-kicker">{lang==="pt-BR"?"02 / Amostra de cor":"02 / Color preview"}</p><span className="signal-count" aria-live="polite">{patternLabel(patterns[previewIndex].name)} · {previewIndex+1}/{patterns.length}</span></div>
 {mode!=="pixels"&&(<div className="signal-pattern-controls"><label>{t.patterns}<select disabled={!hydrated} value={previewIndex} onChange={e=>setPreviewIndex(Number(e.target.value))}>{patterns.map((p,i)=><option key={p.name} value={i}>{patternLabel(p.name)}</option>)}</select></label><button type="button" disabled={!hydrated} aria-label={lang==="pt-BR"?"Amostra anterior":"Previous preview pattern"} onClick={()=>setPreviewIndex(i=>(i+patterns.length-1)%patterns.length)}>←</button><button type="button" disabled={!hydrated} aria-label={lang==="pt-BR"?"Próxima amostra":"Next preview pattern"} onClick={()=>setPreviewIndex(i=>(i+1)%patterns.length)}>→</button></div>)}<div className="signal-preview" data-testid="signal-preview" aria-hidden="true" style={{backgroundColor:patterns[previewIndex].color||"#000",backgroundImage:patterns[previewIndex].background,backgroundSize:patterns[previewIndex].backgroundSize}}/>
 {mode==="pixels"?(<div role="group" aria-label={lang==="pt-BR"?"Amostras de cor":"Color previews"} className="signal-palette">{patterns.map((p,i)=><button key={p.name} type="button" disabled={!hydrated} className="signal-swatch" aria-pressed={i===previewIndex} onClick={()=>setPreviewIndex(i)}><i aria-hidden="true" style={{backgroundColor:p.color||"#000",backgroundImage:p.background,backgroundSize:p.backgroundSize}}/>{patternLabel(p.name)}</button>)}</div>): (<><p className="signal-preview-note">{modeHint}</p></>)}
 <p className="signal-preview-note">{lang==="pt-BR"?"Amostra apenas. Use a tela cheia para inspecionar.":"Preview only. Start full-screen inspection to check your display."}</p></div></div>
 <div className="signal-evidence"><h2>{t.report}</h2>{!marks.length&&<p className="text-sm text-neutral-400">{t.none}</p>}
 <p className="mt-3 text-xs text-neutral-400">{t.session}{ran?' · '+t.progress+': '+viewed.length+'/'+patterns.length:''}</p>
 <p className="mt-3 text-xs leading-5 text-neutral-300">{lang==='pt-BR'?'Limpe a tela; nunca pressione ou aqueça o painel.':'Clean the display; never press or heat the panel.'}</p>
 <details className="mt-4 rounded-xl border border-white/15 bg-neutral-900/60 p-3.5">
  <summary className="cursor-pointer text-sm font-semibold text-white">{t.preflight}</summary>
  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-neutral-300">{(lang==='pt-BR'?PRECHECK.pt:PRECHECK.en).map(item=><li key={item}>{item}</li>)}</ul>
  <p className="mt-3 text-xs text-neutral-400">{t.preflightNote}</p>
 </details>
 <details className="mt-3 rounded-lg border border-white/15 bg-neutral-900/40 p-3 text-sm">
   <summary className="cursor-pointer font-medium text-neutral-300 focus-visible:outline-offset-4">{t.importHeading}</summary>
   <label className="mt-3 block text-xs leading-6 text-neutral-300">{t.import}
     <input disabled={!hydrated} type="file" accept=".json,application/json" aria-label={t.import} onChange={importJson}
       className="mt-2 block max-w-full rounded-lg border border-white/25 bg-neutral-900 p-2 text-xs text-white file:mr-3 file:rounded file:border-0 file:bg-[#325541] file:px-3 file:py-2 file:text-white" />
   </label>
 </details>
 {ran && draftStatus !== 'idle' && <p className="mt-2 text-xs text-neutral-300">
    {draftStatus === 'saved'
      ? (lang === 'pt-BR' ? 'Rascunho salvo neste navegador.' : 'Draft saved in this browser.')
      : (lang === 'pt-BR' ? 'Não foi possível salvar o rascunho. Exporte o JSON para guardar o teste.' : 'The draft could not be saved. Export JSON to keep your inspection.')}
  </p>}
  {importStatus&&<p role="status" className="mt-2 text-xs text-neutral-200">{importStatus}</p>}
 {ran&&<div className="mt-3 flex flex-wrap gap-2">{lang==='en'&&linkedInspection&&(mode==='pixels'||mode==='retention')&&<button type="button" className="rounded border border-white/20 px-3 py-2 text-sm" onClick={()=>setImportStatus(attachEvidence(mode==='pixels'?'pixels':'burn',`${viewed.length}/${patterns.length} patterns viewed; ${marks.length} manually marked suspect spots. No automatic verdict.`)?'Observations attached to inspection.':'Could not attach observations.')}>Attach to inspection</button>}<button type="button" onClick={exportJson} className="rounded border border-white/20 px-3 py-2 text-sm">{t.export}</button><button type="button" onClick={printReport} className="rounded border border-white/20 px-3 py-2 text-sm">{t.print}</button>{marks.length>0&&<button type="button" onClick={()=>{setMarks([]);setSelected('');}} className="rounded border border-white/20 px-3 py-2 text-sm">{t.clear}</button>}
 <button type="button" onClick={beginNewSession} className="rounded border border-white/20 px-3 py-2 text-sm">{t.newSession}</button></div>}
 {layoutChanged && <p role="status" className="mt-3 rounded-lg border border-amber-500/50 bg-amber-900/30 p-3 text-sm text-amber-100">{t.layoutWarning}</p>}
 {marks.length>0&&<section className="mt-4 rounded-xl border border-white/10 bg-neutral-950 p-4"><h3 className="mb-3 font-semibold">{t.marks}: {marks.length}</h3>{marks.map((m,i)=><article key={m.id} className="mb-3 rounded-lg border border-white/10 p-3"><div className="flex justify-between gap-2"><strong>{t.selected} {i+1}</strong><button type="button" onClick={()=>{const remaining=marks.filter(x=>x.id!==m.id);setMarks(remaining);if(selected===m.id)setSelected(remaining[0]?.id??'');}} className="text-sm text-red-300 underline">{t.remove}</button></div><p className="mt-1 text-xs text-neutral-400">{t.position}: {(m.x*100).toFixed(1)}%, {(m.y*100).toFixed(1)}% · {t.colors}: {m.colors.join(', ')||'—'} · {t.absentColors}: {m.notVisibleOn.join(', ')||'—'}</p>
 <details className="mt-3 rounded-lg border border-white/15 p-3 text-sm">
   <summary className="cursor-pointer font-medium text-white">{t.reviewMatrix}</summary>
   <p className="my-2 text-xs text-neutral-300">{t.reviewGuide}</p>
   <div className="overflow-x-auto">
     <table className="w-full border-collapse text-left text-xs">
       <thead><tr><th scope="col" className="border-b border-white/20 p-2">{t.patterns}</th><th scope="col" className="border-b border-white/20 p-2">{t.category}</th></tr></thead>
       <tbody>{patterns.map(p=><tr key={p.name}>
         <th scope="row" className="border-b border-white/10 p-2 font-medium">{patternLabel(p.name)}</th>
         <td className="border-b border-white/10 p-2">{m.colors.includes(p.name)?t.recordedVisible:m.notVisibleOn.includes(p.name)?t.recordedAbsent:t.recordedUnknown}</td>
       </tr>)}</tbody>
     </table>
   </div>
 </details><label className="mt-3 block text-sm">{t.category}<select value={m.category} onChange={e=>update(m.id,{category:e.target.value as Category})} className="mt-1 block w-full rounded border border-white/20 bg-neutral-900 p-2">{Object.entries({unclassified:t.uncategorized,dark:t.dark,bright:t.bright,'stuck-color':t.stuck,'dust-or-surface':t.dust,'line-or-other':t.line,uncertain:t.unknown}).map(([v,l])=><option value={v}>{l}</option>)}</select></label><label className="mt-3 block text-sm">{t.notes}<textarea value={m.notes} maxLength={500} rows={2} onChange={e=>update(m.id,{notes:e.target.value})} className="mt-1 block w-full rounded border border-white/20 bg-neutral-900 p-2"/></label></article>)}</section>}
 </div>
 {active&&<div ref={dialog} role="dialog" aria-modal="true" aria-label={lang==='pt-BR'?'Inspeção de tela':'Screen inspection'} tabIndex={-1} className="fixed inset-0 z-[110] bg-black text-white">
 <div role="presentation" onClick={mark} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className="absolute inset-0 select-none" style={{backgroundColor:current.color||'#000',backgroundImage:current.background,backgroundSize:current.backgroundSize,cursor:markMode||isFixer?'crosshair':'default',touchAction:markMode||isFixer?'none':'pan-y'}}>
 {isFixer&&<div aria-hidden="true" className="pointer-events-none absolute border-2 border-white" style={{left:patchPos.x+'%',top:patchPos.y+'%',width:patchSize,height:patchSize,transform:'translate(-50%,-50%)',background:patchColor}}/>}
 {showMarks&&marks.map((m,i)=><div aria-hidden="true" key={m.id} className="pointer-events-none absolute h-6 w-6 rounded-full border-[3px] border-orange-500" style={{left:m.x*100+'%',top:m.y*100+'%',transform:'translate(-50%,-50%)'}}><span className="absolute bottom-full bg-black px-1 text-xs">{i+1}</span></div>)}</div>
 <span aria-live="polite" className="sr-only">{hideControls?`${patternLabel(current.name)} (${index+1}/${patterns.length})`:""}</span>
 {hideControls ? (
  <div data-compact-controls="true" data-corner={compactCorner} style={CORNER_STYLES[compactCorner]} className="absolute z-[112] flex items-center gap-1 rounded-lg border border-white/30 bg-neutral-950/90 p-1 text-xs shadow-lg">
   <button type="button" onClick={()=>setHideControls(false)} aria-expanded={false} className="min-h-[44px] rounded-md border border-white/30 bg-neutral-800 px-2 py-2">{t.controls}</button>
   <button type="button" onClick={()=>setCompactCorner(c=>(c+1)%4)} aria-label={t.move} title={t.move} className="min-h-[44px] min-w-[44px] rounded-md border border-white/30 bg-neutral-800 px-2 py-2">↗</button>
   <button type="button" onClick={exit} className="min-h-[44px] rounded-md bg-red-700 px-3 py-2 text-white">{t.exit} ×</button>
  </div>
 ) : (
  <div className="absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/20 bg-neutral-950/95 p-2 text-sm">
   <span className="px-2 font-semibold">{patternLabel(current.name)} ({index+1}/{patterns.length})</span>
   <div className="flex items-center gap-2">
    <button type="button" onClick={()=>setHideControls(true)} aria-expanded={true} className="min-h-[44px] rounded-md border border-white/40 bg-neutral-800 px-3 py-2">{t.minimal}</button>
    <button type="button" onClick={exit} className="min-h-[44px] rounded-md bg-red-700 px-4 py-2">{t.exit} ×</button>
   </div>
  </div>
 )}
 {!hideControls&&<div className="absolute bottom-3 left-3 right-3 max-h-[45vh] overflow-y-auto rounded-xl border border-white/20 bg-neutral-950/95 p-3"><p className="pb-2 text-xs text-neutral-300">{warning&&t.fullscreen} {modeHint}</p><div className="flex flex-wrap items-center justify-center gap-2"><button type="button" onClick={prev} className="min-h-[44px] rounded bg-white/15 px-3 py-2">{t.prev}</button><button type="button" onClick={next} className="min-h-[44px] rounded bg-white/15 px-3 py-2">{t.next}</button><button type="button" onClick={()=>setMarkMode(v=>!v)} className="min-h-[44px] rounded bg-orange-700 px-3 py-2" aria-pressed={markMode}>{markMode?t.stop:t.mark}</button><button type="button" onClick={()=>setShowMarks(v=>!v)} aria-pressed={showMarks} className="min-h-[44px] rounded bg-white/15 px-3 py-2">{showMarks?t.hide:t.show} ({marks.length})</button>{marks.length>0&&<button type="button" onClick={()=>{setMarks(v=>v.slice(0,-1));setSelected(marks.length>1?marks[marks.length-2].id:'');}} className="min-h-[44px] rounded bg-white/15 px-3 py-2">{t.undo}</button>}{marks.length>0&&<label className="text-xs">{t.selected}<select aria-label={t.selected} value={selected} onChange={e=>setSelected(e.target.value)} className="ml-2 rounded bg-neutral-900 p-2">{marks.map((m,i)=><option value={m.id}>{t.selected} {i+1}</option>)}</select></label>}{currentMark && <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/20 bg-neutral-900/75 p-2" role="group" aria-label={t.recheckState+': '+patternLabel(current.name)}>
 <span role="status" aria-live="polite" className="text-xs text-neutral-300">{t.recheckState}: <strong>{currentObservation==='visible'?t.recordedVisible:currentObservation==='absent'?t.recordedAbsent:t.recordedUnknown}</strong></span>
 <button type="button" aria-pressed={currentObservation==='visible'} onClick={()=>setColorObservation(selected,current.name,'visible')} className="min-h-[44px] rounded bg-[#325541] px-3 py-2 text-xs">{t.recheck}</button>
 <button type="button" aria-pressed={currentObservation==='absent'} onClick={()=>setColorObservation(selected,current.name,'absent')} className="min-h-[44px] rounded bg-neutral-700 px-3 py-2 text-xs">{t.notSeen}</button>
 <button type="button" onClick={()=>setColorObservation(selected,current.name,'unknown')} className="min-h-[44px] rounded border border-white/30 px-3 py-2 text-xs">{t.clearCheck}</button>
 </div>}{isFixer&&<><label className="text-xs">{t.patch} <input aria-label="Static patch color" type="color" value={patchColor} onChange={e=>setPatchColor(e.target.value)} className="h-8 w-10 align-middle"/></label><label className="text-xs">{t.patchSize} <input aria-label="Patch size" type="range" min={40} max={320} value={patchSize} onChange={e=>setPatchSize(Number(e.target.value))}/></label></>}</div><div className="mt-3 border-t border-white/15 pt-3">
  <p className="mb-2 text-xs text-neutral-300">{t.patterns} · {t.swipe}</p>
  <div role="group" aria-label={t.patterns} className="flex gap-2 overflow-x-auto pb-2">
    {patterns.map((pattern,i)=><button key={pattern.name} type="button" onClick={()=>setIndex(i)}
      aria-label={t.jump+' '+patternLabel(pattern.name)}
      aria-current={i===index?'step':undefined}
      className={'shrink-0 min-h-[44px] rounded-md border px-3 text-xs font-semibold '+(i===index?'border-[#C5F277] bg-[#325541] text-white':'border-white/25 bg-white/10 text-white')}
    >{i+1}. {patternLabel(pattern.name)}</button>)}
  </div>
</div>
{marks.length>=50&&<p role="status" className="pt-2 text-center text-xs text-amber-200">{t.maximum}</p>}
<p className="pt-2 text-center text-xs text-neutral-400">{t.disclaimer}</p></div>}
 </div>}
 </div>;
};
export default ScreenInspection;
