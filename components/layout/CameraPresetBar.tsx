import React from 'react';
import { CameraPreset } from '../../types';
import { Compass } from 'lucide-react';

interface CameraPresetBarProps {
  activePreset: CameraPreset;
  onSelectPreset: (preset: CameraPreset) => void;
}

const PRESET_BUTTONS: {
  preset: CameraPreset;
  label: string;
  shortcut: string;
  dotColor?: string;
}[] = [
  { preset: CameraPreset.Hero, label: '3/4 Hero', shortcut: '1' },
  { preset: CameraPreset.BackWall, label: 'Back Wall', shortcut: '2', dotColor: 'bg-indigo-400' },
  { preset: CameraPreset.SideWall, label: 'Side Wall', shortcut: '3', dotColor: 'bg-emerald-400' },
  { preset: CameraPreset.Floor, label: 'Floor', shortcut: '4', dotColor: 'bg-cyan-400' },
];

export const CameraPresetBar: React.FC<CameraPresetBarProps> = ({
  activePreset,
  onSelectPreset,
}) => {
  return (
    <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 rounded-full px-1.5 sm:px-2 py-1 sm:py-1.5 shadow-xl max-w-[calc(100%-1rem)] overflow-x-auto">
      <span className="hidden sm:flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 pl-2 pr-1">
        <Compass size={12} className="text-slate-400" /> View
      </span>
      {PRESET_BUTTONS.map((btn) => {
        const active = activePreset === btn.preset;
        return (
          <button
            key={btn.preset}
            type="button"
            onClick={() => onSelectPreset(btn.preset)}
            title={`Switch to ${btn.label} view (Key ${btn.shortcut})`}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap ${
              active
                ? 'bg-slate-700 text-white shadow-inner ring-1 ring-slate-500'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            {btn.dotColor && <span className={`w-2 h-2 rounded-full ${btn.dotColor}`} />}
            <span>{btn.label}</span>
            <span className="hidden md:inline text-[9px] text-slate-500 font-mono">
              {btn.shortcut}
            </span>
          </button>
        );
      })}
    </div>
  );
};
