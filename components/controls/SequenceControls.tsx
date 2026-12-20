import React from 'react';
import {
  Film,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Play,
} from 'lucide-react';
import { MessageSequenceItem, SpiroConfig, TextModeStyle } from '../../types';
import { ControlSlider } from './ControlUI';

interface SequenceControlsProps {
  config: SpiroConfig;
  setConfig: React.Dispatch<React.SetStateAction<SpiroConfig>>;
  activeIndex: number;
  onJumpToSlide?: (idx: number) => void;
}

export const SequenceControls: React.FC<SequenceControlsProps> = ({
  config,
  setConfig,
  activeIndex,
  onJumpToSlide,
}) => {
  const items = config.sequenceItems;
  const isDualWord = config.textModeStyle === TextModeStyle.DualWordShadow;

  const updateItems = (next: MessageSequenceItem[]) => {
    setConfig((prev) => ({ ...prev, sequenceItems: next }));
  };

  const handleFieldChange = (
    id: string,
    field: 'backWord' | 'floorWord',
    value: string
  ) => {
    updateItems(
      items.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAdd = () => {
    if (items.length >= 12) return;
    const newItem: MessageSequenceItem = {
      id: `msg-${Date.now()}`,
      backWord: 'HELLO',
      floorWord: 'WORLD',
    };
    updateItems([...items, newItem]);
  };

  const handleRemove = (id: string) => {
    if (items.length <= 1) return;
    const idx = items.findIndex((item) => item.id === id);
    const next = items.filter((item) => item.id !== id);
    updateItems(next);
    if (onJumpToSlide && activeIndex >= next.length) {
      onJumpToSlide(Math.max(0, next.length - 1));
    } else if (onJumpToSlide && idx < activeIndex) {
      onJumpToSlide(Math.max(0, activeIndex - 1));
    }
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    updateItems(next);
    if (onJumpToSlide) {
      if (activeIndex === index) onJumpToSlide(target);
      else if (activeIndex === target) onJumpToSlide(index);
    }
  };

  const handleToggle = (checked: boolean) => {
    setConfig((prev) => ({
      ...prev,
      sequenceEnabled: checked,
      textModeStyle: checked ? TextModeStyle.DualWordShadow : prev.textModeStyle,
      showProjection: checked ? true : prev.showProjection,
      autoOrbitOnFinish: checked ? true : prev.autoOrbitOnFinish,
    }));
    if (checked && onJumpToSlide) {
      onJumpToSlide(0);
    }
  };

  return (
    <div className="bg-slate-800/50 border border-slate-700/70 rounded-xl p-3 space-y-3">
      <label className="flex items-center justify-between cursor-pointer gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 shrink-0">
            <Film size={14} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white">
              Message Sequence (Video)
            </div>
            <div className="text-[10px] text-slate-400 leading-snug">
              Chain multiple 2-wall messages back to back
            </div>
          </div>
        </div>
        <input
          type="checkbox"
          checked={config.sequenceEnabled}
          onChange={(e) => handleToggle(e.target.checked)}
          className="w-4 h-4 accent-cyan-500 cursor-pointer shrink-0"
        />
      </label>

      {config.sequenceEnabled && (
        <div className="space-y-2.5 pt-2 border-t border-slate-700/60">
          <div className="space-y-2">
            {items.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-2 space-y-2 transition-colors ${
                    isActive
                      ? 'bg-indigo-500/15 border-indigo-400/70'
                      : 'bg-slate-900/70 border-slate-700/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => onJumpToSlide?.(idx)}
                      className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide transition-colors ${
                        isActive
                          ? 'bg-indigo-500 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                      title={`Jump to message ${idx + 1}`}
                    >
                      <Play size={9} fill="currentColor" />
                      Scene {idx + 1}
                    </button>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move up"
                        aria-label="Move message up"
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === items.length - 1}
                        className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move down"
                        aria-label="Move message down"
                      >
                        <ChevronDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        disabled={items.length <= 1}
                        className="p-1 rounded text-slate-400 hover:text-rose-400 disabled:opacity-30"
                        title="Remove message"
                        aria-label="Remove message"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className={`grid gap-1.5 ${isDualWord ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <div>
                      <label className="text-[10px] text-indigo-300 flex items-center gap-1 mb-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                        Back Wall
                      </label>
                      <input
                        type="text"
                        value={item.backWord}
                        onChange={(e) => handleFieldChange(item.id, 'backWord', e.target.value)}
                        className="w-full bg-slate-950/90 border border-slate-700 rounded px-2 py-1 text-xs text-white uppercase tracking-wide focus:ring-1 focus:ring-indigo-400 outline-none"
                        placeholder="MERRY"
                        maxLength={16}
                      />
                    </div>
                    {isDualWord && (
                      <div>
                        <label className="text-[10px] text-cyan-300 flex items-center gap-1 mb-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          Floor
                        </label>
                        <input
                          type="text"
                          value={item.floorWord}
                          onChange={(e) => handleFieldChange(item.id, 'floorWord', e.target.value)}
                          className="w-full bg-slate-950/90 border border-slate-700 rounded px-2 py-1 text-xs text-white uppercase tracking-wide focus:ring-1 focus:ring-cyan-400 outline-none"
                          placeholder="CHRISTMAS"
                          maxLength={16}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={items.length >= 12}
            className="w-full py-2 rounded-lg border border-dashed border-slate-600 hover:border-cyan-400 text-xs font-semibold text-slate-300 hover:text-cyan-200 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
          >
            <Plus size={14} /> Add Message ({items.length}/12)
          </button>

          <ControlSlider
            label="Reveal / Hold per Scene (s)"
            value={config.sequenceHoldSeconds}
            min={3}
            max={16}
            step={0.5}
            onChange={(v: number) =>
              setConfig((prev) => ({ ...prev, sequenceHoldSeconds: v }))
            }
          />

          <p className="text-[10px] text-slate-400 leading-snug">
            Each message draws, tours the <span className="text-indigo-300">Back Wall</span> &amp;{' '}
            <span className="text-cyan-300">Floor</span>, then switches to the next scene. Recording stops automatically after the last message!
          </p>
        </div>
      )}
    </div>
  );
};
