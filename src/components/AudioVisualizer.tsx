import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  FastForward,
  Rewind,
  Sparkles,
  Waves,
  Activity,
  Maximize2
} from 'lucide-react';
import { formatDuration, downloadAudioFile } from '../utils/audio';

interface AudioVisualizerProps {
  audioUrl: string | null;
  audioBase64?: string;
  title: string;
  voiceName: string;
  onEnded?: () => void;
  isBrowserSpeaking?: boolean;
}

type VisualizerStyle = 'bars' | 'wave' | 'pulse';

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  audioUrl,
  audioBase64,
  title,
  voiceName,
  onEnded,
  isBrowserSpeaking = false,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isLooping, setIsLooping] = useState(false);
  const [visualStyle, setVisualStyle] = useState<VisualizerStyle>('bars');
  const [accentColor, setAccentColor] = useState<'violet' | 'cyan' | 'amber'>('violet');

  // Initialize or connect Web Audio API Analyser
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const setupAudioContext = () => {
      try {
        if (!audioContextRef.current) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            audioContextRef.current = new AudioContextClass();
            const analyser = audioContextRef.current.createAnalyser();
            analyser.fftSize = 256;
            analyserRef.current = analyser;

            if (!sourceNodeRef.current) {
              const source = audioContextRef.current.createMediaElementSource(audio);
              source.connect(analyser);
              analyser.connect(audioContextRef.current.destination);
              sourceNodeRef.current = source;
            }
          }
        }
      } catch (err) {
        console.warn('Web Audio API setup note:', err);
      }
    };

    audio.addEventListener('play', setupAudioContext);
    return () => {
      audio.removeEventListener('play', setupAudioContext);
    };
  }, [audioUrl]);

  // Handle Play / Pause
  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    if (isPlaying) {
      audio.pause();
    } else {
      try {
        await audio.play();
      } catch (e) {
        console.error('Playback failed', e);
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const skipSeconds = (amount: number) => {
    if (audioRef.current) {
      const nextTime = Math.min(Math.max(0, audioRef.current.currentTime + amount), duration);
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const changeRate = (rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
      if (val === 0) {
        setIsMuted(true);
      } else if (isMuted) {
        setIsMuted(false);
      }
    }
  };

  // Canvas visualizer render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localPhase = 0;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const active = isPlaying || isBrowserSpeaking;

      let bufferLength = 64;
      let dataArray = new Uint8Array(bufferLength);

      if (analyserRef.current && isPlaying) {
        bufferLength = analyserRef.current.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);
      } else if (active) {
        // Fallback or simulated live audio wave when playing
        localPhase += 0.08;
        for (let i = 0; i < bufferLength; i++) {
          const val =
            Math.sin(localPhase + i * 0.25) * 45 +
            Math.cos(localPhase * 0.7 + i * 0.4) * 35 +
            80;
          dataArray[i] = Math.max(10, Math.min(240, val));
        }
      } else {
        // Subtle resting idle wave
        localPhase += 0.02;
        for (let i = 0; i < bufferLength; i++) {
          dataArray[i] = Math.sin(localPhase + i * 0.2) * 8 + 14;
        }
      }

      // Accent color definitions
      const colorMap = {
        violet: {
          gradientStart: '#c084fc',
          gradientMid: '#8b5cf6',
          gradientEnd: '#6366f1',
          shadow: 'rgba(139, 92, 246, 0.4)',
        },
        cyan: {
          gradientStart: '#67e8f9',
          gradientMid: '#06b6d4',
          gradientEnd: '#0284c7',
          shadow: 'rgba(6, 182, 212, 0.4)',
        },
        amber: {
          gradientStart: '#fde047',
          gradientMid: '#f59e0b',
          gradientEnd: '#ea580c',
          shadow: 'rgba(245, 158, 11, 0.4)',
        },
      };

      const selected = colorMap[accentColor];

      if (visualStyle === 'bars') {
        const barCount = 48;
        const barWidth = (width / barCount) * 0.65;
        const spacing = (width / barCount) * 0.35;

        for (let i = 0; i < barCount; i++) {
          const dataIndex = Math.floor((i / barCount) * (dataArray.length * 0.75));
          const value = dataArray[dataIndex] || 10;
          const percent = value / 255;
          const barHeight = Math.max(4, percent * height * 0.85);

          const x = i * (barWidth + spacing) + spacing / 2;
          const y = (height - barHeight) / 2;

          const grad = ctx.createLinearGradient(0, y, 0, y + barHeight);
          grad.addColorStop(0, selected.gradientStart);
          grad.addColorStop(0.5, selected.gradientMid);
          grad.addColorStop(1, selected.gradientEnd);

          ctx.fillStyle = grad;
          ctx.shadowBlur = active ? 10 : 0;
          ctx.shadowColor = selected.shadow;

          // Rounded bar caps
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 4);
          ctx.fill();
        }
      } else if (visualStyle === 'wave') {
        // Continuous organic waveform
        ctx.beginPath();
        const sliceWidth = width / (bufferLength / 2);
        let x = 0;

        for (let i = 0; i < bufferLength / 2; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * height) / 2;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }

        ctx.lineTo(width, height / 2);
        ctx.strokeStyle = selected.gradientMid;
        ctx.lineWidth = 3;
        ctx.shadowBlur = active ? 14 : 2;
        ctx.shadowColor = selected.shadow;
        ctx.stroke();

        // Secondary mirrored glow wave
        ctx.beginPath();
        x = 0;
        for (let i = 0; i < bufferLength / 2; i++) {
          const v = dataArray[i] / 128.0;
          const y = height - (v * height) / 2;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          x += sliceWidth;
        }
        ctx.strokeStyle = selected.gradientStart;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else {
        // Pulse ring mode
        const centerX = width / 2;
        const centerY = height / 2;
        const avg = dataArray.reduce((acc, cur) => acc + cur, 0) / dataArray.length;
        const radius = Math.max(20, (avg / 255) * (height / 2.2));

        const grad = ctx.createRadialGradient(centerX, centerY, 5, centerX, centerY, radius);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        grad.addColorStop(0.3, selected.gradientMid);
        grad.addColorStop(1, 'transparent');

        ctx.fillStyle = grad;
        ctx.shadowBlur = active ? 25 : 5;
        ctx.shadowColor = selected.shadow;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Outer ripple ring
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 1.3, 0, Math.PI * 2);
        ctx.strokeStyle = selected.gradientStart;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, isBrowserSpeaking, visualStyle, accentColor]);

  const handleDownload = () => {
    if (audioBase64) {
      downloadAudioFile(audioBase64, `${voiceName}_${title.slice(0, 20)}.wav`, true);
    } else if (audioUrl) {
      downloadAudioFile(audioUrl, `${voiceName}_${title.slice(0, 20)}.wav`, false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950/95 border border-slate-800 shadow-2xl backdrop-blur-xl p-5 transition-all">
      {/* Hidden audio element */}
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onLoadedMetadata={() => {
            if (audioRef.current) {
              setDuration(audioRef.current.duration);
            }
          }}
          onTimeUpdate={() => {
            if (audioRef.current) {
              setCurrentTime(audioRef.current.currentTime);
            }
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            if (onEnded) onEnded();
          }}
          loop={isLooping}
        />
      )}

      {/* Top Bar: Title, Voice Pill, Visualizer Style Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-400 border border-violet-500/30">
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-slate-100 truncate">{title || 'Generated Audio Clip'}</h4>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 font-medium text-violet-300">
                <Sparkles className="h-3 w-3" /> Voice: {voiceName}
              </span>
              <span>•</span>
              <span className="font-mono text-slate-400">24kHz WAV Studio</span>
            </div>
          </div>
        </div>

        {/* Visualizer Theme and Mode Toggles */}
        <div className="flex items-center gap-2">
          {/* Accent picker */}
          <div className="flex items-center bg-slate-950/70 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => setAccentColor('violet')}
              title="Violet Theme"
              className={`h-4 w-4 rounded-full bg-violet-500 transition-all ${
                accentColor === 'violet' ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
              }`}
            />
            <button
              onClick={() => setAccentColor('cyan')}
              title="Cyan Theme"
              className={`h-4 w-4 rounded-full bg-cyan-400 ml-1.5 transition-all ${
                accentColor === 'cyan' ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
              }`}
            />
            <button
              onClick={() => setAccentColor('amber')}
              title="Amber Theme"
              className={`h-4 w-4 rounded-full bg-amber-400 ml-1.5 transition-all ${
                accentColor === 'amber' ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
              }`}
            />
          </div>

          {/* Mode switch */}
          <div className="flex bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-xs">
            <button
              onClick={() => setVisualStyle('bars')}
              title="Equalizer Spectrum"
              className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 ${
                visualStyle === 'bars' ? 'bg-violet-600 text-white font-medium shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bars</span>
            </button>
            <button
              onClick={() => setVisualStyle('wave')}
              title="Oscilloscope Wave"
              className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 ${
                visualStyle === 'wave' ? 'bg-violet-600 text-white font-medium shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Waves className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Wave</span>
            </button>
            <button
              onClick={() => setVisualStyle('pulse')}
              title="Acoustic Radial Pulse"
              className={`px-2 py-1 rounded-md transition-colors flex items-center gap-1 ${
                visualStyle === 'pulse' ? 'bg-violet-600 text-white font-medium shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pulse</span>
            </button>
          </div>
        </div>
      </div>

      {/* Visualizer Canvas Area */}
      <div className="relative mt-3 rounded-xl bg-slate-950/90 border border-slate-800/80 p-3 h-32 flex items-center justify-center overflow-hidden">
        {/* Subtle background acoustic grid */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #94a3b8 1px, transparent 0)',
            backgroundSize: '16px 16px',
          }}
        />

        <canvas
          ref={canvasRef}
          width={640}
          height={128}
          className="w-full h-full relative z-10"
        />

        {/* Live Audio Status Badge */}
        <div className="absolute bottom-2 left-3 z-20 flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800">
          <span
            className={`h-2 w-2 rounded-full ${
              isPlaying || isBrowserSpeaking
                ? 'bg-emerald-400 animate-ping'
                : 'bg-slate-600'
            }`}
          />
          <span>{isPlaying || isBrowserSpeaking ? 'PLAYING • 24,000 Hz' : 'READY TO PLAY'}</span>
        </div>

        {/* Duration Display in Canvas */}
        <div className="absolute bottom-2 right-3 z-20 text-[11px] font-mono text-slate-300 bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800">
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </div>
      </div>

      {/* Interactive Timeline Scrubber */}
      <div className="mt-3">
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.05}
          value={currentTime}
          onChange={handleSeek}
          disabled={!audioUrl}
          aria-label="Seek audio position"
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-violet-500 hover:accent-violet-400 transition-all disabled:opacity-40"
        />
      </div>

      {/* Controls Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Play/Pause, Skip -5s, Skip +5s */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => skipSeconds(-5)}
            disabled={!audioUrl}
            title="Rewind 5s"
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white transition disabled:opacity-40"
          >
            <Rewind className="h-4 w-4" />
          </button>

          <button
            onClick={togglePlay}
            disabled={!audioUrl}
            title={isPlaying ? 'Pause' : 'Play'}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 hover:from-violet-500 hover:to-indigo-400 text-white shadow-lg shadow-violet-500/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 fill-current ml-0.5" />
            )}
          </button>

          <button
            onClick={() => skipSeconds(5)}
            disabled={!audioUrl}
            title="Fast Forward 5s"
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white transition disabled:opacity-40"
          >
            <FastForward className="h-4 w-4" />
          </button>

          {/* Loop toggle */}
          <button
            onClick={() => setIsLooping(!isLooping)}
            disabled={!audioUrl}
            title={isLooping ? 'Loop enabled' : 'Loop disabled'}
            className={`p-2 rounded-xl transition ${
              isLooping
                ? 'bg-violet-600/30 text-violet-300 border border-violet-500/40'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200'
            } disabled:opacity-40`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {/* Center: Playback Speed selector */}
        <div className="flex items-center gap-1 bg-slate-950/80 px-2 py-1 rounded-xl border border-slate-800 text-xs text-slate-300 font-mono">
          <span className="text-slate-500 text-[11px] mr-1">Speed</span>
          {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
            <button
              key={rate}
              onClick={() => changeRate(rate)}
              className={`px-1.5 py-0.5 rounded transition ${
                playbackRate === rate
                  ? 'bg-violet-600 text-white font-bold'
                  : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>

        {/* Right: Volume & Download */}
        <div className="flex items-center gap-3">
          {/* Volume slider */}
          <div className="flex items-center gap-1.5 bg-slate-950/80 px-2 py-1 rounded-xl border border-slate-800">
            <button
              onClick={toggleMute}
              className="text-slate-400 hover:text-slate-200 transition"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label="Volume control"
              className="w-16 h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-violet-500"
            />
          </div>

          {/* Download Audio Button */}
          <button
            onClick={handleDownload}
            disabled={!audioUrl && !audioBase64}
            title="Download Studio WAV Audio File"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-xs border border-slate-700 shadow-sm transition hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
          >
            <Download className="h-3.5 w-3.5 text-violet-400" />
            <span>Download WAV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
