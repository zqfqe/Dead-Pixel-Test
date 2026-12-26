import React, { useEffect, useRef, useState } from 'react';
import { useFullscreenTest } from '../../hooks/useFullscreenTest';
import { ChevronLeft, RotateCcw, Hand, Fingerprint, Maximize2, Smartphone, Tablet, Zap, Layers, HelpCircle } from 'lucide-react';
import { TestIntro, InfoCard } from '../common/TestIntro';
import { SEO } from '../common/SEO';
import { attachEvidence, inspectionId } from '../../data/inspectionEvidence';

interface TouchPoint {
  id: number;
  x: number;
  y: number;
  radius: number;
  force: number | null;
  color: string;
}

const COLORS = [
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#22c55e', // Green
  '#eab308', // Yellow
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#6366f1', // Indigo
  '#14b8a6', // Teal
];

const TouchTest: React.FC = () => {
  const [touches, setTouches] = useState<TouchPoint[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const visited = useRef(new Set<number>());
  const [coverage,setCoverage] = useState(0);
  const [peak,setPeak] = useState(0);
  const [mode,setMode]=useState<'coverage'|'multi'|'trace'|'events'>('coverage');
  const eventStats=useRef({count:0,starts:0,cancels:0,lastMove:0,intervalCount:0,intervalSum:0});
  const [eventView,setEventView]=useState({...eventStats.current});
  const [notice,setNotice] = useState('Trace each cell to check observed touch coverage.');
  const [copyStatus, setCopyStatus] = useState('');
  
  // Persistent tracking for drawing paths
  // Map<TouchIdentifier, {x,y}[]>
  const pathsRef = useRef<Map<number, {x:number, y:number}[]>>(new Map());
  const MAX_POINTS_PER_PATH = 400;
  const MAX_SAVED_PATHS = 30;

  const clearTouches = React.useCallback(() => {
    pathsRef.current.clear();
    visited.current.clear();
    setCoverage(0);
    setPeak(0);
    eventStats.current={count:0,starts:0,cancels:0,lastMove:0,intervalCount:0,intervalSum:0};setEventView({...eventStats.current});
    setTouches([]);
    setCopyStatus('');
    setNotice('Trace each cell to check observed touch coverage.');
  }, []);
  const { isActive, startTest, stopTest } = useFullscreenTest(clearTouches);

  const drawTrails = (canvas: HTMLCanvasElement,ctx:CanvasRenderingContext2D) => {
    const width=canvas.clientWidth,height=canvas.clientHeight;
    ctx.clearRect(0,0,width,height);
    ctx.strokeStyle='#333';ctx.lineWidth=1;ctx.beginPath();
    const cellWidth=width/10,cellHeight=height/10;
    ctx.fillStyle='rgba(94,224,176,0.18)';
    if(mode==='coverage'){visited.current.forEach(i=>ctx.fillRect((i%10)*cellWidth,Math.floor(i/10)*cellHeight,cellWidth,cellHeight));
    for(let i=0;i<=10;i++){ctx.moveTo(i*cellWidth,0);ctx.lineTo(i*cellWidth,height);ctx.moveTo(0,i*cellHeight);ctx.lineTo(width,i*cellHeight);}ctx.stroke();}
    if(mode!=='trace'&&mode!=='coverage')return;
    pathsRef.current.forEach((points,id)=>{
      if(points.length<2)return;
      ctx.beginPath();
      ctx.strokeStyle=COLORS[((id%COLORS.length)+COLORS.length)%COLORS.length];
      ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.moveTo(points[0].x,points[0].y);
      for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
      ctx.stroke();
    });
  };
  const clearCanvas = () => {
    clearTouches();
    const canvas=canvasRef.current;
    const ctx=canvas?.getContext('2d');
    if(canvas&&ctx)drawTrails(canvas,ctx);
  };

  useEffect(() => {
    if(!isActive)return;
    const canvas=canvasRef.current;
    if(!canvas)return;
    // Restrict touch-action:none to the test canvas; Exit/Clear remain interactive.
    let previousSize='';
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      const size=rect.width+':'+rect.height;
      if(previousSize && size!==previousSize){clearTouches();setNotice('Test area changed; coverage reset.');}
      previousSize=size;
      const dpr=Math.min(3,window.devicePixelRatio||1);
      canvas.width=Math.max(1,Math.round(rect.width*dpr));
      canvas.height=Math.max(1,Math.round(rect.height*dpr));
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      drawTrails(canvas,ctx);
    };
    window.addEventListener('resize',resize);
    resize();
    return ()=>window.removeEventListener('resize',resize);
  },[isActive,clearTouches,mode]);

  const handleTouch = (event:React.TouchEvent<HTMLCanvasElement>) => {
    if(!isActive)return;
    const canvas=canvasRef.current;
    const ctx=canvas?.getContext('2d');
    if(!canvas||!ctx)return;
    const rect=canvas.getBoundingClientRect();
    const active:TouchPoint[]=[];
    const stats=eventStats.current;stats.count++;
    if(event.type==='touchstart'){stats.starts+=event.changedTouches.length;stats.lastMove=0;}
    if(event.type==='touchcancel')stats.cancels+=event.changedTouches.length;
    if(event.type==='touchend'||event.type==='touchcancel')stats.lastMove=0;
    if(event.type==='touchmove'){const now=event.timeStamp;if(stats.lastMove>0&&now>stats.lastMove&&now-stats.lastMove<2000){stats.intervalCount++;stats.intervalSum+=now-stats.lastMove;}stats.lastMove=now;}
    setEventView({...stats});
    for(let i=0;i<event.targetTouches.length;i++){
      const touch=event.targetTouches[i],id=touch.identifier;
      const x=touch.clientX-rect.left,y=touch.clientY-rect.top;
      if(rect.width>0 && rect.height>0 && x>=0 && y>=0 && x<rect.width && y<rect.height){visited.current.add(Math.floor(y/rect.height*10)*10+Math.floor(x/rect.width*10));}
      const optionalTouch=touch as Touch & {radiusX?:number;force?:number};
      const force=typeof optionalTouch.force==='number'&&Number.isFinite(optionalTouch.force)?optionalTouch.force:null;
      active.push({id,x,y,radius:optionalTouch.radiusX||10,force,
        color:COLORS[((id%COLORS.length)+COLORS.length)%COLORS.length]});
      if(!pathsRef.current.has(id)){
        if(pathsRef.current.size>=MAX_SAVED_PATHS){
          const oldest=pathsRef.current.keys().next().value;
          if(oldest!==undefined)pathsRef.current.delete(oldest);
        }
        pathsRef.current.set(id,[]);
      }
      const path=pathsRef.current.get(id)!;
      path.push({x,y});
      if(path.length>MAX_POINTS_PER_PATH)path.splice(0,path.length-MAX_POINTS_PER_PATH);
    }
    setTouches(active);
    setPeak(old=>Math.max(old,active.length));
    setCoverage(visited.current.size);
    drawTrails(canvas,ctx);
  };

  if (isActive) {
    return (
      <div 
        className="fixed inset-0 z-[9999] h-[100dvh] w-screen bg-black select-none overflow-hidden"
      >
        <canvas ref={canvasRef} data-testid="touch-test-canvas" aria-label="Multi-touch tracing area" className="absolute inset-0 w-full h-full touch-none" onTouchStart={handleTouch} onTouchMove={handleTouch} onTouchEnd={handleTouch} onTouchCancel={handleTouch} />

        {/* HUD Info */}
        <div className="absolute top-[max(4.75rem,calc(env(safe-area-inset-top)+4.5rem))] sm:top-4 left-1/2 -translate-x-1/2 flex gap-4 pointer-events-none">
            <div className="bg-neutral-900/80 backdrop-blur border border-white/10 px-4 py-2 rounded-full text-white font-mono text-sm flex items-center gap-2">
                <Fingerprint size={16} className="text-blue-400" />
                <span data-testid="touch-active-count">Points: {touches.length}</span>
                <span data-testid="touch-peak">Peak: {peak}</span>
            </div>
        </div>

        <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 max-w-[90%] w-max rounded-lg bg-neutral-900/90 px-4 py-3 text-center text-white pointer-events-none">
          <p data-testid="touch-coverage" className="font-mono text-lg">Observed cells: {coverage}/100</p>
          {mode==='events'&&<p data-testid="touch-event-stats" className="text-xs font-mono">Events: {eventView.count} · starts: {eventView.starts} · cancels: {eventView.cancels} · mean move-event gap: {eventView.intervalCount?(eventView.intervalSum/eventView.intervalCount).toFixed(1)+' ms':'—'}</p>}
          {mode==='events'&&<p className="text-xs text-neutral-300">Observe unexpected events with hands off the test area. This is not automatic ghost-touch diagnosis or hardware polling rate.</p>}
          <p className="text-xs text-neutral-300">{notice} Controls and OS gestures may block some areas. Coverage is not a hardware pass score.</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
            {(coverage > 0 || eventView.count > 0) && (
              <button
                type="button"
                className="min-h-[36px] rounded border border-white/30 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                onClick={async () => {
                  const untouched = 100 - coverage;
                  const summary = `Touch screen check: ${coverage}/100 cells observed (${untouched} untouched), peak ${peak} simultaneous contacts, mode ${mode}, events ${eventView.count}, cancels ${eventView.cancels}. User-observed browser events only.`;
                  try {
                    await navigator.clipboard.writeText(summary);
                    setCopyStatus('Summary copied.');
                  } catch {
                    setCopyStatus('Clipboard unavailable.');
                  }
                }}
              >
                Copy coverage summary
              </button>
            )}
            {inspectionId()&&<button type="button" disabled={!eventView.count} className="min-h-[36px] rounded border border-white/30 px-3 py-1.5 text-xs font-semibold disabled:opacity-50" onClick={()=>setNotice(attachEvidence('touch',`Observed ${coverage}/100 cells; peak ${peak} simultaneous contacts; ${mode} mode; ${eventView.count} browser events; ${eventView.cancels} cancelled contacts; mean move-event gap ${eventView.intervalCount?(eventView.intervalSum/eventView.intervalCount).toFixed(1)+' ms':'not sampled'}`)?'Attached to inspection.':'Could not attach evidence.')}>Attach to inspection</button>}
          </div>
          {copyStatus && <p role="status" className="mt-1 text-xs text-emerald-300">{copyStatus}</p>}
        </div>
        {/* Active Touch Bubbles (React Overlay for crisp text) */}
        {touches.map(t => (
            <div 
                key={t.id}
                className="absolute w-24 h-24 pointer-events-none flex flex-col items-center justify-center -translate-x-1/2 -translate-y-1/2"
                style={{ left: t.x, top: t.y }}
            >
                {/* Visual Ring */}
                <div 
                    className="rounded-full border-2 opacity-50"
                    style={{ 
                        borderColor: t.color, 
                        width: Math.max(40, t.radius * 2), 
                        height: Math.max(40, t.radius * 2),
                        backgroundColor: `${t.color}20` 
                    }}
                ></div>
                
                {/* Coordinates Label */}
                <div className="mt-2 bg-black/70 text-white text-[10px] px-2 py-1 rounded font-mono whitespace-nowrap border border-white/10">
                    X:{Math.round(t.x)} Y:{Math.round(t.y)}
                    <br/>
                    F:{t.force===null?'N/A':t.force.toFixed(2)}
                </div>
            </div>
        ))}

        {/* Controls */}
        <div className="test-exit-position absolute z-[70]">
          <button 
            data-fullscreen-test-exit onClick={stopTest}
            className="flex min-h-[44px] items-center gap-2 bg-neutral-900/90 backdrop-blur text-white px-4 py-2 rounded-full shadow-lg border border-neutral-700 font-medium text-sm"
          >
            <ChevronLeft size={16} /> Exit
          </button>
        </div>

        <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-[60]">
          <button 
            onClick={clearCanvas}
            className="flex min-h-[44px] items-center gap-2 bg-neutral-900/90 backdrop-blur text-white px-4 py-2 rounded-full shadow-lg border border-neutral-700 font-medium text-sm"
          >
            <RotateCcw size={16} /> Clear
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEO 
        title="Touch Screen Test - Multi-Touch & Digitizer Check" 
        description="Check observed touch paths, possible dead zones and simultaneous contacts in your browser. Device and OS limits apply."
        canonical="/tools/touch"
        keywords={['touch screen test', 'multi touch test', 'digitizer test', 'android screen test', 'ipad screen test', 'dead zone test']}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Touch Test', path: '/tools/touch' }
        ]}
        jsonLd={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              "name": "Multi-Touch Screen Tester",
              "url": "https://deadpixeltest.cc/tools/touch",
              "description": "Visualize browser-received touch inputs and inspect observed grid coverage and simultaneous contacts.",
              "applicationCategory": "UtilitiesApplication",
              "operatingSystem": "Web Browser",
              "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
            },
            {
              "@type": "FAQPage",
              "mainEntity": [{
                "@type": "Question",
                "name": "How to check for Ghost Touches?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Open the test and leave your hands off the screen. Unexpected touch events may indicate a problem; repeat the test in another app before drawing a hardware conclusion."
                }
              }, {
                "@type": "Question",
                "name": "How to check for Dead Zones?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Drag your finger across the entire screen, painting a grid. If a path repeatedly breaks, retest that area in another application; browser or operating-system gestures may also interrupt input."
                }
              }]
            }
          ]
        }}
      />
      <div className="flex flex-col">
        <fieldset className="mb-4 rounded-xl border border-white/15 p-3"><legend className="px-2 text-sm font-semibold">Touch test mode</legend><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{(['coverage','multi','trace','events'] as const).map(m=><button key={m} type="button" aria-pressed={mode===m} onClick={()=>setMode(m)} className={'min-h-[44px] rounded-lg border px-2 text-sm font-semibold '+(mode===m?'bg-[#DDF58A] text-[#172419] border-[#DDF58A]':'border-white/20 text-white')}>{({coverage:'Grid coverage',multi:'Multi-touch',trace:'Trace paths',events:'Event observation'})[m]}</button>)}</div><p className="mt-2 text-xs text-neutral-300">{({coverage:'Trace the grid to check observed input coverage.',multi:'Compare simultaneous touches and peak contact count.',trace:'Follow straight and curved paths without the grid.',events:'Observe delivered touch events, cancellations and timing gaps.'})[mode]}</p></fieldset>
        <div role="note" className="mb-4 rounded-xl border border-white/15 bg-neutral-900/70 p-3.5 text-xs leading-5 text-neutral-200">
          <p className="font-semibold text-white mb-1">iPhone / iOS Safari tip</p>
          <p>iPhone Safari does not support the web Fullscreen API, so this test opens as a full-height <code>100dvh</code> overlay. Swipe slowly near the left and right edges to avoid triggering browser back/forward navigation. For a distraction-free check, use Safari <strong>Share → Add to Home Screen</strong>.</p>
        </div>
        <TestIntro
          title="Touch Screen Test"
          description="Inspect touch paths, possible blind spots and simultaneous contacts. A 100-cell grid records browser-received events, not hardware health."
          startButtonText="Start Touch Test"
          onStart={startTest}
        >
          <InfoCard title="Multi-Touch Check">
            <p>
              Try several simultaneous touches and compare the peak count with your device specifications. Browser and OS limits may affect the observed count.
            </p>
          </InfoCard>
          <InfoCard title="Linearity Test">
            <p>
              Draw slow horizontal and diagonal paths with your finger. Repeat apparent gaps or jitter in another app before attributing them to the screen.
            </p>
          </InfoCard>
        </TestIntro>

      </div>
    </>
  );
};

export default TouchTest;