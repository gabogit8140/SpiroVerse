import React from 'react';
import { STUDIO_PRESETS, StudioPreset } from '../../utils/presets';
import { Sparkles } from 'lucide-react';

interface PresetGalleryProps {
  onApplyPreset: (preset: StudioPreset) => void;
}

export const PresetGallery: React.FC<PresetGalleryProps> = ({ onApplyPreset }) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <Sparkles size={13} className="text-amber-400" /> Quick Presets
      </div>
      <div className="grid grid-cols-2 gap-2">
        {STUDIO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onApplyPreset(preset)}
            className="group text-left bg-slate-800/60 hover:bg-slate-800 border border-slate-700/70 hover:border-slate-500 rounded-xl p-2.5 transition-all overflow-hidden relative"
          >
            <div className={`h-1 w-full rounded-full bg-gradient-to-r ${preset.accent} mb-2 opacity-85 group-hover:opacity-100`} />
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className="text-xs font-semibold text-white truncate">{preset.name}</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-snug line-clamp-2">{preset.tagline}</p>
          </button>
        ))}
      </div>
    </div>
  );
};
