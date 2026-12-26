import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, MicOff, Headphones, AlertTriangle, Play, Square, Volume2, ShieldCheck, RefreshCw } from 'lucide-react';
import { attachEvidence, inspectionId } from '../../data/inspectionEvidence';

const BLUETOOTH_LABEL_RE = /bluetooth|airpods|buds|headset|hands-free|hfp|wh-|wf-|bose|jabra|sony\s*wh|sony\s*wf/i;

export default function MicMonitorTest() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [isMicActive, setIsMicActive] = useState(false);
  const [headphonesConfirmed, setHeadphonesConfirmed] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [monitorGain, setMonitorGain] = useState(0.5);
  const [levelPct, setLevelPct] = useState(0);
  const [peakPct, setPeakPct] = useState(0);
  const [dbfs, setDbfs] = useState<number | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [error, setError] = useState<{ kind: 'permission' | 'unavailable' | 'other'; message: string } | null>(null);
  const [hasInspection, setHasInspection] = useState(false);
  const [evidenceNotice, setEvidenceNotice] = useState('');
  const [activeLabel, setActiveLabel] = useState('');

  // Local recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const [recordNotice, setRecordNotice] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const monitorGainRef = useRef<GainNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const peakRef = useRef(0);
  const requestTokenRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const clipUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setHasInspection(Boolean(inspectionId()));
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const mics = list.filter((d) => d.kind === 'audioinput');
      setDevices(mics);
      if (mics.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(mics[0].deviceId);
      }
    } catch {
      // Device enumeration can be restricted before permission is granted.
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    void refreshDevices();
  }, [refreshDevices]);

  const stopRecordingInternal = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec && rec.state !== 'inactive') {
      try { rec.stop(); } catch {}
    }
    setIsRecording(false);
  }, []);

  const revokeClip = useCallback(() => {
    if (clipUrlRef.current) {
      URL.revokeObjectURL(clipUrlRef.current);
      clipUrlRef.current = null;
    }
    setClipUrl(null);
  }, []);

  const releaseAudio = useCallback(() => {
    stopRecordingInternal();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (monitorGainRef.current) {
      try { monitorGainRef.current.disconnect(); } catch {}
      monitorGainRef.current = null;
    }
    if (sourceRef.current) {
      try { sourceRef.current.disconnect(); } catch {}
      sourceRef.current = null;
    }
    analyserRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      void ctx.close().catch(() => {});
    }
  }, [stopRecordingInternal]);

  const stopMic = useCallback(() => {
    requestTokenRef.current += 1;
    releaseAudio();
    setIsMicActive(false);
    setIsMonitoring(false);
    setLevelPct(0);
    setDbfs(null);
    setLatencyMs(null);
    setActiveLabel('');
  }, [releaseAudio]);

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden && streamRef.current) {
        stopMic();
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      requestTokenRef.current += 1;
      releaseAudio();
      revokeClip();
    };
  }, [releaseAudio, revokeClip, stopMic]);

  const startDrawLoop = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const timeData = new Uint8Array(analyser.fftSize);
    const draw = () => {
      const currentAnalyser = analyserRef.current;
      if (!currentAnalyser) return;
      currentAnalyser.getByteTimeDomainData(timeData);

      // Compute RMS level and approximate dBFS (digital full-scale, not acoustic SPL dB)
      let sumSquares = 0;
      for (let i = 0; i < timeData.length; i++) {
        const normalized = (timeData[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / timeData.length);
      const pct = Math.min(100, Math.round(rms * 200));
      setLevelPct(pct);
      if (pct > peakRef.current) {
        peakRef.current = pct;
        setPeakPct(pct);
      }
      setDbfs(rms > 0.0001 ? Math.round(20 * Math.log10(rms)) : -80);

      // Draw waveform
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = '#0c1411';
          ctx.fillRect(0, 0, w, h);

          ctx.strokeStyle = 'rgba(164, 207, 117, 0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();

          ctx.strokeStyle = '#a4cf75';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const sliceW = w / timeData.length;
          for (let i = 0; i < timeData.length; i++) {
            const v = timeData[i] / 128;
            const y = (v * h) / 2;
            if (i === 0) ctx.moveTo(0, y);
            else ctx.lineTo(i * sliceW, y);
          }
          ctx.stroke();
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
  }, []);

  const startMic = async (overrideDeviceId?: string) => {
    stopMic();
    const token = requestTokenRef.current;
    setError(null);
    setRecordNotice('');
    peakRef.current = 0;
    setPeakPct(0);

    if (!navigator.mediaDevices?.getUserMedia) {
      setError({
        kind: 'unavailable',
        message: 'Microphone capture requires HTTPS or localhost in a supported browser.',
      });
      return;
    }

    const chosenId = overrideDeviceId ?? selectedDeviceId;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: chosenId ? { exact: chosenId } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
      if (token !== requestTokenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const AudioCtor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) {
        stream.getTracks().forEach((t) => t.stop());
        setError({ kind: 'unavailable', message: 'Web Audio API is not supported in this browser.' });
        return;
      }

      const ctx = new AudioCtor();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      if (token !== requestTokenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
        return;
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      sourceRef.current = source;
      analyserRef.current = analyser;

      const track = stream.getAudioTracks()[0];
      setActiveLabel(track?.label || '');
      track?.addEventListener('ended', () => {
        if (token === requestTokenRef.current) stopMic();
      }, { once: true });

      const base = typeof ctx.baseLatency === 'number' && Number.isFinite(ctx.baseLatency) ? ctx.baseLatency : null;
      const out = typeof (ctx as AudioContext & { outputLatency?: number }).outputLatency === 'number'
        && Number.isFinite((ctx as AudioContext & { outputLatency?: number }).outputLatency)
        ? (ctx as AudioContext & { outputLatency?: number }).outputLatency!
        : null;
      if (base !== null || out !== null) {
        setLatencyMs(Math.round(((base ?? 0) + (out ?? 0)) * 1000));
      } else {
        setLatencyMs(null);
      }

      setIsMicActive(true);
      setIsMonitoring(false);
      await refreshDevices();
      startDrawLoop();
    } catch (err: unknown) {
      if (token !== requestTokenRef.current) return;
      releaseAudio();
      const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError({
          kind: 'permission',
          message: 'Microphone permission was denied. Follow the recovery steps below to re-enable access.',
        });
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError({
          kind: 'unavailable',
          message: 'No microphone was detected. Connect a microphone or headset and try again.',
        });
      } else {
        setError({
          kind: 'other',
          message: 'Could not start the microphone. Check that no other app is exclusively using the device.',
        });
      }
    }
  };

  const toggleMonitor = () => {
    const ctx = audioCtxRef.current;
    const source = sourceRef.current;
    if (!ctx || !source) return;

    if (isMonitoring) {
      if (monitorGainRef.current) {
        try {
          source.disconnect(monitorGainRef.current);
          monitorGainRef.current.disconnect();
        } catch {}
        monitorGainRef.current = null;
      }
      setIsMonitoring(false);
      return;
    }

    if (!headphonesConfirmed) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const gain = ctx.createGain();
    gain.gain.value = monitorGain;
    source.connect(gain);
    gain.connect(ctx.destination);
    monitorGainRef.current = gain;
    setIsMonitoring(true);
  };

  const handleMonitorGainChange = (val: number) => {
    const clamped = Math.max(0, Math.min(0.85, val));
    setMonitorGain(clamped);
    if (monitorGainRef.current) {
      monitorGainRef.current.gain.value = clamped;
    }
  };

  const toggleRecordClip = () => {
    if (isRecording) {
      stopRecordingInternal();
      return;
    }
    const stream = streamRef.current;
    if (!stream) return;
    if (typeof MediaRecorder === 'undefined') {
      setRecordNotice('Local clip recording is not supported by this browser. Use live monitoring or level meter instead.');
      return;
    }
    revokeClip();
    recordChunksRef.current = [];
    setRecordNotice('');
    setRecordSeconds(0);
    try {
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (recordChunksRef.current.length > 0) {
          const blob = new Blob(recordChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          clipUrlRef.current = url;
          setClipUrl(url);
          setRecordNotice('Clip saved temporarily in this tab. Nothing was uploaded.');
        }
      };
      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      const startedAt = Date.now();
      recordTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setRecordSeconds(elapsed);
        if (elapsed >= 30) {
          stopRecordingInternal();
        }
      }, 250);
    } catch {
      setRecordNotice('Could not start local recording in this browser.');
    }
  };

  const isBluetoothMic = Boolean(activeLabel && BLUETOOTH_LABEL_RE.test(activeLabel));

  return (
    <div className="space-y-6 text-[#101827]" data-testid="mic-monitor-tool">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3EA] bg-[#F6F8FB] p-4">
        <div className="flex items-center gap-2 text-sm text-[#23452F]">
          <ShieldCheck size={18} className="text-[#31583F] shrink-0" />
          <span><strong>100% local processing</strong> — audio never leaves your browser or gets uploaded.</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isMicActive ? (
            <button
              type="button"
              onClick={() => void startMic()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#31583F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#244631] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#125CC9]"
            >
              <Mic size={16} /> Start Microphone Test
            </button>
          ) : (
            <button
              type="button"
              onClick={stopMic}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#9C2525] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7f1d1d]"
            >
              <MicOff size={16} /> Stop Microphone
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-3">
          <p className="font-semibold flex items-center gap-2"><AlertTriangle size={16} /> {error.message}</p>
          {error.kind === 'permission' && (
            <div className="grid gap-3 md:grid-cols-3 text-xs leading-6">
              <div className="rounded-lg border border-amber-200 bg-white p-3">
                <p className="font-bold">Chrome / Edge</p>
                <ol className="list-decimal pl-4 mt-1">
                  <li>Click the tune/lock icon in the address bar.</li>
                  <li>Set Microphone to <strong>Allow</strong>, then reload.</li>
                </ol>
              </div>
              <div className="rounded-lg border border-amber-200 bg-white p-3">
                <p className="font-bold">Safari (macOS / iOS)</p>
                <ol className="list-decimal pl-4 mt-1">
                  <li>Open Safari Settings → Websites → Microphone.</li>
                  <li>Allow this site, then refresh the page.</li>
                </ol>
              </div>
              <div className="rounded-lg border border-amber-200 bg-white p-3">
                <p className="font-bold">OS privacy settings</p>
                <ol className="list-decimal pl-4 mt-1">
                  <li>Windows: Settings → Privacy &amp; security → Microphone.</li>
                  <li>macOS: System Settings → Privacy &amp; Security → Microphone.</li>
                </ol>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => void startMic()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      )}

      {isBluetoothMic && (
        <div role="note" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
          <strong>Bluetooth headset detected ({activeLabel}).</strong> When a Bluetooth microphone opens, the OS switches from stereo music mode (A2DP) to lower-bandwidth Hands-Free mode (HFP/SCO). Audio may sound muffled or mono during mic use — this is normal Bluetooth behavior.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-[#2d3b34] bg-[#0c1411] p-4 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#c7d5cc]">
              <span>LIVE WAVEFORM (LOCAL)</span>
              <span className="font-mono">
                {latencyMs !== null ? `Browser audio latency: ~${latencyMs} ms` : 'Browser audio latency: not reported'}
              </span>
            </div>
            <canvas ref={canvasRef} width={640} height={160} className="w-full h-36 rounded-lg border border-white/10" aria-label="Live microphone waveform" />
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span>Input level: {levelPct}% (peak {peakPct}%)</span>
                <span>Approx. digital level: {dbfs !== null ? `${dbfs} dBFS` : '—'}</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-[width] duration-75 ${levelPct > 85 ? 'bg-red-500' : levelPct > 55 ? 'bg-amber-400' : 'bg-[#a4cf75]'}`}
                  style={{ width: `${levelPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#b4c4ba]">
                dBFS is relative to digital full scale (0 dBFS = max), not calibrated room loudness (SPL dB). Browser audio buffering typically adds 30–150 ms; live monitoring is not zero-latency.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE3EA] bg-white p-4 space-y-3">
            <h3 className="text-sm font-bold text-[#101827]">Local clip record &amp; playback (max 30s)</h3>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!isMicActive}
                onClick={toggleRecordClip}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${isRecording ? 'bg-[#9C2525] text-white' : 'border border-[#BCC9D9] bg-white text-[#101827] hover:bg-[#F6F8FB]'}`}
              >
                {isRecording ? <Square size={15} /> : <Play size={15} />}
                {isRecording ? `Stop recording (${recordSeconds}s / 30s)` : 'Record test clip'}
              </button>
              {clipUrl && (
                <button
                  type="button"
                  onClick={() => { revokeClip(); setRecordNotice(''); }}
                  className="min-h-[44px] rounded-lg border border-[#DCE3EA] px-3 py-2 text-xs font-semibold text-[#344256] hover:bg-[#F6F8FB]"
                >
                  Clear clip
                </button>
              )}
            </div>
            {clipUrl && <audio controls src={clipUrl} className="w-full mt-2" aria-label="Recorded microphone test clip" />}
            {recordNotice && <p role="status" className="text-xs text-[#344256]">{recordNotice}</p>}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-[#DCE3EA] bg-white p-4 space-y-3">
            <label htmlFor="mic-device-select" className="block text-sm font-bold text-[#101827]">Microphone input device</label>
            <select
              id="mic-device-select"
              value={selectedDeviceId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedDeviceId(id);
                if (isMicActive) void startMic(id);
              }}
              disabled={devices.length === 0}
              className="min-h-[44px] w-full rounded-lg border border-[#BCC9D9] bg-[#F6F8FB] px-3 py-2 text-sm text-[#101827]"
            >
              {devices.length === 0 && <option value="">Default microphone</option>}
              {devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Microphone ${i + 1}`}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#475569]">Device names appear after microphone permission is granted.</p>
          </div>

          <div className="rounded-xl border border-[#DCE3EA] bg-white p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Headphones size={18} className="text-[#31583F]" />
              <h3 className="text-sm font-bold text-[#101827]">Live monitor (&ldquo;Hear Myself&rdquo;)</h3>
            </div>
            <label className="flex items-start gap-2.5 text-xs leading-5 text-[#344256] cursor-pointer">
              <input
                id="headphones-confirm"
                type="checkbox"
                checked={headphonesConfirmed}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setHeadphonesConfirmed(checked);
                  if (!checked && isMonitoring) toggleMonitor();
                }}
                className="mt-0.5 h-4 w-4 accent-[#31583F]"
              />
              <span>I am wearing headphones (monitoring through speakers causes loud feedback).</span>
            </label>
            <button
              type="button"
              id="toggle-live-monitor"
              disabled={!isMicActive || (!headphonesConfirmed && !isMonitoring)}
              onClick={toggleMonitor}
              className={`w-full min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${isMonitoring ? 'bg-[#9C2525] text-white hover:bg-[#7f1d1d]' : 'bg-[#125CC9] text-white hover:bg-[#0e4aa3]'}`}
            >
              {isMonitoring ? 'Mute live monitor' : 'Enable live monitor'}
            </button>
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-[#344256]">
                <label htmlFor="monitor-volume" className="flex items-center gap-1 font-medium"><Volume2 size={14} /> Monitor volume</label>
                <span className="font-mono">{Math.round(monitorGain * 100)}%</span>
              </div>
              <input
                id="monitor-volume"
                type="range"
                min="0"
                max="0.85"
                step="0.05"
                value={monitorGain}
                onChange={(e) => handleMonitorGainChange(parseFloat(e.target.value))}
                className="w-full accent-[#31583F]"
              />
            </div>
            <p className="text-[11px] text-[#475569]">Default is muted. Monitoring stops automatically when you leave this tab.</p>
          </div>

          {hasInspection && (
            <div className="rounded-xl border border-[#A5BBA9] bg-[#EDF5E9] p-4 space-y-2 text-[#23452F]">
              <p className="text-xs font-semibold">Active device inspection detected</p>
              <button
                type="button"
                onClick={() => {
                  const ok = attachEvidence(
                    'mic',
                    `Microphone checked (${devices.length || 1} input(s) seen; peak level ${peakPct}%; browser latency ${latencyMs !== null ? `~${latencyMs} ms` : 'not reported'}).`
                  );
                  setEvidenceNotice(ok ? 'Attached to inspection.' : 'Could not attach evidence.');
                }}
                className="min-h-[44px] rounded-lg bg-[#31583F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#244631]"
              >
                Attach to inspection
              </button>
              {evidenceNotice && <p role="status" className="text-xs">{evidenceNotice}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
