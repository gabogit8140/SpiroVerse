import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { GeneratorMode, RenderMode, SpiroConfig, TextModeStyle } from '../../types';

interface TimelineBarProps {
  config: SpiroConfig;
  progress: number;
  isPlaying: boolean;
  isRecording: boolean;
  onTogglePause: () => void;
  onRestart: () => void;
  onScrubStart: (val: number) => void;
  onScrubMove: (val: number) => void;
  onScrubEnd: () => void;
}

export const TimelineBar: React.FC<TimelineBarProps> = ({
  config,
  progress,
  isPlaying,
  isRecording,
  onTogglePause,
  onRestart,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}) => {
  const isDualWord =
    config.generatorMode === GeneratorMode.Text &&
    config.textModeStyle === TextModeStyle.DualWordShadow;

  return (
    <div className="bg-slate-900/90 backdrop-blur border-t border-slate-800 px-3 sm:px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex flex-nowrap items-center gap-2.5 sm:gap-3 shrink-0 z-10 select-none">
      {/* Playback Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onTogglePause}
          className={`p-2 rounded-lg text-white transition-colors ${
            isPlaying
              ? 'bg-amber-500/90 hover:bg-amber-500'
              : 'bg-emerald-600 hover:bg-emerald-500'
          }`}
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
        >
          {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          title="Restart Animation (R)"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* Interactive Scrubber */}
      <div className="flex-1 flex items-center gap-2.5 min-w-[140px]">
        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={progress}
          aria-label="Animation timeline scrubber"
          onPointerDown={(e) => onScrubStart(Number((e.target as HTMLInputElement).value))}
          onChange={(e) => onScrubMove(Number(e.target.value))}
          onPointerUp={onScrubEnd}
          onBlur={onScrubEnd}
          className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
        />
        <span className="text-[11px] font-mono text-slate-300 w-9 text-right shrink-0">
          {Math.round(progress)}%
        </span>
      </div>

      {/* Plane Legend / Status */}
      <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-400 shrink-0">
        {isRecording ? (
          <span className="text-red-400 font-bold animate-pulse">● Recording Video...</span>
        ) : config.renderMode === RenderMode.ThreeD ? (
          isDualWord ? (
            <>
              <span className="flex items-center gap-1.5 text-indigo-300">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                Back: <strong className="uppercase">{config.textPhrase || 'SPIRO'}</strong>
              </span>
              <span className="flex items-center gap-1.5 text-cyan-300">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                Floor: <strong className="uppercase">{config.textPhraseFloor || 'VERSE'}</strong>
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-400" /> Back Wall
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> Side Wall
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400" /> Floor
              </span>
            </>
          )
        ) : (
          <span>2D Flat Canvas</span>
        )}
      </div>
    </div>
  );
};
