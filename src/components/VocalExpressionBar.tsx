import React from 'react';
import { Sparkles, Smile, Wind, HelpCircle, MessageSquare } from 'lucide-react';

interface VocalExpressionBarProps {
  onInsertTag: (tag: string) => void;
}

export const VocalExpressionBar: React.FC<VocalExpressionBarProps> = ({ onInsertTag }) => {
  const expressions = [
    { tag: '<breath>', label: 'Breath <breath>', icon: Wind, tip: 'Natural breath intake' },
    { tag: '<laugh>', label: 'Laughter <laugh>', icon: Smile, tip: 'Subtle realistic chuckle/laugh' },
    { tag: '<gasp>', label: 'Gasp <gasp>', icon: Sparkles, tip: 'Sudden gasp of surprise or realization' },
    { tag: '|yeah|', label: 'Backchannel |yeah|', icon: MessageSquare, tip: 'Conversational agreement backchannel' },
    { tag: '|mhm|', label: 'Backchannel |mhm|', icon: MessageSquare, tip: 'Thoughtful agreement backchannel' },
    { tag: '... ', label: 'Pause (...)', icon: HelpCircle, tip: 'Cadence pause' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5 py-1.5 px-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs">
      <span className="text-[11px] font-semibold text-violet-400 flex items-center gap-1 mr-1">
        <Sparkles className="h-3 w-3" /> Vocal Bursts:
      </span>
      {expressions.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.tag}
            type="button"
            onClick={() => onInsertTag(item.tag)}
            title={`${item.tip} (Click to insert at cursor)`}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-violet-900/40 border border-slate-800 hover:border-violet-500/50 text-slate-300 hover:text-violet-200 transition text-[11px] font-mono group"
          >
            <Icon className="h-2.5 w-2.5 text-slate-400 group-hover:text-violet-400" />
            <span>{item.tag}</span>
          </button>
        );
      })}
    </div>
  );
};
