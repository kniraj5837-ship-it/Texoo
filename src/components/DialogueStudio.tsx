import React, { useState } from 'react';
import { DialogueTurn, VoiceName } from '../types';
import { GEMINI_VOICES } from '../data/voices';
import {
  Users,
  Plus,
  Trash2,
  Play,
  RotateCcw,
  Sparkles,
  ArrowRightLeft,
  Loader2,
  FileText
} from 'lucide-react';
import { VocalExpressionBar } from './VocalExpressionBar';

interface DialogueStudioProps {
  onGenerateDialogue: (
    turns: DialogueTurn[],
    speaker1: { name: string; voiceName: VoiceName },
    speaker2: { name: string; voiceName: VoiceName }
  ) => Promise<void>;
  isGenerating: boolean;
}

export const DialogueStudio: React.FC<DialogueStudioProps> = ({
  onGenerateDialogue,
  isGenerating,
}) => {
  const [speaker1, setSpeaker1] = useState<{ name: string; voiceName: VoiceName }>({
    name: 'Alex',
    voiceName: 'Puck',
  });

  const [speaker2, setSpeaker2] = useState<{ name: string; voiceName: VoiceName }>({
    name: 'Sam',
    voiceName: 'Kore',
  });

  const [turns, setTurns] = useState<DialogueTurn[]>([
    {
      id: 'turn-1',
      speaker: 'Alex',
      voiceName: 'Puck',
      text: "Welcome back to the studio! <breath> Today we are testing high-fidelity dual-speaker voice generation.",
      style: 'Enthusiastic podcast host',
    },
    {
      id: 'turn-2',
      speaker: 'Sam',
      voiceName: 'Kore',
      text: "That's right, |yeah| it's amazing how natural the backchanneling and timing feels now.",
      style: 'Curious, articulate co-host',
    },
    {
      id: 'turn-3',
      speaker: 'Alex',
      voiceName: 'Puck',
      text: "Exactly. Did you notice the subtle breath control before sentences? <laugh>",
      style: 'Playful and bright',
    },
    {
      id: 'turn-4',
      speaker: 'Sam',
      voiceName: 'Kore',
      text: "It makes multi-character audiobooks, interviews, and radio dramas sound completely alive.",
      style: 'Warm and thoughtful',
    },
  ]);

  const addTurn = (speakerName: string) => {
    const isSpk1 = speakerName.toLowerCase() === speaker1.name.toLowerCase();
    const newTurn: DialogueTurn = {
      id: `turn-${Date.now()}`,
      speaker: isSpk1 ? speaker1.name : speaker2.name,
      voiceName: isSpk1 ? speaker1.voiceName : speaker2.voiceName,
      text: '',
      style: '',
    };
    setTurns([...turns, newTurn]);
  };

  const removeTurn = (id: string) => {
    if (turns.length <= 1) return;
    setTurns(turns.filter((t) => t.id !== id));
  };

  const updateTurn = (id: string, field: keyof DialogueTurn, value: any) => {
    setTurns(
      turns.map((t) => {
        if (t.id === id) {
          return { ...t, [field]: value };
        }
        return t;
      })
    );
  };

  const switchSpeaker = (id: string) => {
    setTurns(
      turns.map((t) => {
        if (t.id === id) {
          const isSpk1 = t.speaker === speaker1.name;
          const newSpeaker = isSpk1 ? speaker2.name : speaker1.name;
          const newVoice = isSpk1 ? speaker2.voiceName : speaker1.voiceName;
          return {
            ...t,
            speaker: newSpeaker,
            voiceName: newVoice,
          };
        }
        return t;
      })
    );
  };

  const handleGenerate = () => {
    // Filter out empty turns
    const validTurns = turns.filter((t) => t.text.trim().length > 0);
    if (validTurns.length === 0) return;
    onGenerateDialogue(validTurns, speaker1, speaker2);
  };

  // Sample presets for quick testing
  const loadPreset = (type: 'tech' | 'mystery' | 'interview') => {
    if (type === 'tech') {
      setSpeaker1({ name: 'Alex', voiceName: 'Puck' });
      setSpeaker2({ name: 'Sam', voiceName: 'Kore' });
      setTurns([
        {
          id: '1',
          speaker: 'Alex',
          voiceName: 'Puck',
          text: "Welcome back! Today we are looking at next-gen speech neural models.",
          style: 'Energetic host',
        },
        {
          id: '2',
          speaker: 'Sam',
          voiceName: 'Kore',
          text: "Right, |yeah| the ability to blend laughter <laugh> and pauses into conversations is revolutionary.",
          style: 'Engaged expert',
        },
      ]);
    } else if (type === 'mystery') {
      setSpeaker1({ name: 'Detective', voiceName: 'Fenrir' });
      setSpeaker2({ name: 'Witness', voiceName: 'Zephyr' });
      setTurns([
        {
          id: '1',
          speaker: 'Detective',
          voiceName: 'Fenrir',
          text: "Where were you when the clock struck midnight at the harbor?",
          style: 'Suspenseful interrogation',
        },
        {
          id: '2',
          speaker: 'Witness',
          voiceName: 'Zephyr',
          text: "<gasp> I swear, I was inside the tavern! I heard the splash, but saw nothing.",
          style: 'Trembling nervous witness',
        },
      ]);
    } else {
      setSpeaker1({ name: 'Dr. Vance', voiceName: 'Charon' });
      setSpeaker2({ name: 'Host', voiceName: 'Kore' });
      setTurns([
        {
          id: '1',
          speaker: 'Host',
          voiceName: 'Kore',
          text: "Doctor Vance, welcome to Science Today. What caused this quantum breakthrough?",
          style: 'Professional interviewer',
        },
        {
          id: '2',
          speaker: 'Dr. Vance',
          voiceName: 'Charon',
          text: "Thank you Kore. <breath> It was an unexpected discovery in room-temperature crystal lattice stabilization.",
          style: 'Scholarly scientist',
        },
      ]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Speaker Configuration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Speaker 1 Card */}
        <div className="rounded-2xl bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-900/90 border border-amber-500/30 p-4 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Speaker 1
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Voice: {speaker1.voiceName}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Display Name</label>
              <input
                type="text"
                value={speaker1.name}
                onChange={(e) => setSpeaker1({ ...speaker1, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Assigned AI Voice</label>
              <select
                value={speaker1.voiceName}
                onChange={(e) =>
                  setSpeaker1({ ...speaker1, voiceName: e.target.value as VoiceName })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                {GEMINI_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.tone.split(',')[0]})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Speaker 2 Card */}
        <div className="rounded-2xl bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-900/90 border border-rose-500/30 p-4 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Speaker 2
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
              Voice: {speaker2.voiceName}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Display Name</label>
              <input
                type="text"
                value={speaker2.name}
                onChange={(e) => setSpeaker2({ ...speaker2, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Assigned AI Voice</label>
              <select
                value={speaker2.voiceName}
                onChange={(e) =>
                  setSpeaker2({ ...speaker2, voiceName: e.target.value as VoiceName })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
              >
                {GEMINI_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.tone.split(',')[0]})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Presets & Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/70 p-3 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium flex items-center gap-1">
            <FileText className="h-3.5 w-3.5 text-violet-400" /> Presets:
          </span>
          <button
            onClick={() => loadPreset('tech')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-[11px]"
          >
            Tech Podcast
          </button>
          <button
            onClick={() => loadPreset('mystery')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-[11px]"
          >
            Mystery Interrogation
          </button>
          <button
            onClick={() => loadPreset('interview')}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition text-[11px]"
          >
            Science Interview
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => addTurn(speaker1.name)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-medium border border-amber-500/40 transition"
          >
            <Plus className="h-3.5 w-3.5" /> Line for {speaker1.name}
          </button>
          <button
            onClick={() => addTurn(speaker2.name)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-medium border border-rose-500/40 transition"
          >
            <Plus className="h-3.5 w-3.5" /> Line for {speaker2.name}
          </button>
        </div>
      </div>

      {/* Screenplay Lines List */}
      <div className="space-y-3">
        {turns.map((turn, index) => {
          const isSpk1 = turn.speaker.toLowerCase() === speaker1.name.toLowerCase();
          const speakerColor = isSpk1 ? 'text-amber-400' : 'text-rose-400';
          const borderColor = isSpk1 ? 'border-amber-500/30' : 'border-rose-500/30';
          const bgGradient = isSpk1
            ? 'from-amber-950/20 to-slate-900/90'
            : 'from-rose-950/20 to-slate-900/90';

          return (
            <div
              key={turn.id}
              className={`rounded-2xl bg-gradient-to-r ${bgGradient} border ${borderColor} p-4 transition-all shadow-sm`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500 font-bold">
                    #{index + 1}
                  </span>
                  <span className={`text-sm font-bold ${speakerColor}`}>
                    {turn.speaker}
                  </span>
                  <button
                    onClick={() => switchSpeaker(turn.id)}
                    title="Switch to other speaker"
                    className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 transition"
                  >
                    <ArrowRightLeft className="h-2.5 w-2.5" /> Switch
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Style hint input */}
                  <input
                    type="text"
                    placeholder="Style hint (e.g. Enthusiastic, Whispering)"
                    value={turn.style || ''}
                    onChange={(e) => updateTurn(turn.id, 'style', e.target.value)}
                    className="w-48 bg-slate-950/80 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500"
                  />

                  {turns.length > 1 && (
                    <button
                      onClick={() => removeTurn(turn.id)}
                      className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
                      title="Delete Line"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Dialogue text input */}
              <textarea
                value={turn.text}
                onChange={(e) => updateTurn(turn.id, 'text', e.target.value)}
                placeholder={`What does ${turn.speaker} say? Use <laugh>, <breath>, or |yeah| for natural vocal burst gestures.`}
                rows={2}
                className="w-full bg-slate-950/90 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-violet-500 leading-relaxed font-sans"
              />
            </div>
          );
        })}
      </div>

      {/* Synthesis Action Bar */}
      <div className="flex items-center justify-between p-4 bg-slate-900/90 rounded-2xl border border-slate-800 shadow-2xl">
        <div className="text-xs text-slate-400">
          <span className="font-semibold text-slate-200">
            {turns.length} dialogue lines
          </span>{' '}
          • Synthesized using <span className="text-violet-400 font-mono">gemini-3.8-flash-tts</span> Dual-Speaker Engine
        </div>

        <button
          onClick={handleGenerate}
          disabled={isGenerating || turns.every((t) => !t.text.trim())}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-violet-600/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-white" />
              <span>Generating Dialogue WAV...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>Generate Dual-Speaker Audio</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
