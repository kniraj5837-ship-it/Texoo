import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Sparkles,
  Users,
  History,
  FileText,
  Upload,
  Copy,
  Trash2,
  Wand2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Volume2,
  Keyboard,
  Globe,
  Headphones,
  Sliders,
  Clock,
  RotateCcw,
  X,
  Zap
} from 'lucide-react';
import { VoiceName, AudioGenerationItem, ScriptTemplate } from './types';
import { GEMINI_VOICES, SCRIPT_TEMPLATES } from './data/voices';
import { VoiceCardSelector } from './components/VoiceCardSelector';
import { VocalExpressionBar } from './components/VocalExpressionBar';
import { StylePresetSelector } from './components/StylePresetSelector';
import { AudioVisualizer } from './components/AudioVisualizer';
import { DialogueStudio } from './components/DialogueStudio';
import { ScriptEnhanceModal } from './components/ScriptEnhanceModal';
import { AudioHistoryDrawer } from './components/AudioHistoryDrawer';
import { BrowserSpeechEngine } from './components/BrowserSpeechEngine';
import { estimateSpeechDuration } from './utils/audio';

type TabType = 'studio' | 'dialogue' | 'browser' | 'library';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('studio');
  const [text, setText] = useState<string>(
    "Welcome to VoxStudio! <breath> Experience studio-grade neural text-to-speech with natural breathing, expressive cadence, and dual-speaker dialogue. You can even add subtle laughter <laugh> or backchannels like |yeah| to craft ultra-realistic audio tracks."
  );
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>('Kore');
  const [customStyle, setCustomStyle] = useState<string>(
    'Natural, friendly, and conversational cadence with realistic everyday inflections'
  );
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active audio track for player
  const [activeAudio, setActiveAudio] = useState<{
    url: string | null;
    base64?: string;
    title: string;
    voiceName: string;
    duration?: number;
  }>({
    url: null,
    title: 'Ready to generate',
    voiceName: 'Kore',
  });

  const [isBrowserSpeaking, setIsBrowserSpeaking] = useState(false);
  const [isEnhanceModalOpen, setIsEnhanceModalOpen] = useState(false);
  const [history, setHistory] = useState<AudioGenerationItem[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('custom');
  const [copySuccess, setCopySuccess] = useState(false);

  // Free-tier rate-limit management
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    active: boolean;
    secondsRemaining: number;
    message: string;
  } | null>(null);

  // Model preference: High-efficiency (gemini-3.8-flash-lite-tts) or Flagship (gemini-3.8-flash-tts)
  const [preferredModel, setPreferredModel] = useState<
    'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts'
  >('gemini-3.8-flash-lite-tts');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Countdown timer for quota cooldown
  useEffect(() => {
    if (!rateLimitInfo || rateLimitInfo.secondsRemaining <= 0) return;
    const timer = setInterval(() => {
      setRateLimitInfo((prev) => {
        if (!prev) return null;
        if (prev.secondsRemaining <= 1) {
          return { ...prev, secondsRemaining: 0, active: false };
        }
        return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [rateLimitInfo?.secondsRemaining]);

  // Load history from localStorage on initial render
  useEffect(() => {
    try {
      const stored = localStorage.getItem('voxstudio_history');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setHistory(parsed);
          if (parsed.length > 0) {
            const first = parsed[0];
            setActiveAudio({
              url: first.audioUrl || (first.audioBase64 ? `data:audio/wav;base64,${first.audioBase64}` : null),
              base64: first.audioBase64,
              title: first.title,
              voiceName: first.voiceName,
              duration: first.duration,
            });
          }
        }
      }
    } catch (e) {
      console.warn('Could not load history from localStorage', e);
    }
  }, []);

  // Save history to localStorage
  const saveToHistory = (item: AudioGenerationItem) => {
    setHistory((prev) => {
      // Keep most recent 20 generations to prevent storage blowup
      const updated = [item, ...prev.slice(0, 19)];
      try {
        localStorage.setItem('voxstudio_history', JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage quota limit hit', e);
      }
      return updated;
    });
  };

  // Insertion helper for vocal tags (<laugh>, <breath>, etc.)
  const handleInsertTag = (tag: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setText((prev) => `${prev} ${tag}`);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newText = text.substring(0, start) + tag + text.substring(end);
    setText(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    }, 50);
  };

  // Instant local browser speech (zero quota, offline capable)
  const speakWithBrowserNow = (textToSpeak: string) => {
    if (!('speechSynthesis' in window) || !textToSpeak.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onstart = () => setIsBrowserSpeaking(true);
    utterance.onend = () => setIsBrowserSpeaking(false);
    utterance.onerror = () => setIsBrowserSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setActiveAudio({
      url: null,
      title: `${textToSpeak.slice(0, 32)}... (Browser Voice)`,
      voiceName: 'Browser System',
      duration: Math.max(1, Math.round(textToSpeak.split(/\s+/).length / 2.5)),
    });
  };

  // Generate single-speaker speech
  const handleGenerateSpeech = async () => {
    if (!text.trim()) {
      setErrorMessage('Please enter some text in the script editor.');
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          voiceName: selectedVoice,
          style: customStyle,
          model: preferredModel,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 || data.isRateLimit) {
          const waitTime = data.retryDelaySeconds || 10;
          setRateLimitInfo({
            active: true,
            secondsRemaining: waitTime,
            message:
              data.error ||
              `Gemini Free Tier rate limit reached. Cooldown in progress (${waitTime}s).`,
          });
          setErrorMessage(null);
          return;
        }
        throw new Error(data.error || 'Server failed to generate speech.');
      }

      setRateLimitInfo(null);

      const audioUrl = `data:${data.mimeType};base64,${data.audioBase64}`;
      const title = text.trim().slice(0, 32).replace(/\n/g, ' ') + '...';

      const historyItem: AudioGenerationItem = {
        id: `gen-${Date.now()}`,
        title,
        text: text.trim(),
        voiceName: selectedVoice,
        style: customStyle,
        engine: 'gemini',
        timestamp: Date.now(),
        audioUrl,
        audioBase64: data.audioBase64,
        mimeType: data.mimeType,
        duration: data.durationEstimated,
      };

      saveToHistory(historyItem);

      setActiveAudio({
        url: audioUrl,
        base64: data.audioBase64,
        title,
        voiceName: selectedVoice,
        duration: data.durationEstimated,
      });
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err?.message || 'Error generating audio. Please check server logs.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate dialogue screenplay
  const handleGenerateDialogue = async (
    turns: any[],
    speaker1: { name: string; voiceName: VoiceName },
    speaker2: { name: string; voiceName: VoiceName }
  ) => {
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/tts/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          turns,
          speaker1,
          speaker2,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 || data.isRateLimit) {
          const waitTime = data.retryDelaySeconds || 10;
          setRateLimitInfo({
            active: true,
            secondsRemaining: waitTime,
            message:
              data.error ||
              `Gemini Free Tier rate limit reached for dialogue (${waitTime}s cooldown).`,
          });
          setErrorMessage(null);
          return;
        }
        throw new Error(data.error || 'Dialogue synthesis failed.');
      }

      setRateLimitInfo(null);

      const audioUrl = `data:${data.mimeType};base64,${data.audioBase64}`;
      const title = `Dialogue: ${speaker1.name} & ${speaker2.name} (${turns.length} lines)`;

      const fullScript = turns
        .map((t) => `${t.speaker}: ${t.text}`)
        .join('\n');

      const historyItem: AudioGenerationItem = {
        id: `dialogue-${Date.now()}`,
        title,
        text: fullScript,
        voiceName: `${speaker1.voiceName} & ${speaker2.voiceName}`,
        engine: 'gemini',
        timestamp: Date.now(),
        audioUrl,
        audioBase64: data.audioBase64,
        mimeType: data.mimeType,
        isDialogue: true,
        dialogueSpeakers: {
          speaker1,
          speaker2,
        },
      };

      saveToHistory(historyItem);

      setActiveAudio({
        url: audioUrl,
        base64: data.audioBase64,
        title,
        voiceName: `${speaker1.name} & ${speaker2.name}`,
      });
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err?.message || 'Failed to synthesize dialogue audio.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Audition voice preview sample
  const handleAuditionVoice = (voice: any) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(voice.previewSampleText);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Template select handler
  const handleApplyTemplate = (template: ScriptTemplate) => {
    setText(template.text);
    setSelectedVoice(template.defaultVoice);
    if (template.defaultStyle) {
      setCustomStyle(template.defaultStyle);
    }
    setSelectedTemplate(template.id);
  };

  // File upload handler (.txt or .md)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 1500);
  };

  const durationEst = estimateSpeechDuration(text);

  return (
    <div className="min-h-screen bg-[#07080d] text-slate-100 flex flex-col selection:bg-violet-600 selection:text-white">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".txt,.md,.json"
        className="hidden"
      />

      {/* Top Navigation & Brand Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-violet-600/30">
              <Mic className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white">
                  VoxStudio <span className="text-violet-400">AI</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  v3.8 Neural
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Professional Voiceover, Screenplay Dialogue & Studio Synthesis
              </p>
            </div>
          </div>

          {/* Studio Navigation Tabs */}
          <nav className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setActiveTab('studio')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === 'studio'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              <span>Voice Studio</span>
            </button>

            <button
              onClick={() => setActiveTab('dialogue')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === 'dialogue'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Dialogue & Screenplay</span>
            </button>

            <button
              onClick={() => setActiveTab('browser')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === 'browser'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Web Speech</span>
            </button>

            <button
              onClick={() => setActiveTab('library')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition relative ${
                activeTab === 'library'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Library</span>
              {history.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-violet-300 font-mono">
                  {history.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Studio Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Sticky Active Master Audio Visualizer & Player */}
        <section aria-label="Master Audio Player">
          <AudioVisualizer
            audioUrl={activeAudio.url}
            audioBase64={activeAudio.base64}
            title={activeAudio.title}
            voiceName={activeAudio.voiceName}
            isBrowserSpeaking={isBrowserSpeaking}
          />
        </section>

        {/* Rate Limit Banner with Live Countdown & Instant Fallback */}
        {rateLimitInfo && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/60 border border-amber-500/50 text-amber-200 text-xs shadow-xl animate-in fade-in gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shrink-0">
                <Clock className={`h-5 w-5 ${rateLimitInfo.secondsRemaining > 0 ? 'animate-pulse' : ''}`} />
              </div>
              <div>
                <div className="font-bold text-amber-300 text-sm flex items-center gap-2">
                  <span>Gemini Free Tier Quota Limit Reached</span>
                  {rateLimitInfo.secondsRemaining > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-200 text-[11px] font-mono font-bold animate-pulse">
                      Cooldown: {rateLimitInfo.secondsRemaining}s
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-300 text-[11px] font-mono">
                      Cooldown Finished • Ready to Retry
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-amber-200/80 mt-1 max-w-xl leading-relaxed">
                  The free tier quota limit was reached. You can play your script immediately with the local browser engine (zero quota, instant playback), or retry once the cooldown finishes.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => speakWithBrowserNow(text)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-md transition hover:scale-105 active:scale-95"
              >
                <Volume2 className="h-4 w-4" />
                <span>Play Local Browser Voice</span>
              </button>

              <button
                type="button"
                onClick={handleGenerateSpeech}
                disabled={rateLimitInfo.secondsRemaining > 0 || isGenerating}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-md transition disabled:opacity-40 disabled:hover:scale-100"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{rateLimitInfo.secondsRemaining > 0 ? `Wait ${rateLimitInfo.secondsRemaining}s` : 'Retry Now'}</span>
              </button>

              <button
                type="button"
                onClick={() => setRateLimitInfo(null)}
                className="p-1.5 rounded-xl text-amber-400 hover:text-white hover:bg-amber-900/40 transition"
                title="Dismiss banner"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Global Error Notification */}
        {errorMessage && (
          <div className="flex items-center justify-between p-4 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs shadow-lg animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakWithBrowserNow(text)}
                className="px-2.5 py-1 rounded-lg bg-rose-900/60 hover:bg-rose-900 text-rose-200 text-xs font-medium border border-rose-500/40 transition"
              >
                Play with Browser
              </button>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-rose-400 hover:text-rose-100 font-semibold text-xs ml-1"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: Main Single-Speaker Voice Studio */}
        {activeTab === 'studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Script Editor & Controls (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              {/* Script Templates Quick Bar */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                <span className="text-slate-500 text-[11px] font-semibold uppercase tracking-wider shrink-0 flex items-center gap-1">
                  <FileText className="h-3 w-3 text-violet-400" /> Presets:
                </span>
                {SCRIPT_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.id}
                    onClick={() => handleApplyTemplate(tmpl)}
                    className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                      selectedTemplate === tmpl.id
                        ? 'bg-violet-600/30 text-violet-200 border-violet-500'
                        : 'bg-slate-900/60 hover:bg-slate-900 text-slate-400 hover:text-slate-200 border-slate-800'
                    }`}
                  >
                    {tmpl.title}
                  </button>
                ))}
              </div>

              {/* Script Editor Box */}
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl space-y-3">
                {/* Editor Top Bar: Title, Duration, Utilities */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                      Voiceover Script
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      ~{durationEst.minutes > 0 ? `${durationEst.minutes}m ` : ''}
                      {durationEst.seconds}s read time
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {/* AI Polish Button */}
                    <button
                      onClick={() => setIsEnhanceModalOpen(true)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-violet-600/20 to-indigo-600/20 hover:from-violet-600/30 hover:to-indigo-600/30 border border-violet-500/30 text-violet-300 text-xs font-medium transition"
                      title="AI Script Assistant"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>AI Script Polish</span>
                    </button>

                    {/* Upload File */}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      title="Import .txt or .md script"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                    >
                      <Upload className="h-4 w-4" />
                    </button>

                    {/* Copy Text */}
                    <button
                      onClick={handleCopyText}
                      title="Copy script"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                    >
                      {copySuccess ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>

                    {/* Clear Text */}
                    <button
                      onClick={() => setText('')}
                      title="Clear editor"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Engine Selector: High Efficiency vs Flagship */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 px-3 py-1.5 rounded-xl border border-slate-800/80 text-xs">
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <Zap className="h-3 w-3 text-amber-400" /> Speech Engine Model:
                  </span>

                  <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPreferredModel('gemini-3.8-flash-lite-tts')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition flex items-center gap-1 ${
                        preferredModel === 'gemini-3.8-flash-lite-tts'
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Zap className="h-3 w-3 text-amber-300" />
                      <span>High Efficiency (Higher Quota)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreferredModel('gemini-3.8-flash-tts')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition flex items-center gap-1 ${
                        preferredModel === 'gemini-3.8-flash-tts'
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Sparkles className="h-3 w-3 text-pink-300" />
                      <span>Studio Flagship</span>
                    </button>
                  </div>
                </div>

                {/* Vocal Burst Helpers */}
                <VocalExpressionBar onInsertTag={handleInsertTag} />

                {/* Textarea */}
                <div className="relative">
                  <textarea
                    ref={textareaRef}
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      setSelectedTemplate('custom');
                    }}
                    placeholder="Type or paste text to convert into natural speech..."
                    rows={8}
                    className="w-full rounded-xl bg-slate-950/90 border border-slate-800/80 p-3.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500/80 leading-relaxed font-sans shadow-inner resize-y"
                  />
                </div>

                {/* Bottom Counts & Generator CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono">
                    <span>{text.trim().split(/\s+/).filter(Boolean).length} words</span>
                    <span>•</span>
                    <span>{text.length} characters</span>
                  </div>

                  <button
                    onClick={handleGenerateSpeech}
                    disabled={isGenerating || !text.trim()}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-500 hover:from-violet-500 hover:to-indigo-400 text-white font-semibold text-xs shadow-lg shadow-violet-600/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                        <span>Synthesizing Studio Audio...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-amber-300" />
                        <span>Generate Speech Audio</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Voice Selection & Style Directives (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              {/* Voice Card Selector */}
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl">
                <VoiceCardSelector
                  selectedVoice={selectedVoice}
                  onSelectVoice={setSelectedVoice}
                  onAuditionVoice={handleAuditionVoice}
                />
              </div>

              {/* Style Presets and Directives */}
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 shadow-xl">
                <StylePresetSelector
                  customStyle={customStyle}
                  onStyleChange={setCustomStyle}
                />
              </div>

              {/* Tips & Keyboard shortcut card */}
              <div className="rounded-2xl bg-slate-950/60 border border-slate-800/80 p-4 text-xs text-slate-400 space-y-2">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Headphones className="h-3.5 w-3.5 text-violet-400" /> Studio Voice Tips
                </div>
                <p className="text-[11px] leading-relaxed">
                  • Use <span className="font-mono text-violet-300">&lt;breath&gt;</span> at sentence starts for natural human breathing.
                </p>
                <p className="text-[11px] leading-relaxed">
                  • Use <span className="font-mono text-violet-300">|yeah|</span> or <span className="font-mono text-violet-300">|mhm|</span> for conversational backchannel affirmations.
                </p>
                <p className="text-[11px] leading-relaxed">
                  • Generated audio outputs in pristine 24,000 Hz 16-bit WAV, ready for export and video editing.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Multi-Speaker Dialogue Studio */}
        {activeTab === 'dialogue' && (
          <DialogueStudio
            onGenerateDialogue={handleGenerateDialogue}
            isGenerating={isGenerating}
          />
        )}

        {/* TAB 3: Browser Local Speech Engine */}
        {activeTab === 'browser' && (
          <div className="space-y-4">
            <BrowserSpeechEngine
              text={text}
              onSpeakingChange={setIsBrowserSpeaking}
            />

            {/* Mirror script editor for convenience */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4">
              <label className="text-xs font-semibold text-slate-300 block mb-2">
                Current Text Input:
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                className="w-full bg-slate-950 rounded-xl border border-slate-800 p-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>
        )}

        {/* TAB 4: Audio Clip Library */}
        {activeTab === 'library' && (
          <AudioHistoryDrawer
            history={history}
            onSelectTrack={(item) => {
              setActiveAudio({
                url: item.audioUrl || (item.audioBase64 ? `data:${item.mimeType};base64,${item.audioBase64}` : null),
                base64: item.audioBase64,
                title: item.title,
                voiceName: item.voiceName,
                duration: item.duration,
              });
              if (!item.isDialogue) {
                setText(item.text);
              }
            }}
            onDeleteTrack={(id) => {
              const updated = history.filter((h) => h.id !== id);
              setHistory(updated);
              localStorage.setItem('voxstudio_history', JSON.stringify(updated));
            }}
            onClearHistory={() => {
              setHistory([]);
              localStorage.removeItem('voxstudio_history');
            }}
            activeTrackId={activeAudio.title}
          />
        )}
      </main>

      {/* Script Enhance AI Modal */}
      <ScriptEnhanceModal
        isOpen={isEnhanceModalOpen}
        onClose={() => setIsEnhanceModalOpen(false)}
        currentText={text}
        onApply={(enhancedText) => setText(enhancedText)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        VoxStudio AI • High-Fidelity Text-to-Speech & Voice Production Suite
      </footer>
    </div>
  );
}
