import React, { useRef, useEffect, useState } from 'react';
import { useFullscreen } from '../../hooks/useFullscreen';
import { ChevronLeft } from 'lucide-react';
import { attachEvidence, inspectionId } from '../../data/inspectionEvidence';
import {summarizeFrames,timingEnvelope,frameCsv,frameHistogram,type FrameStats} from '../../data/frameTiming';

const GRID_COLUMNS = 12;
const GRID_ROWS = 10;
const GRID_SLOTS = GRID_COLUMNS * GRID_ROWS;
const SHUTTER_DENOMINATORS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 160, 200, 250];

type Cadence = {stats:FrameStats;intervals:number[];seconds:number;target:number|null};
const CadenceCheck: React.FC = () => {
  const [running,setRunning] = useState(false);
  const [duration,setDuration] = useState(5);
  const [target,setTarget]=useState('');
  const [result,setResult] = useState<Cadence|null>(null);
  const [previousResult,setPreviousResult]=useState<Cadence|null>(null);
  const [message,setMessage] = useState('Ready for a 5-second sample after a 1-second warm-up.');
  useEffect(() => {
    if (!running) return;
    let id = 0, timer = 0, start = -1, previous = -1, finished = false, lastNotice=-1;
    const samples: number[] = [];
    const signature = () => [window.innerWidth,window.innerHeight,window.screen.width,window.screen.height,window.screenX,window.screenY,window.devicePixelRatio].join(':');
    const initial = signature();
    const root=document.documentElement;
    root.classList.add('cadence-sampling');
    const stop = (reason: string) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(id);
      window.clearTimeout(timer);
      setMessage(reason);
      setRunning(false);
    };
    const visibility = () => { if (document.hidden) stop('Sample cancelled: tab hidden. Start again with this tab visible.'); };
    const resize = () => stop('Display or window changed. Start a new sample.');
    const tick = (t: number) => {
      if (document.hidden || signature() !== initial) { resize(); return; }
      if (start < 0) start = t;
      if (previous >= start + 1000 && t > previous) samples.push(t-previous);
      previous = t;
      if (samples.length>30000){stop('Sample limit reached. Use a shorter duration.');return;}
      const elapsed=Math.max(0,Math.floor((t-start-1000)/1000));
      if(elapsed!==lastNotice){lastNotice=elapsed;setMessage('Sampling: '+Math.min(duration,elapsed)+' / '+duration+' seconds. Keep this tab visible.');}
      if (t-start >= 1000+duration*1000) {
        const stats=summarizeFrames(samples);
        if (samples.length < 20||!stats) { stop('Too few valid callbacks for a useful sample. Try again.'); return; }
        const hz=Number(target);
        setResult({stats,intervals:[...samples],seconds:duration,target:target.trim()&&Number.isFinite(hz)&&hz>=1&&hz<=1000?hz:null});
        stop('Sample complete. Long intervals may reflect browser or system scheduling.');
        return;
      }
      id=requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('resize',resize);
    timer=window.setTimeout(()=>stop('Sample timed out. Keep this tab visible and try again.'),duration*1000+12000);
    id=requestAnimationFrame(tick);
    return () => { finished=true; cancelAnimationFrame(id); window.clearTimeout(timer); root.classList.remove('cadence-sampling'); document.removeEventListener('visibilitychange',visibility); window.removeEventListener('resize',resize); };
  },[running,duration,target]);
  const stats=result?.stats;
  const buckets=result?timingEnvelope(result.intervals):[];
  const distribution=result?frameHistogram(result.intervals):[];
  const scaleMax=result?Math.max(result.stats.max,result.target?1000/result.target:0,1):1;
  const x=(i:number)=>45+i/Math.max(1,(result?.intervals.length||1)-1)*535;
  const y=(v:number)=>148-v/scaleMax*120;
  const download=()=>{if(!result)return;const url=URL.createObjectURL(new Blob([frameCsv(result.intervals)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='browser-frame-intervals.csv';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);};
  return <section className="mb-6 rounded-xl border border-white/15 p-4 sm:p-6" aria-label="Browser refresh rate sample">
    <h2 className="text-lg font-semibold">Refresh rate quick check</h2>
    <p className="mt-2 text-sm text-neutral-300">Measure browser animation callback cadence. Keep the window on one display. This is not a physical panel Hz measurement.</p>
    <div className="mt-4 flex flex-wrap gap-3 items-end">
      <label className="text-sm text-neutral-300">Sample duration<select aria-label="Sample duration" className="mt-1 block min-h-[44px] rounded-lg border border-white/20 bg-neutral-900 px-3 text-white" disabled={running} value={duration} onChange={e=>setDuration(Number(e.target.value))}><option value={5}>5 seconds</option><option value={30}>30 seconds</option></select></label>
      <label className="text-sm text-neutral-300">Expected Hz (optional)<input aria-label="Expected Hz" type="number" min="1" max="1000" className="mt-1 block min-h-[44px] w-32 rounded-lg border border-white/20 bg-neutral-900 px-3 text-white" disabled={running} value={target} onChange={e=>setTarget(e.target.value)} placeholder="144"/></label>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button type="button" className="ui-primary-button min-h-[44px] rounded-lg bg-[#DDF58A] px-4 py-3 font-bold text-[#172419]" onClick={()=>{if(running){setRunning(false);setMessage('Sample cancelled.');}else{if(result)setPreviousResult(result);setResult(null);setMessage('Sampling… keep this tab visible and still.');setRunning(true);}}}>{running?'Cancel sample':'Measure browser refresh rate'}</button>
      <p role="status" className="text-sm text-neutral-300">{message}</p>
    </div>
    {stats && result && <><dl data-testid="cadence-results" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {([['Browser FPS',stats.fps.toFixed(1)],['Mean interval',stats.mean.toFixed(2)+' ms'],['Median interval',stats.median.toFixed(2)+' ms'],['95th percentile',stats.p95.toFixed(2)+' ms'],['Std. deviation',stats.stddev.toFixed(2)+' ms'],['Long intervals',String(stats.long)],['Sample intervals',String(stats.count)],['Shortest interval',stats.min.toFixed(2)+' ms'],['Longest interval',stats.max.toFixed(2)+' ms']]).map(([label,value])=><div key={label} className="rounded-lg bg-white/5 p-3"><dt className="text-xs text-neutral-300">{label}</dt><dd className="mt-1 text-xl font-mono">{value}</dd></div>)}
    </dl>
    <figure className="mt-4 rounded-xl bg-neutral-950 border border-white/10 p-3">
      <figcaption className="text-sm font-semibold">Frame interval history (ms)</figcaption>
      <svg data-testid="cadence-chart" role="img" aria-label="Frame interval history, peak-preserving buckets" viewBox="0 0 600 180" className="w-full h-auto mt-2">
       {[0,.5,1].map(f=><g key={f}><line x1="45" y1={y(scaleMax*f)} x2="580" y2={y(scaleMax*f)} stroke="#36433E"/><text x="2" y={y(scaleMax*f)+4} fontSize="10" fill="#C0CDC3">{(scaleMax*f).toFixed(1)}</text></g>)}
       {result.target&&<line x1="45" x2="580" y1={y(1000/result.target)} y2={y(1000/result.target)} stroke="#F5C46B" strokeDasharray="5 4"/>}
       <polyline fill="none" stroke="#C5F277" strokeWidth="1.2" points={buckets.map(b=>x(b.index)+','+y((b.min+b.max)/2)).join(' ')}/>
       {buckets.map(b=><line key={b.index} x1={x(b.index)} x2={x(b.index)} y1={y(b.min)} y2={y(b.max)} stroke="#C5F277" strokeWidth="1.2"/>)}
       <text x="45" y="168" fill="#C0CDC3" fontSize="11">Start</text><text x="580" y="168" fill="#C0CDC3" textAnchor="end" fontSize="11">End</text>
      </svg>
      <p className="text-xs text-neutral-400">Each bucket preserves its shortest and longest intervals. {result.target?'Dashed line: '+result.target+' Hz reference ('+(1000/result.target).toFixed(2)+' ms).':'No target Hz selected.'}</p>
    </figure>
    <figure data-testid="cadence-distribution" className="mt-4 rounded-xl border border-white/10 bg-neutral-950 p-3"><figcaption className="text-sm font-semibold">Frame interval distribution</figcaption><div className="mt-3 space-y-2">{distribution.map(b=><div className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2 text-xs" key={b.label}><span>{b.label}</span><div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-[#C5F277]" style={{width:(100*b.count/stats.count)+'%'}}/></div><span className="text-right font-mono">{b.count}</span></div>)}</div><p className="mt-3 text-xs text-neutral-400">Counts of observed browser callback intervals; bins include their lower edge and exclude the upper edge.</p></figure>
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="min-h-[44px] rounded-lg border border-white/20 px-4 py-2" onClick={download}>Download interval CSV</button>
    {inspectionId()&&<button type="button" className="min-h-[44px] rounded-lg border border-white/20 px-4 py-2" onClick={()=>setMessage(attachEvidence('refresh',`Browser FPS ${stats.fps.toFixed(1)}; mean ${stats.mean.toFixed(2)} ms; median ${stats.median.toFixed(2)} ms; P95 ${stats.p95.toFixed(2)} ms; SD ${stats.stddev.toFixed(2)} ms; ${stats.long} long intervals / ${stats.count} samples`)?'Measurement attached to inspection.':'Could not attach measurement.')}>Attach to inspection</button>}</div>
    {previousResult&&<p className="mt-3 text-sm text-neutral-300">Previous sample: {previousResult.stats.fps.toFixed(1)} FPS, P95 {previousResult.stats.p95.toFixed(2)} ms ({previousResult.seconds} s). Compare only under equivalent display and browser conditions.</p>}</>}
    <p className="mt-3 text-xs text-neutral-400">Long intervals exceed 1.5 times the sample median; they are not proof of skipped physical frames. Variable refresh, battery saving, ads and other apps can change results. Chart rendering begins only after sampling ends.</p>
  </section>;
};

const RefreshRateTest: React.FC<{embedded?: boolean}> = ({embedded = false}) => {
  const { enterFullscreen, exitFullscreen } = useFullscreen();
  const [isActive, setIsActive] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const exitButtonRef = useRef<HTMLButtonElement>(null);
  const [fps, setFps] = useState(0);
  
  const requestRef = useRef<number | null>(null);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(0);

  const startTest = () => {
    setFps(0);
    frameCountRef.current = 0;
    lastTimeRef.current = 0;
    setIsActive(true);
    enterFullscreen();
  };

  const stopTest = () => {
    setIsActive(false);
    exitFullscreen();
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
  };

  // A timing test must not keep drawing after its tab is hidden or the
  // browser leaves native fullscreen. Escape also exits the in-page fallback.
  useEffect(() => {
    if (!isActive) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    exitButtonRef.current?.focus();

    const stopWhenHidden = () => {
      if (document.visibilityState === 'hidden') {
        setIsActive(false);
        void exitFullscreen();
      }
    };
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsActive(false);
        void exitFullscreen();
      }
    };
    const stopAfterFullscreenExit = () => {
      if (!document.fullscreenElement) setIsActive(false);
    };

    document.addEventListener('visibilitychange', stopWhenHidden);
    document.addEventListener('fullscreenchange', stopAfterFullscreenExit);
    window.addEventListener('keydown', stopOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      requestAnimationFrame(() => startButtonRef.current?.focus({preventScroll:true}));
      document.removeEventListener('visibilitychange', stopWhenHidden);
      document.removeEventListener('fullscreenchange', stopAfterFullscreenExit);
      window.removeEventListener('keydown', stopOnEscape);
    };
  }, [isActive, exitFullscreen]);

  useEffect(() => {
    if (!isActive || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let currentSlot = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    const render = (time: number) => {
        // Browser animation cadence: wait for a full measurement window.
        if (lastTimeRef.current === 0) lastTimeRef.current = time;
        if (time - lastTimeRef.current >= 1000) {
            setFps(Math.round((frameCountRef.current * 1000) / (time - lastTimeRef.current)));
            frameCountRef.current = 0;
            lastTimeRef.current = time;
        }
        frameCountRef.current++;

        // Draw Logic
        // Background
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const gridWidth = Math.min(canvas.width * 0.9, 840);
        const gridHeight = Math.min(canvas.height * 0.48, 420);
        const cellWidth = gridWidth / GRID_COLUMNS;
        const cellHeight = gridHeight / GRID_ROWS;
        const left = (canvas.width - gridWidth) / 2;
        const top = (canvas.height - gridHeight) / 2;
        const x = left + (currentSlot % GRID_COLUMNS) * cellWidth;
        const y = top + Math.floor(currentSlot / GRID_COLUMNS) * cellHeight;

        ctx.strokeStyle = '#333';
        ctx.beginPath();
        for (let column = 0; column <= GRID_COLUMNS; column++) {
          const lineX = left + column * cellWidth;
          ctx.moveTo(lineX, top);
          ctx.lineTo(lineX, top + gridHeight);
        }
        for (let row = 0; row <= GRID_ROWS; row++) {
          const lineY = top + row * cellHeight;
          ctx.moveTo(left, lineY);
          ctx.lineTo(left + gridWidth, lineY);
        }
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 1, y + 1, cellWidth - 2, cellHeight - 2);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(currentSlot + 1), x + cellWidth / 2, y + cellHeight / 2);

        currentSlot = (currentSlot + 1) % GRID_SLOTS;

        requestRef.current = requestAnimationFrame(render);
    };

    requestRef.current = requestAnimationFrame(render);

    return () => {
        window.removeEventListener('resize', resize);
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isActive]);

  if (isActive) {
    // Keep the exposure within half a sequence, leaving room for cadence changes.
    const shutter = SHUTTER_DENOMINATORS.find(value => fps / value <= GRID_SLOTS / 2);
    return (
      <div role="dialog" aria-modal="true" aria-label="Frame skipping test" className="fixed inset-0 z-[100] bg-black cursor-none select-none">
        <canvas ref={canvasRef} aria-hidden="true" className="block w-full h-full" />
        
        <div className="absolute top-[env(safe-area-inset-top)] left-0 w-full p-3 sm:p-6 flex justify-between items-start gap-4">
            <button 
                ref={exitButtonRef}
                onClick={stopTest}
                className="flex items-center gap-2 bg-neutral-900/80 backdrop-blur text-white min-h-[44px] px-4 py-2 rounded-lg shadow-lg border border-neutral-700 font-medium text-sm group cursor-pointer pointer-events-auto"
            >
                <ChevronLeft size={16} /> Exit
            </button>

            <div className="flex flex-col items-end">
                <div className="bg-black/60 backdrop-blur border border-white/20 px-3 py-2 sm:px-6 sm:py-4 rounded-xl text-center">
                    <div className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-1">Browser FPS</div>
                    <div className="text-4xl sm:text-6xl font-mono font-bold text-green-400">{fps}</div>
                    <div className="text-xs text-neutral-300 mt-2">Browser FPS estimate</div>
                </div>
            </div>
        </div>

        <div className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-0 w-full px-4 text-center pointer-events-none">
            <p className="text-neutral-200 font-mono text-sm bg-black/50 inline-block px-4 py-2 rounded">
                {fps === 0 ? 'Wait for the browser FPS reading before taking a photo.'
                  : shutter ? `Use 1/${shutter} s or faster. Compare repeated photos of the numbered grid.`
                  : 'Use an exposure shorter than half a grid cycle.'}
            </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {!embedded && <h1 className="mb-5 text-3xl font-bold">Refresh Rate &amp; Frame Skipping Test</h1>}
      <CadenceCheck />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button ref={startButtonRef} type="button" onClick={startTest} className="ui-primary-button min-h-[44px] rounded-lg bg-[#DDF58A] px-5 py-3 font-bold text-[#172419] hover:bg-[#E9FAB1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          Start frame skipping test
        </button>
        <p className="text-sm leading-6 text-neutral-300">Live browser FPS and a 120-cell grid.</p>
      </div>
    </div>
  );
};

export default RefreshRateTest;
