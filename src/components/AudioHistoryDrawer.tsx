import React from 'react';
import { AudioGenerationItem } from '../types';
import {
  History,
  Play,
  Download,
  Trash2,
  Calendar,
  Sparkles,
  Users,
  Copy,
  Check,
  Music
} from 'lucide-react';
import { downloadAudioFile } from '../utils/audio';

interface AudioHistoryDrawerProps {
  history: AudioGenerationItem[];
  onSelectTrack: (item: AudioGenerationItem) => void;
  onDeleteTrack: (id: string) => void;
  onClearHistory: () => void;
  activeTrackId?: string;
}

export const AudioHistoryDrawer: React.FC<AudioHistoryDrawerProps> = ({
  history,
  onSelectTrack,
  onDeleteTrack,
  onClearHistory,
  activeTrackId,
}) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const copyText = (item: AudioGenerationItem) => {
    navigator.clipboard.writeText(item.text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  if (history.length === 0) {
    return (
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-8 text-center">
        <div className="h-12 w-12 rounded-2xl bg-slate-800/80 text-slate-500 mx-auto flex items-center justify-center mb-3">
          <History className="h-6 w-6" />
        </div>
        <h4 className="text-sm font-semibold text-slate-300">No Audio Generations Yet</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
          Synthesize speech in the Studio Editor or Dialogue Studio to build your library of downloadable audio clips.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-violet-400" />
          <h3 className="text-sm font-bold text-slate-200">
            Audio Clip Library ({history.length})
          </h3>
        </div>

        <button
          onClick={onClearHistory}
          className="text-xs text-slate-500 hover:text-rose-400 transition"
        >
          Clear Library
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {history.map((item) => {
          const isActive = activeTrackId === item.id;
          const dateStr = new Date(item.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-4 border transition-all ${
                isActive
                  ? 'bg-violet-950/40 border-violet-500/80 shadow-lg ring-1 ring-violet-500/30'
                  : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-100 truncate">
                      {item.title || 'Audio Clip'}
                    </span>
                    {item.isDialogue ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                        <Users className="h-2.5 w-2.5" /> Dialogue
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-violet-500/20 text-violet-300 border border-violet-500/30 flex items-center gap-1">
                        <Sparkles className="h-2.5 w-2.5" /> {item.voiceName}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <Calendar className="h-3 w-3" /> {dateStr} • {item.engine === 'gemini' ? 'Gemini 3.8 Neural' : 'Web Speech'}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => copyText(item)}
                    title="Copy text to clipboard"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    onClick={() => {
                      if (item.audioBase64) {
                        downloadAudioFile(item.audioBase64, `${item.voiceName}_${item.title}.wav`, true);
                      } else if (item.audioUrl) {
                        downloadAudioFile(item.audioUrl, `${item.voiceName}_${item.title}.wav`, false);
                      }
                    }}
                    title="Download WAV file"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-slate-800 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>

                  <button
                    onClick={() => onDeleteTrack(item.id)}
                    title="Delete clip"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Text Snippet */}
              <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 font-sans">
                {item.text}
              </p>

              {/* Bottom Play Action */}
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-mono">
                  {item.duration ? `${item.duration}s` : 'WAV Audio'}
                </span>

                <button
                  onClick={() => onSelectTrack(item)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-600/30 hover:bg-violet-600 text-violet-200 hover:text-white text-xs font-medium border border-violet-500/40 transition"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{isActive ? 'Active in Player' : 'Play Clip'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
