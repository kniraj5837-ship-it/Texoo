import React, { useState } from 'react';
import { STYLE_PRESETS } from '../data/voices';
import { SpeechStylePreset } from '../types';
import { Sliders, Sparkles, Wand2 } from 'lucide-react';

interface StylePresetSelectorProps {
  customStyle: string;
  onStyleChange: (style: string) => void;
}

export const StylePresetSelector: React.FC<StylePresetSelectorProps> = ({
  customStyle,
  onStyleChange,
}) => {
  const [isCustomMode, setIsCustomMode] = useState(false);

  const selectedPreset = STYLE_PRESETS.find(
    (p) => p.promptStyle.toLowerCase() === customStyle.toLowerCase()
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Sliders className="h-3.5 w-3.5 text-violet-400" />
          <span>Speech Delivery Style</span>
        </label>

        <button
          type="button"
          onClick={() => setIsCustomMode(!isCustomMode)}
          className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1 font-medium transition"
        >
          <Wand2 className="h-3 w-3" />
          <span>{isCustomMode ? 'Use Presets' : 'Custom Prompt Directive'}</span>
        </button>
      </div>

      {isCustomMode ? (
        <div className="relative">
          <input
            type="text"
            value={customStyle}
            onChange={(e) => onStyleChange(e.target.value)}
            placeholder="e.g. Sarcastic late-night host, or gentle kindergarten teacher with playful laughter"
            className="w-full rounded-xl bg-slate-900/90 border border-violet-500/50 px-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 shadow-inner"
          />
          <span className="absolute right-3 top-2.5 text-[10px] text-violet-400 flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Direct Style Metadata
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {STYLE_PRESETS.map((preset: SpeechStylePreset) => {
            const isSelected = selectedPreset?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onStyleChange(preset.promptStyle)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  isSelected
                    ? 'bg-violet-600/30 text-violet-200 border-violet-500 shadow-sm shadow-violet-950'
                    : 'bg-slate-900/60 hover:bg-slate-900 text-slate-400 hover:text-slate-200 border-slate-800'
                }`}
              >
                <span>{preset.name}</span>
              </button>
            );
          })}

          {/* None / Default button */}
          <button
            type="button"
            onClick={() => onStyleChange('')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
              !customStyle
                ? 'bg-slate-800 text-slate-200 border-slate-600'
                : 'bg-slate-900/40 text-slate-500 border-slate-800 hover:text-slate-300'
            }`}
          >
            Standard Default
          </button>
        </div>
      )}
    </div>
  );
};
