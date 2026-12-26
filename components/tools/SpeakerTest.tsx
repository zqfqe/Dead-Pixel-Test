import React, { useState, useRef, useEffect } from 'react';
import { Volume2, Play, Pause, Headphones, Radio, Mic2, AlertTriangle, Speaker, Waves, Info, Music, Activity, HelpCircle } from 'lucide-react';
import { SEO } from '../common/SEO';
import { attachEvidence, inspectionId } from '../../data/inspectionEvidence';

type TestMode = 'stereo' | 'phase' | 'sweep';

const SpeakerTest: React.FC = () => {
  const [activeTest, setActiveTest] = useState<TestMode>('stereo');
  const [isPlaying, setIsPlaying] = useState(false);
  const [frequency, setFrequency] = useState(0); // For sweep visualization
  
  // Audio Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const pannerRef = useRef<StereoPannerNode | null>(null);
  const sweepIntervalRef = useRef<number | undefined>(undefined);
  const [audioError,setAudioError] = useState<string | null>(null);
  const [phaseDirection,setPhaseDirection] = useState<'in'|'out'|null>(null);
  const [balance, setBalance] = useState(0);
  const [isBalancePlaying, setIsBalancePlaying] = useState(false);
  const [evidenceNotice, setEvidenceNotice] = useState('');
  const [hasInspection, setHasInspection] = useState(false);
  useEffect(() => { setHasInspection(Boolean(inspectionId())); }, []);

  const initAudio = (): AudioContext | null => {
    try {
      const AudioCtor=window.AudioContext||(window as any).webkitAudioContext;
      if(!AudioCtor)throw Error('Web Audio is not available.');
      if(!audioCtxRef.current)audioCtxRef.current=new AudioCtor();
      if(audioCtxRef.current.state==='suspended')
        void audioCtxRef.current.resume().catch(()=>setAudioError('Audio playback is blocked. Check the browser audio settings.'));
      setAudioError(null);
      return audioCtxRef.current;
    }catch{
      setAudioError('Audio output is not available in this browser or device.');
      return null;
    }
  };

  const stopNodes=()=>{
    const osc=oscillatorRef.current,source=sourceNodeRef.current;
    oscillatorRef.current=null;sourceNodeRef.current=null;
    if(osc){osc.onended=null;try{osc.stop();}catch{} osc.disconnect();}
    if(source){source.onended=null;try{source.stop();}catch{} source.disconnect();}
    gainNodeRef.current?.disconnect();gainNodeRef.current=null;
    pannerRef.current?.disconnect();pannerRef.current=null;
    if(sweepIntervalRef.current!==undefined){
      clearInterval(sweepIntervalRef.current);
      sweepIntervalRef.current=undefined;
    }
  };
  const stopAudio=()=>{
    stopNodes();
    setIsPlaying(false);
    setIsBalancePlaying(false);
    setFrequency(0);
    setPhaseDirection(null);
  };

  const toggleBalanceTone = () => {
    if (isBalancePlaying) {
      stopAudio();
      return;
    }
    stopAudio();
    const ctx = initAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, ctx.currentTime);
    panner.pan.value = balance;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);
    oscillatorRef.current = osc;
    gainNodeRef.current = gain;
    pannerRef.current = panner;
    osc.onended = () => {
      if (oscillatorRef.current !== osc) return;
      oscillatorRef.current = null; gainNodeRef.current = null; pannerRef.current = null;
      osc.disconnect(); gain.disconnect(); panner.disconnect();
      setIsPlaying(false);
      setIsBalancePlaying(false);
    };
    osc.start();
    setIsPlaying(true);
    setIsBalancePlaying(true);
  };

  const handleBalanceChange = (value: number) => {
    const clamped = Math.max(-1, Math.min(1, value));
    setBalance(clamped);
    if (pannerRef.current && isBalancePlaying) {
      pannerRef.current.pan.value = clamped;
    }
  };

  // --- TEST 1: STEREO CHECK ---
  const playStereoCheck = (channel: 'left' | 'right' | 'center') => {
    stopAudio(); // Stop and disconnect any earlier playback, including stereo tones.
    const ctx=initAudio();
    if(!ctx)return;
    setIsPlaying(true);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ctx.currentTime); // A4
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.5); // Drop pitch for pleasant UI sound

    // Pan
    panner.pan.value = channel === 'left' ? -1 : channel === 'right' ? 1 : 0;

    // Envelope
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);

    oscillatorRef.current=osc;gainNodeRef.current=gain;pannerRef.current=panner;
    osc.onended=()=>{
      if(oscillatorRef.current!==osc)return;
      oscillatorRef.current=null;gainNodeRef.current=null;pannerRef.current=null;
      osc.disconnect();gain.disconnect();panner.disconnect();
      setIsPlaying(false);
    };
    osc.start();
    osc.stop(ctx.currentTime+0.6);
  };

  // --- TEST 2: PHASE (POLARITY) ---
  const playPhaseTest = (isInPhase: boolean) => {
    stopAudio();
    const ctx=initAudio();
    if(!ctx)return;
    setIsPlaying(true);
    setPhaseDirection(isInPhase?'in':'out');

    // Create White Noise
    const bufferSize = ctx.sampleRate * 2; // 2 seconds
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    const data0 = buffer.getChannelData(0);
    const data1 = buffer.getChannelData(1);

    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Simple white noise is enough for phase check
        data0[i] = white;
        // If In-Phase: L = R. If Out-of-Phase: L = -R
        data1[i] = isInPhase ? white : -white;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    
    const gain = ctx.createGain();
    gain.gain.value = 0.08; // Start at conservative volume

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    sourceNodeRef.current=source;gainNodeRef.current=gain;
  };

  // --- TEST 3: FREQUENCY SWEEP ---
  const playSweep = () => {
    stopAudio();
    const ctx=initAudio();
    if(!ctx)return;
    setIsPlaying(true);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    gain.gain.value = 0.05; // Keep the high-frequency sweep conservative

    // Sweep 20Hz to 20000Hz over 10 seconds
    const startFreq = 20;
    const endFreq = 20000;
    const duration = 10;
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(now + duration);
    oscillatorRef.current=osc;gainNodeRef.current=gain;
    osc.onended=()=>{if(oscillatorRef.current===osc)stopAudio();};

    // Update UI
    const startTime = Date.now();
    sweepIntervalRef.current = window.setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed >= duration) {
            stopAudio();
            return;
        }
        // Calculate current freq based on exponential ramp formula
        // f(t) = f0 * (f1/f0)^(t/T)
        const currFreq = startFreq * Math.pow(endFreq / startFreq, elapsed / duration);
        setFrequency(Math.round(currFreq));
    }, 50);
  };

  useEffect(() => {
    const stopWhenHidden=()=>{if(document.visibilityState==='hidden')stopAudio();};
    document.addEventListener('visibilitychange',stopWhenHidden);
    return ()=>{
      document.removeEventListener('visibilitychange',stopWhenHidden);
      stopNodes();
      const ctx=audioCtxRef.current;
      audioCtxRef.current=null;
      if(ctx)void ctx.close().catch(()=>{});
    };
  }, []);

  return (
    <>
      <SEO 
        title="Online Speaker Test - Left/Right Stereo & Phase Check" 
        description="Run low-volume left/right speaker channel checks, compare phase cues and hear an optional sweep. Browser audio cannot certify physical frequency response."
        canonical="/tools/speaker-test"
        keywords={['speaker test', 'left right audio test', 'stereo test', 'headphone test', 'audio phase test', 'frequency sweep test', 'sound check']}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Speaker Test', path: '/tools/speaker-test' }
        ]}
        jsonLd={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              "name": "Speaker & Headphone Tester",
              "url": "https://deadpixeltest.cc/tools/speaker-test",
              "description": "Online tool to test left/right stereo channels, speaker phase polarity, and frequency response range.",
              "applicationCategory": "UtilitiesApplication",
              "operatingSystem": "Web Browser",
              "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
            },
            {
              "@type": "FAQPage",
              "mainEntity": [
                {
                  "@type": "Question",
                  "name": "How to test Left and Right speakers?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Click the 'LEFT' and 'RIGHT' buttons. You should hear sound coming distinctly from only one side. If sound comes from both or the wrong side, check your wiring or Windows sound settings."
                  }
                },
                {
                  "@type": "Question",
                  "name": "What is Speaker Phase (Polarity)?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Speakers are 'In Phase' when their cones move in and out together. If one is wired backwards (+ to -), they move oppositely, causing bass frequencies to cancel out. The 'Out of Phase' test sound will feel hollow and hard to locate."
                  }
                }
              ]
            },
            {
              "@type": "HowTo",
              "name": "How to Test Stereo Speakers",
              "step": [
                { "@type": "HowToStep", "text": "Ensure your speakers or headphones are connected and volume is at a safe level." },
                { "@type": "HowToStep", "text": "Click 'Left' to play a tone from the left channel only." },
                { "@type": "HowToStep", "text": "Click 'Right' to play a tone from the right channel only. If sound bleeds to the other side, check your audio settings for 'Mono Audio' features." },
                { "@type": "HowToStep", "text": "Select 'Polarity / Phase' mode and toggle between 'In Phase' and 'Out of Phase' to ensure your speakers are wired correctly." }
              ]
            }
          ]
        }}
      />
      <div className="signal-device-root max-w-5xl mx-auto py-4 sm:py-12 sm:px-6 animate-fade-in">
        {/* ... (Rest of component remains unchanged) ... */}
        {/* Header */}
        <div className="lab-embedded-tool-intro text-center mb-12">
           <div className="inline-flex items-center justify-center p-4 bg-purple-500/10 text-purple-400 rounded-2xl mb-4">
              <Volume2 size={32} />
           </div>
           <h2 className="text-4xl font-bold text-white mb-4">Audio System Test</h2>
           <p className="text-neutral-400 max-w-lg mx-auto">
              Verify your left/right channels, check for wiring phase issues, and test the frequency response range of your speakers or headphones.
           </p>
        </div>

        {audioError && <p role="alert" className="mb-5 rounded-lg border border-amber-400/50 bg-amber-950/30 px-4 py-3 text-sm text-amber-200">{audioError}</p>}

        {/* Tabs */}
        <div className="flex justify-center mb-8">
           <div className="bg-neutral-900 p-1 rounded-xl border border-white/10 flex flex-wrap justify-center">
              {[
                  { id: 'stereo', label: 'Stereo Check', icon: Headphones },
                  { id: 'phase', label: 'Polarity / Phase', icon: Radio },
                  { id: 'sweep', label: 'Frequency Sweep', icon: Waves },
              ].map((tab) => (
                  <button
                      key={tab.id}
                      onClick={() => { setActiveTest(tab.id as TestMode); stopAudio(); }}
                      className={`
                          flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-bold transition-all
                          ${activeTest === tab.id ? 'bg-purple-600 text-white shadow-lg' : 'text-neutral-500 hover:text-white'}
                      `}
                  >
                      <tab.icon size={16} />
                      {tab.label}
                  </button>
              ))}
           </div>
        </div>

        {/* Main Content Area */}
        <div className="bg-[#050505] border border-white/10 rounded-3xl p-4 sm:p-8 md:p-12 min-h-[400px] flex flex-col items-center justify-center relative overflow-hidden">
           
           {/* Background Visuals */}
           <div className="absolute inset-0 opacity-20 pointer-events-none" 
                style={{ backgroundImage: 'radial-gradient(circle at center, #222 1px, transparent 1px)', backgroundSize: '24px 24px' }} 
           />

           {/* --- STEREO TEST --- */}
           {activeTest === 'stereo' && (
               <div className="flex flex-col items-center w-full max-w-2xl relative z-10 animate-fade-in">
                   <div className="flex justify-between w-full mb-12">
                       <button 
                          onClick={() => playStereoCheck('left')}
                          className="group flex flex-col items-center gap-4 transition-transform active:scale-95"
                       >
                          <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-full border-4 border-neutral-800 group-hover:border-purple-500 flex items-center justify-center bg-neutral-900 shadow-2xl transition-colors">
                              <Speaker size={48} className="text-neutral-600 group-hover:text-purple-400" />
                          </div>
                          <span className="text-xl font-bold text-neutral-500 group-hover:text-white">LEFT</span>
                       </button>

                       <button 
                          onClick={() => playStereoCheck('right')}
                          className="group flex flex-col items-center gap-4 transition-transform active:scale-95"
                       >
                          <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-full border-4 border-neutral-800 group-hover:border-purple-500 flex items-center justify-center bg-neutral-900 shadow-2xl transition-colors">
                              <Speaker size={48} className="text-neutral-600 group-hover:text-purple-400" />
                          </div>
                          <span className="text-xl font-bold text-neutral-500 group-hover:text-white">RIGHT</span>
                       </button>
                   </div>
                   
                   <div className="bg-neutral-900/80 px-6 py-3 rounded-full text-neutral-400 text-sm border border-white/10">
                      Click speakers to verify spatial positioning.
                   </div>

                   <div className="mt-8 w-full max-w-md rounded-2xl border border-white/10 bg-neutral-900/60 p-5 text-left">
                      <div className="flex items-center justify-between gap-2 mb-3">
                         <label htmlFor="speaker-balance-slider" className="text-sm font-bold text-white">Headphone / Speaker Balance</label>
                         <span className="font-mono text-xs text-purple-300 tabular-nums">
                            {balance === 0 ? 'Center (0.0)' : balance < 0 ? `Left ${Math.round(Math.abs(balance) * 100)}%` : `Right ${Math.round(balance * 100)}%`}
                         </span>
                      </div>
                      <input
                         id="speaker-balance-slider"
                         type="range"
                         min="-1"
                         max="1"
                         step="0.1"
                         value={balance}
                         onChange={(e) => handleBalanceChange(parseFloat(e.target.value))}
                         className="w-full accent-purple-500 h-2 bg-neutral-800 rounded-lg appearance-none cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] text-neutral-400 mt-1 mb-4">
                         <span>L (-1.0)</span>
                         <span>Center</span>
                         <span>R (+1.0)</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                         <button
                            type="button"
                            onClick={toggleBalanceTone}
                            className={`flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${isBalancePlaying ? 'bg-red-600 text-white hover:bg-red-500' : 'bg-purple-600 text-white hover:bg-purple-500'}`}
                         >
                            {isBalancePlaying ? <Pause size={16} /> : <Play size={16} />}
                            {isBalancePlaying ? 'Stop Tone' : 'Start Balance Tone'}
                         </button>
                         <button
                            type="button"
                            onClick={() => handleBalanceChange(0)}
                            className="min-h-[44px] rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-neutral-300 hover:bg-white/10"
                         >
                            Center
                         </button>
                      </div>
                   </div>

                   <div className="mt-6 w-full max-w-md rounded-xl border border-white/10 bg-neutral-900/40 p-4 text-left text-xs leading-6 text-neutral-300">
                      <p className="font-semibold text-white mb-1">Headphone quick check</p>
                      <p>If both sides sound identical during Left or Right playback, check whether Mono Audio is enabled in your OS accessibility settings or whether the headset plug is only partially seated.</p>
                      <p className="mt-2 flex flex-wrap gap-3">
                         <a href="/hear-myself" className="text-purple-300 underline hover:text-white">Test microphone &amp; hear myself</a>
                         <a href="/bluetooth-delay-test" className="text-purple-300 underline hover:text-white">Check Bluetooth audio delay</a>
                      </p>
                   </div>
               </div>
           )}

           {/* --- PHASE TEST --- */}
           {activeTest === 'phase' && (
               <div className="flex flex-col items-center w-full max-w-2xl relative z-10 animate-fade-in text-center">
                   <div className="flex flex-wrap justify-center gap-4 mb-8">
                      <button 
                          onClick={() => playPhaseTest(true)}
                          className={`px-8 py-4 rounded-xl font-bold border-2 transition-all ${isPlaying && phaseDirection==='in' ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-neutral-800 border-neutral-700 hover:border-neutral-500'}`}
                      >
                          IN PHASE (Center)
                      </button>
                      <button 
                          onClick={() => playPhaseTest(false)}
                          className={`px-8 py-4 rounded-xl font-bold border-2 transition-all ${isPlaying && phaseDirection==='out' ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-neutral-800 border-neutral-700 hover:border-neutral-500'}`}
                      >
                          OUT OF PHASE (Wide)
                      </button>
                   </div>
                   
                   {isPlaying && (
                      <button onClick={stopAudio} className="mb-8 flex items-center gap-2 text-neutral-400 hover:text-white bg-white/5 px-4 py-2 rounded-full">
                          <Pause size={16} /> Stop Noise
                      </button>
                   )}

                   <div className="max-w-lg text-sm text-neutral-400 bg-neutral-900/50 p-6 rounded-2xl border border-white/10">
                      <p className="mb-2"><strong className="text-white">In Phase:</strong> The sound should appear to come from a focused point directly between the speakers (or center of your head).</p>
                      <p><strong className="text-white">Out of Phase:</strong> The sound feels "hollow", diffuse, and hard to locate. If "In Phase" sounds like this, your speaker wires are reversed (+/-).</p>
                   </div>
               </div>
           )}

           {/* --- SWEEP TEST --- */}
           {activeTest === 'sweep' && (
               <div className="flex flex-col items-center w-full max-w-2xl relative z-10 animate-fade-in text-center">
                   <div className="mb-8">
                      <div className="text-6xl font-mono font-bold text-white mb-2 tabular-nums">
                          {frequency > 0 ? frequency : '--'} <span className="text-2xl text-neutral-500">Hz</span>
                      </div>
                      <div className="text-sm text-neutral-500 uppercase tracking-widest">Current Frequency</div>
                   </div>

                   <div className="w-full h-2 bg-neutral-800 rounded-full mb-8 overflow-hidden relative">
                      <div 
                          className="h-full bg-purple-500 transition-all duration-75" 
                          style={{ width: `${Math.min(100, (frequency / 20000) * 100)}%` }} 
                      />
                   </div>

                   {!isPlaying ? (
                      <button 
                          onClick={playSweep}
                          className="flex items-center gap-2 bg-white text-black px-8 py-3 rounded-full font-bold hover:scale-105 transition-transform"
                      >
                          <Play size={18} /> Start 20Hz - 20kHz Sweep
                      </button>
                   ) : (
                      <button 
                          onClick={stopAudio}
                          className="flex items-center gap-2 bg-red-500 text-white px-8 py-3 rounded-full font-bold hover:bg-red-600 transition-colors"
                      >
                          <Pause size={18} /> Stop
                      </button>
                   )}
                   
                   <div className="mt-8 flex items-start gap-3 text-left text-xs text-neutral-500 bg-yellow-900/10 border border-yellow-500/20 p-4 rounded-xl">
                      <AlertTriangle className="text-yellow-500 shrink-0" size={16} />
                      <p>
                          <strong>Warning:</strong> Start with a LOW volume. High frequency sounds can be damaging to hearing and tweeters at high volumes. If you hear rattling, your enclosure may have loose parts.
                      </p>
                   </div>
               </div>
           )}

        </div>

        {hasInspection && (
          <div className="mt-6 rounded-xl border border-white/15 bg-neutral-900/60 p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-neutral-300">Attach a manual note of this speaker/headphone check to your active inspection session.</p>
            <button
              type="button"
              onClick={() => {
                const ok = attachEvidence('speaker', `Stereo/headphone test opened (mode: ${activeTest}; balance: ${balance.toFixed(1)}). Manual listening observation required.`);
                setEvidenceNotice(ok ? 'Attached to inspection.' : 'Could not attach evidence.');
              }}
              className="min-h-[44px] rounded-lg border border-white/30 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Attach to inspection
            </button>
            {evidenceNotice && <p role="status" className="w-full text-xs text-emerald-300">{evidenceNotice}</p>}
          </div>
        )}

      </div>
    </>
  );
};

export default SpeakerTest;