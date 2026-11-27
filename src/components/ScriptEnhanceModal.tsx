import React, { useState } from 'react';
import {
  Wand2,
  Sparkles,
  Languages,
  CheckCircle2,
  X,
  Loader2,
  Flame,
  FileCheck2
} from 'lucide-react';

interface ScriptEnhanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentText: string;
  onApply: (enhancedText: string) => void;
}

export const ScriptEnhanceModal: React.FC<ScriptEnhanceModalProps> = ({
  isOpen,
  onClose,
  currentText,
  onApply,
}) => {
  const [selectedMode, setSelectedMode] = useState<
    'natural_speech' | 'clarity_cleanup' | 'podcast_dialogue' | 'translate'
  >('natural_speech');
  const [targetLanguage, setTargetLanguage] = useState('Spanish');
  const [isLoading, setIsLoading] = useState(false);
  const [enhancedResult, setEnhancedResult] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleEnhance = async () => {
    if (!currentText.trim()) return;
    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/tts/enhance-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: currentText,
          mode: selectedMode,
          language: targetLanguage,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to enhance text.');
      }

      setEnhancedResult(data.result);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error communicating with script assistant.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = () => {
    if (enhancedResult) {
      onApply(enhancedResult);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 text-slate-100 space-y-5">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30 flex items-center justify-center">
            <Wand2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">AI Script Coach & Enhancer</h3>
            <p className="text-xs text-slate-400">
              Optimize text pacing, insert natural vocal bursts, or translate for spoken delivery
            </p>
          </div>
        </div>

        {/* Action Selection Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            onClick={() => {
              setSelectedMode('natural_speech');
              setEnhancedResult('');
            }}
            className={`p-3 rounded-xl border text-left text-xs transition ${
              selectedMode === 'natural_speech'
                ? 'bg-violet-950/60 border-violet-500 text-violet-200 font-semibold shadow-md'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <Flame className="h-4 w-4 mb-1 text-amber-400" />
            <div className="font-medium">Natural Speech</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Adds breath & bursts</div>
          </button>

          <button
            onClick={() => {
              setSelectedMode('clarity_cleanup');
              setEnhancedResult('');
            }}
            className={`p-3 rounded-xl border text-left text-xs transition ${
              selectedMode === 'clarity_cleanup'
                ? 'bg-violet-950/60 border-violet-500 text-violet-200 font-semibold shadow-md'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <FileCheck2 className="h-4 w-4 mb-1 text-cyan-400" />
            <div className="font-medium">Speech Polish</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Expands numbers & acronyms</div>
          </button>

          <button
            onClick={() => {
              setSelectedMode('podcast_dialogue');
              setEnhancedResult('');
            }}
            className={`p-3 rounded-xl border text-left text-xs transition ${
              selectedMode === 'podcast_dialogue'
                ? 'bg-violet-950/60 border-violet-500 text-violet-200 font-semibold shadow-md'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <Sparkles className="h-4 w-4 mb-1 text-pink-400" />
            <div className="font-medium">Podcast Dialogue</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Alex & Sam conversation</div>
          </button>

          <button
            onClick={() => {
              setSelectedMode('translate');
              setEnhancedResult('');
            }}
            className={`p-3 rounded-xl border text-left text-xs transition ${
              selectedMode === 'translate'
                ? 'bg-violet-950/60 border-violet-500 text-violet-200 font-semibold shadow-md'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <Languages className="h-4 w-4 mb-1 text-emerald-400" />
            <div className="font-medium">Spoken Translate</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Optimized for voice</div>
          </button>
        </div>

        {/* Translation Language Selector if mode is translate */}
        {selectedMode === 'translate' && (
          <div className="flex items-center gap-3 bg-slate-950/80 p-3 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-300 font-medium">Target Language:</span>
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-violet-500"
            >
              <option value="Spanish">Spanish (Español)</option>
              <option value="French">French (Français)</option>
              <option value="German">German (Deutsch)</option>
              <option value="Italian">Italian (Italiano)</option>
              <option value="Japanese">Japanese (日本語)</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
              <option value="Portuguese">Portuguese (Português)</option>
              <option value="Chinese">Chinese (Mandarin / 普通话)</option>
            </select>
          </div>
        )}

        {/* Text Preview / Result View */}
        <div className="space-y-3">
          {enhancedResult ? (
            <div>
              <div className="flex items-center justify-between text-xs text-emerald-400 font-semibold mb-1">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Enhanced Spoken Script Ready:
                </span>
                <button
                  onClick={() => setEnhancedResult('')}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Regenerate
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-wrap">
                {enhancedResult}
              </div>
            </div>
          ) : (
            <div>
              <div className="text-xs text-slate-400 mb-1">Current Script Input:</div>
              <div className="max-h-36 overflow-y-auto rounded-xl bg-slate-950/70 border border-slate-800/80 p-3 text-xs text-slate-400 leading-relaxed line-clamp-4">
                {currentText || 'No text in editor yet. Enter some text in the studio first.'}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/50 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            {!enhancedResult ? (
              <button
                onClick={handleEnhance}
                disabled={isLoading || !currentText.trim()}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs shadow-md transition disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Analyzing & Polishing...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Enhance Script</span>
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={handleApply}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md transition"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Apply to Studio Editor</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
