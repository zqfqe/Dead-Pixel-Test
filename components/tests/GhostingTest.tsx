import React, { useRef, useEffect, useState } from 'react';
import { useFullscreenTest } from '../../hooks/useFullscreenTest';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { ChevronLeft, ChevronUp, RotateCcw, Activity, Layers, ArrowRight, ArrowDown, Type, Rocket, FastForward, Eye, Settings, Zap, Camera, HelpCircle, Monitor } from 'lucide-react';
import { TestIntro, InfoCard } from '../common/TestIntro';
import { SEO } from '../common/SEO';
import { RelatedArticles } from '../common/RelatedArticles';
import { TestResultControls } from '../common/TestResultControls';

type Direction = 'horizontal' | 'vertical';
type Pattern = 'ufo' | 'text' | 'blocks';
type Preset = 'default' | 'black-smear' | 'overshoot';

const GhostingTest: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { isActive, startTest, stopTest } = useFullscreenTest();
  
  // Persistent State
  const [speed, setSpeed] = useLocalStorage('ghosting-speed', 960);
  const [direction, setDirection] = useLocalStorage<Direction>('ghosting-direction', 'horizontal');
  const [pattern, setPattern] = useLocalStorage<Pattern>('ghosting-pattern', 'ufo');
  const [preset, setPreset] = useLocalStorage<Preset>('ghosting-preset', 'default');
  
  const [compareCadence,setCompareCadence]=useState(false);
  const [paused,setPaused]=useState(false);
  const pausedRef=useRef(false);
  useEffect(()=>{pausedRef.current=paused;},[paused]);
  const [fps, setFps] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const resetSettings = () => {
    setSpeed(960);
    setDirection('horizontal');
    setPattern('ufo');
    setPreset('default');
    setCompareCadence(false);setPaused(false);
  };

  // Preset Configurations
  const getTheme = () => {
    switch (preset) {
      case 'black-smear':
        return { bg: '#000000', lanes: ['#101010', '#1a1a1a', '#202020'], obj: '#404040' };
      case 'overshoot':
        return { bg: '#808080', lanes: ['#808080', '#808080', '#808080'], obj: '#404040' }; // Classic gray-to-gray
      case 'default':
      default:
        return { bg: '#202020', lanes: ['#00FFFF', '#FF00FF', '#101010'], obj: 'white' }; // Cyan/Magenta/Dark
    }
  };

  useEffect(() => {
    if (!isActive || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false }); // Optimize for speed
    if (!ctx) return;

    let animationFrameId: number;
    let lastTime = performance.now();
    let frameCount = 0;
    let lastFpsTime = lastTime;
    let pos = 0; // Generic position (x or y)
    let elapsed=0;
    const lanes=[{target:30,at:-Infinity,position:0},{target:60,at:-Infinity,position:0},{target:0,at:-Infinity,position:0}];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // Drawing Helpers
    const drawUFO = (x: number, y: number, color: string) => {
      // Body
      ctx.fillStyle = color === 'white' ? '#e0e0e0' : color;
      ctx.beginPath();
      ctx.ellipse(x, y, 40, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // Dome
      ctx.fillStyle = '#606060';
      ctx.beginPath();
      ctx.arc(x, y - 8, 14, Math.PI, 0);
      ctx.fill();
      
      // Lights
      ctx.fillStyle = '#ffff00';
      [ -20, 0, 20 ].forEach(offset => {
         ctx.beginPath();
         ctx.arc(x + offset, y + 4, 3, 0, Math.PI * 2);
         ctx.fill();
      });
    };

    const drawText = (x: number, y: number, color: string) => {
      ctx.fillStyle = color === 'white' ? '#ffffff' : color;
      ctx.font = 'bold 24px monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText("Response Time Test 123 Go!", x, y);
    };

    const drawBlock = (x: number, y: number, color: string) => {
      ctx.fillStyle = color === 'white' ? '#e0e0e0' : color;
      ctx.fillRect(x - 30, y - 30, 60, 60);
      // Sync lines for pursuit camera
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 1, y - 50, 2, 10); // Top tick
      ctx.fillRect(x - 1, y + 40, 2, 10); // Bottom tick
    };

    const render = (time: number) => {
      const deltaTime = Math.min(0.1,Math.max(0,(time - lastTime) / 1000));
      lastTime = time;

      // FPS Calculation
      frameCount++;
      if (time - lastFpsTime >= 1000) {
        setFps(Math.round((frameCount * 1000) / (time - lastFpsTime)));
        frameCount = 0;
        lastFpsTime = time;
      }

      const theme = getTheme();
      const w = canvas.width;
      const h = canvas.height;
      const isVert = direction === 'vertical';
      const limit = isVert ? h : w;

      // 1. Clear & Background
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Update Position
      if(!pausedRef.current){elapsed+=deltaTime;pos=(elapsed*speed)%(limit+300)-150;}
      const targets=[30,60,0];
      if(compareCadence){for(const lane of lanes){if(!pausedRef.current&&(lane.target===0||Math.floor(elapsed*lane.target+1e-6)>lane.at)){lane.position=pos;lane.at=lane.target?Math.floor(elapsed*lane.target+1e-6):elapsed;}}}

      // 3. Draw Lanes (3 Lanes)
      const laneCount = 3;
      
      for (let i = 0; i < laneCount; i++) {
         const laneColor = compareCadence?'#202020':theme.lanes[i];
         const objectColor = compareCadence?'white':(preset === 'default' && i === 0) ? 'red' : (preset === 'default' && i === 1) ? 'green' : theme.obj;
         const lanePos=compareCadence?lanes[i].position:pos;
         
         if (isVert) {
            // Vertical Columns
            const colW = w / laneCount;
            const cx = i * colW + colW / 2;
            
            // Draw background strip if default mode
            if (preset === 'default'||compareCadence) {
               ctx.fillStyle = laneColor;
               ctx.fillRect(i * colW, 0, colW, h);
            }

            // Draw Object
            if (pattern === 'ufo') drawUFO(cx, lanePos, objectColor);
            else if (pattern === 'text') drawText(cx, lanePos, objectColor);
            else drawBlock(cx, lanePos, objectColor);

         } else {
            // Horizontal Rows
            const rowH = h / laneCount;
            const cy = i * rowH + rowH / 2;

             // Draw background strip if default mode
            if (preset === 'default'||compareCadence) {
               ctx.fillStyle = laneColor;
               ctx.fillRect(0, i * rowH, w, rowH);
            }

            // Draw Object
            if (pattern === 'ufo') drawUFO(lanePos, cy, objectColor);
            else if (pattern === 'text') drawText(lanePos, cy, objectColor);
            else drawBlock(lanePos, cy, objectColor);
         }
      }

      if(compareCadence){ctx.fillStyle='#C5F277';ctx.font='14px monospace';ctx.textAlign='left';ctx.textBaseline='top';targets.forEach((t,i)=>ctx.fillText(t?t+' updates/s target':'Native callbacks',isVert?i*w/3+8:12,isVert?95:i*h/3+Math.min(90,h/10)));}
      // 4. Draw Static Grid Lines (for reference)
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1;
      const gridStep = 200;
      
      if (isVert) {
         for(let y = 0; y < h; y += gridStep) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
         }
      } else {
         for(let x = 0; x < w; x += gridStep) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
         }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isActive, speed, direction, pattern, preset, compareCadence]);

  // Render Fullscreen Tool
  if (isActive) {
    return (
      <div className="fixed inset-0 z-50 bg-neutral-900 overflow-hidden">
        <canvas ref={canvasRef} className="block w-full h-full" />
        
        {/* Top-Left Exit */}
        <button 
          data-fullscreen-test-exit onClick={stopTest}
          className="test-exit-position absolute z-[70] flex items-center gap-2 bg-neutral-900/80 backdrop-blur text-white min-h-[44px] px-4 py-2 rounded-lg shadow-lg hover:bg-neutral-800 transition-colors border border-neutral-700 font-medium text-sm group"
        >
          <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Exit
        </button>

        {/* FPS Counter */}
        <div className="absolute top-6 left-36 bg-black/50 backdrop-blur text-green-400 px-3 py-2 rounded border border-green-900 font-mono text-sm flex items-center gap-2 z-[60]">
           <Activity size={14} />
           {fps} FPS
        </div>

        {/* Right Sidebar */}
        <div 
          className={`test-settings-panel absolute z-[60] flex flex-col transition-all duration-300 ${isSidebarOpen ? 'w-80' : 'w-auto'}`}
        >
           {!isSidebarOpen && (
             <button 
               aria-label="Open test settings" onClick={() => setIsSidebarOpen(true)}
               className="bg-white text-black p-3 rounded-full shadow-xl hover:bg-neutral-100 transition-colors"
             >
               <ChevronLeft size={24} />
             </button>
           )}

           {isSidebarOpen && (
             <div className="flex-1 bg-white text-neutral-900 rounded-xl shadow-2xl overflow-y-auto flex flex-col animate-in slide-in-from-right-10 duration-200">
                <div className="p-5 border-b border-neutral-100 flex justify-between items-center sticky top-0 bg-white z-20">
                   <div className="font-bold text-sm tracking-wider text-neutral-800">MOTION TEST</div>
                   <button aria-label="Close test settings" onClick={() => setIsSidebarOpen(false)} className="text-neutral-400 hover:text-neutral-800">
                     <ChevronUp size={20} className="rotate-90" />
                   </button>
                </div>

                <div className="p-5 space-y-8 flex-1">
                   <div className="space-y-3"><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={compareCadence} onChange={e=>setCompareCadence(e.target.checked)}/> Compare update rates</label><p className="text-xs text-neutral-600">Identical colors and speed; 30 and 60 target updates/s versus native browser callbacks. Actual updates may be lower and uneven, especially on slower displays.</p><button type="button" aria-pressed={paused} onClick={()=>setPaused(v=>!v)} className="min-h-[44px] w-full rounded-lg border border-neutral-300 px-3 text-sm font-semibold">{paused?'Resume motion':'Pause motion'}</button></div>
                   {/* Speed Control */}
                   <div className="space-y-3">
                      <div className="flex justify-between items-end">
                        <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Scroll Speed</label>
                        <span className="text-xs font-mono font-bold">{speed} px/s</span>
                      </div>
                      <input 
                        type="range" 
                        min="240" 
                        max="2880" 
                        step="120"
                        value={speed}
                        onChange={(e) => setSpeed(parseInt(e.target.value))}
                        className="w-full accent-blue-600 h-1.5 bg-neutral-200 rounded-lg appearance-none cursor-pointer"
                      />
                      <div className="flex justify-between gap-2 mt-2">
                          {[480, 960, 1440, 1920].map(s => (
                             <button 
                                key={s} 
                                onClick={() => setSpeed(s)} 
                                className={`flex-1 text-[10px] py-1.5 border rounded transition-colors ${speed === s ? 'bg-blue-50 border-blue-400 text-blue-700 font-bold' : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-200'}`}
                             >
                               {s}
                             </button>
                          ))}
                      </div>
                   </div>

                   {/* Direction */}
                   <div className="space-y-3">
                      <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Direction</label>
                      <div className="flex rounded-md bg-neutral-100 p-1 border border-neutral-200">
                         <button onClick={() => setDirection('horizontal')} className={`flex-1 py-2 text-xs font-bold rounded flex items-center justify-center gap-2 ${direction === 'horizontal' ? 'bg-white shadow-sm text-black' : 'text-neutral-500'}`}>
                           <ArrowRight size={14} /> Horizontal
                         </button>
                         <button onClick={() => setDirection('vertical')} className={`flex-1 py-2 text-xs font-bold rounded flex items-center justify-center gap-2 ${direction === 'vertical' ? 'bg-white shadow-sm text-black' : 'text-neutral-500'}`}>
                           <ArrowDown size={14} /> Vertical
                         </button>
                      </div>
                      {direction === 'vertical' && (
                        <p className="text-[10px] text-orange-600 bg-orange-50 p-2 rounded border border-orange-100 leading-tight">
                          VA panels often show severe purple/black smearing in vertical scrolling.
                        </p>
                      )}
                   </div>

                   {/* Presets (The most important part) */}
                   <div className="space-y-3 pt-2 border-t border-neutral-100">
                      <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Test Scenario</label>
                      <div className="flex flex-col gap-2">
                         <button 
                           onClick={() => setPreset('default')}
                           className={`p-3 rounded-lg border flex flex-col items-start gap-1 transition-all ${preset === 'default' ? 'bg-blue-50 border-blue-300' : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100'}`}
                         >
                           <span className={`text-sm font-bold ${preset === 'default' ? 'text-blue-700' : 'text-neutral-700'}`}>Standard (UFO)</span>
                           <span className="text-[10px] text-neutral-500">Cyan/Magenta backgrounds. Best for general response time check.</span>
                         </button>
                         
                         <button 
                           onClick={() => setPreset('black-smear')}
                           className={`p-3 rounded-lg border flex flex-col items-start gap-1 transition-all ${preset === 'black-smear' ? 'bg-blue-50 border-blue-300' : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100'}`}
                         >
                           <span className={`text-sm font-bold ${preset === 'black-smear' ? 'text-blue-700' : 'text-neutral-700'}`}>Dark Mode (Black Smear)</span>
                           <span className="text-[10px] text-neutral-500">Dark grays on pure black. Reveals VA panel smearing and OLED true black handling.</span>
                         </button>

                         <button 
                           onClick={() => setPreset('overshoot')}
                           className={`p-3 rounded-lg border flex flex-col items-start gap-1 transition-all ${preset === 'overshoot' ? 'bg-blue-50 border-blue-300' : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100'}`}
                         >
                           <span className={`text-sm font-bold ${preset === 'overshoot' ? 'text-blue-700' : 'text-neutral-700'}`}>Light Mode (Overshoot)</span>
                           <span className="text-[10px] text-neutral-500">Medium gray transitions. Reveals inverse ghosting (bright coronas) from high overdrive.</span>
                         </button>
                      </div>
                   </div>

                   {/* Pattern Type */}
                   <div className="space-y-3 pt-2 border-t border-neutral-100">
                      <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Object Type</label>
                      <div className="flex rounded-md bg-neutral-100 p-1 border border-neutral-200">
                         <button onClick={() => setPattern('ufo')} className={`flex-1 py-1.5 text-[10px] font-bold rounded flex items-center justify-center gap-1 ${pattern === 'ufo' ? 'bg-white shadow-sm text-black' : 'text-neutral-500'}`}><Rocket size={12}/> UFO</button>
                         <button onClick={() => setPattern('text')} className={`flex-1 py-1.5 text-[10px] font-bold rounded flex items-center justify-center gap-1 ${pattern === 'text' ? 'bg-white shadow-sm text-black' : 'text-neutral-500'}`}><Type size={12}/> Text</button>
                         <button onClick={() => setPattern('blocks')} className={`flex-1 py-1.5 text-[10px] font-bold rounded flex items-center justify-center gap-1 ${pattern === 'blocks' ? 'bg-white shadow-sm text-black' : 'text-neutral-500'}`}><Layers size={12}/> Chart</button>
                      </div>
                   </div>

                </div>

                {/* Footer Report Actions */}
                <div className="p-5 border-t border-neutral-100 bg-neutral-50 space-y-4">
                  
                  <TestResultControls testId="ghosting" testName="Ghosting / Motion Blur" conditions={`${speed} CSS px/s; ${direction}; ${pattern}; ${preset}; ${compareCadence?'30/60/native comparison':'standard lanes'}; browser FPS estimate ${fps || "not sampled"}`} />

                  <button 
                    onClick={resetSettings}
                    className="w-full py-3 bg-neutral-900 hover:bg-black text-white rounded-lg font-bold shadow-lg shadow-neutral-900/10 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                  >
                    <RotateCcw size={16} />
                    Reset Defaults
                  </button>
                </div>
             </div>
           )}
        </div>
      </div>
    );
  }

  // Main Page View (Landing) - Unchanged
  return (
    <>
      <SEO 
        title="UFO Ghosting Test - Monitor Response Time"
        description="Check your monitor for motion blur, ghosting, black smearing, and inverse ghosting (overshoot). Essential for 144Hz, 240Hz, and competitive gaming."
        canonical="/tests/response-time"
        keywords={['ghosting test', 'ufo test', 'monitor response time', 'motion blur test', 'black smear test', '144hz test']}
        type="WebApplication"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Response Time', path: '/tests/response-time' }
        ]}
        jsonLd={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              "name": "Monitor Ghosting Test",
              "url": "https://deadpixeltest.cc/tests/response-time",
              "description": "Visualize pixel transitions and motion blur. Test for ghosting, black smearing, and inverse ghosting.",
              "applicationCategory": "UtilitiesApplication",
              "operatingSystem": "Web Browser",
              "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
            },
            {
              "@type": "FAQPage",
              "mainEntity": [{
                "@type": "Question",
                "name": "What is Ghosting vs Inverse Ghosting?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Ghosting is a trail behind moving objects caused by slow pixel transitions. Inverse Ghosting (Overshoot) is a bright 'halo' or 'corona' caused by the monitor's Overdrive setting being too high."
                }
              }, {
                "@type": "Question",
                "name": "How to fix Black Smearing?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Black smearing is common on VA panels. Try increasing the 'Black Stabilizer' or 'Dark Boost' setting in your monitor menu to lift dark shades, making them easier to transition."
                }
              }, {
                "@type": "Question",
                "name": "What does Response Time (GtG) mean?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "GtG (Gray-to-Gray) measures how long it takes a pixel to change from one shade of gray to another. Lower is better (e.g. 1ms). High response times (&gt;5ms) cause visible blur."
                }
              }]
            },
            {
              "@type": "HowTo",
              "name": "How to Check for Monitor Ghosting",
              "step": [
                { "@type": "HowToStep", "text": "Set your monitor to its maximum refresh rate (e.g., 144Hz)." },
                { "@type": "HowToStep", "text": "Start the UFO test and track the moving alien with your eyes." },
                { "@type": "HowToStep", "text": "Look for a trail. A faint blurred trail is normal ghosting. A bright white trail is inverse ghosting (overshoot)." },
                { "@type": "HowToStep", "text": "Adjust your monitor's 'Overdrive' or 'Response Time' setting until the trail is minimal without causing bright halos." }
              ]
            }
          ]
        }}
      />
      <div className="flex flex-col">
        <TestIntro
          title="Response Time (Ghosting)"
          description="Visualize pixel transitions and motion blur. Test for ghosting, black smearing (common on VA panels), and inverse ghosting (overshoot). Supports vertical scrolling for checking webpage clarity."
          onStart={startTest}
        >
          <InfoCard title="Black Smear">
            <p>
              Select the <strong>Dark Mode</strong> preset and <strong>Vertical</strong> direction. If you observe dark trails, compare the same pattern at another overdrive setting. Browser timing and panel behavior can both affect the appearance.
            </p>
          </InfoCard>
          <InfoCard title="Overshoot (Coronas)">
            <p>
              Select the <strong>Light Mode</strong>. If you see a bright white halo trailing behind the moving object, your monitor's Overdrive setting is too high. Lower it in your monitor's OSD menu.
            </p>
          </InfoCard>
        </TestIntro>


      </div>
    </>
  );
};

export default GhostingTest;