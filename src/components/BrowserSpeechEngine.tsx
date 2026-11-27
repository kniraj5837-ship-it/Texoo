import React, { useEffect, useState } from 'react';
import { getBrowserVoices } from '../utils/audio';
import { Play, Square, Pause, Mic, Sliders, Globe } from 'lucide-react';

interface BrowserSpeechEngineProps {
  text: string;
  onSpeakingChange: (isSpeaking: boolean) => void;
}

export const BrowserSpeechEngine: React.FC<BrowserSpeechEngineProps> = ({
  text,
  onSpeakingChange,
}) => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    getBrowserVoices().then((loadedVoices) => {
      setVoices(loadedVoices);
      if (loadedVoices.length > 0) {
        // Prefer an English voice by default
        const defaultVoice =
          loadedVoices.find((v) => v.lang.startsWith('en') && v.default) ||
          loadedVoices.find((v) => v.lang.startsWith('en')) ||
          loadedVoices[0];
        setSelectedVoiceURI(defaultVoice.voiceURI);
      }
    });

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = () => {
    if (!('speechSynthesis' in window) || !text.trim()) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (chosenVoice) utterance.voice = chosenVoice;

    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      onSpeakingChange(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      onSpeakingChange(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      onSpeakingChange(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const handlePauseResume = () => {
    if (!('speechSynthesis' in window)) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsSpeaking(true);
      onSpeakingChange(true);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
      onSpeakingChange(false);
    }
  };

  const handleStop = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
    onSpeakingChange(false);
  };

  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-cyan-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Browser Local Speech Engine (Zero Latency)
          </h4>
        </div>
        <span className="text-[11px] text-slate-500 font-mono">
          {voices.length} system voices found
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Voice Selector */}
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Local Browser Voice</label>
          <select
            value={selectedVoiceURI}
            onChange={(e) => setSelectedVoiceURI(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          >
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </div>

        {/* Rate, Pitch & Volume Sliders */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <div className="flex justify-between text-[10px] text-slate-400 mb-1">
              <span>Rate</span>
              <span>{rate}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded cursor-pointer accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-[10px] text-slate-400 mb-1">
              <span>Pitch</span>
              <span>{pitch}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.1}
              value={pitch}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded cursor-pointer accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-[10px] text-slate-400 mb-1">
              <span>Volume</span>
              <span>{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded cursor-pointer accent-cyan-400"
            />
          </div>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
        <span className="text-[11px] text-slate-400">
          Runs 100% locally on your machine via Web Speech API.
        </span>

        <div className="flex items-center gap-2">
          {isSpeaking && (
            <button
              onClick={handlePauseResume}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
            >
              {isPaused ? 'Resume' : 'Pause'}
            </button>
          )}

          {isSpeaking && (
            <button
              onClick={handleStop}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-xs font-medium transition"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          )}

          <button
            onClick={handleSpeak}
            disabled={!text.trim()}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-semibold shadow-md transition disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Speak with Browser</span>
          </button>
        </div>
      </div>
    </div>
  );
};
