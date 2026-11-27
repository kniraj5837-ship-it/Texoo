import React, { useState } from 'react';
import { GEMINI_VOICES } from '../data/voices';
import { VoiceName, VoiceProfile } from '../types';
import { Volume2, CheckCircle2, User, Sparkles } from 'lucide-react';

interface VoiceCardSelectorProps {
  selectedVoice: VoiceName;
  onSelectVoice: (voice: VoiceName) => void;
  onAuditionVoice?: (voice: VoiceProfile) => void;
  isAuditioning?: boolean;
}

export const VoiceCardSelector: React.FC<VoiceCardSelectorProps> = ({
  selectedVoice,
  onSelectVoice,
  onAuditionVoice,
  isAuditioning = false,
}) => {
  const [filterGender, setFilterGender] = useState<'All' | 'Female' | 'Male' | 'Neutral'>('All');

  const filteredVoices = GEMINI_VOICES.filter((v) => {
    if (filterGender === 'All') return true;
    return v.gender === filterGender;
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
          <span>Select AI Voice Persona</span>
        </label>

        {/* Gender Filter Chips */}
        <div className="flex items-center gap-1 bg-slate-900/80 p-0.5 rounded-lg border border-slate-800 text-[11px]">
          {(['All', 'Female', 'Male', 'Neutral'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setFilterGender(filter)}
              className={`px-2 py-0.5 rounded-md transition ${
                filterGender === filter
                  ? 'bg-violet-600 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Voice Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {filteredVoices.map((voice) => {
          const isSelected = selectedVoice === voice.id;

          return (
            <div
              key={voice.id}
              onClick={() => onSelectVoice(voice.id)}
              className={`group relative flex flex-col justify-between rounded-xl p-3.5 cursor-pointer border transition-all text-left ${
                isSelected
                  ? 'bg-gradient-to-b from-violet-950/60 to-slate-900/90 border-violet-500/80 shadow-lg shadow-violet-950/50 ring-1 ring-violet-500/50'
                  : 'bg-slate-900/60 hover:bg-slate-900/90 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div>
                {/* Header: Avatar Pill + Gender Tag */}
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <div
                      className={`h-8 w-8 rounded-lg bg-gradient-to-tr ${voice.avatarColor} flex items-center justify-center font-bold text-white shadow-md text-xs`}
                    >
                      {voice.name[0]}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-100 group-hover:text-violet-300 transition-colors">
                        {voice.name}
                      </h4>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <User className="h-2.5 w-2.5" /> {voice.gender}
                      </span>
                    </div>
                  </div>

                  {isSelected ? (
                    <CheckCircle2 className="h-4 w-4 text-violet-400" />
                  ) : null}
                </div>

                {/* Tone badge */}
                <div className="mb-2">
                  <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-800 text-violet-300 border border-slate-700/60">
                    {voice.tone}
                  </span>
                </div>

                {/* Short Description */}
                <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                  {voice.description}
                </p>
              </div>

              {/* Bottom Tags & Audition Preview */}
              <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 truncate max-w-[90px]">
                  {voice.recommendedFor[0]}
                </span>

                {onAuditionVoice && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAuditionVoice(voice);
                    }}
                    title={`Audition sample for ${voice.name}`}
                    className="p-1 rounded-lg bg-slate-800 hover:bg-violet-600/30 text-slate-400 hover:text-violet-300 transition"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
