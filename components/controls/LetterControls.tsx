import React from 'react';
import {
  SpiroConfig,
  TextFontStyle,
  TextModeStyle,
  Complex,
} from '../../types';
import { Sparkles, Layers, Orbit, PenTool } from 'lucide-react';
import { ControlSlider } from './ControlUI';
import { SequenceControls } from './SequenceControls';

interface LetterControlsProps {
  config: SpiroConfig;
  setConfig: React.Dispatch<React.SetStateAction<SpiroConfig>>;
  fourierData?: Complex[];
  sequenceIndex?: number;
  onJumpToSlide?: (idx: number) => void;
}

const MODE_OPTIONS: {
  value: TextModeStyle;
  title: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    value: TextModeStyle.Upright3Plane,
    title: '3-Plane Sculpture',
    desc: 'Crisp letters on Back Wall + flowing ribbon on Floor',
    icon: <Layers size={15} />,
  },
  {
    value: TextModeStyle.DualWordShadow,
    title: 'Dual-Word Illusion',
    desc: 'One word on Back Wall, a different word on Floor',
    icon: <Sparkles size={15} />,
  },
  {
    value: TextModeStyle.FourierEpicycle,
    title: 'Fourier Epicycles',
    desc: 'Spinning Back Wall gears trace your word in 3D',
    icon: <Orbit size={15} />,
  },
];

const FONT_OPTIONS: { value: TextFontStyle; label: string }[] = [
  { value: TextFontStyle.Calligraphy, label: 'Calligraphy' },
  { value: TextFontStyle.Architectural, label: 'Architectural' },
  { value: TextFontStyle.NeonMono, label: 'Neon Mono' },
];

export const LetterControls: React.FC<LetterControlsProps> = ({
  config,
  setConfig,
  fourierData = [],
  sequenceIndex = 0,
  onJumpToSlide,
}) => {
  const update = <K extends keyof SpiroConfig>(key: K, value: SpiroConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-4">
      {/* Letter 3D Style Selector */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          2 Walls &amp; Floor Letter Style
        </span>
        <div className="grid grid-cols-1 gap-2">
          {MODE_OPTIONS.map((opt) => {
            const active = config.textModeStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  update('textModeStyle', opt.value);
                  update('showProjection', true);
                  if (opt.value === TextModeStyle.FourierEpicycle && config.fourierCount < 60) {
                    update('fourierCount', Math.min(90, Math.max(60, fourierData.length || 90)));
                  }
                }}
                className={`text-left p-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                  active
                    ? 'bg-indigo-500/20 border-indigo-400 text-white shadow-sm shadow-indigo-500/20'
                    : 'bg-slate-800/60 border-slate-700/70 text-slate-300 hover:bg-slate-800 hover:border-slate-600'
                }`}
              >
                <div
                  className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                    active ? 'bg-indigo-500 text-white' : 'bg-slate-700/80 text-slate-400'
                  }`}
                >
                  {opt.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{opt.title}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Text Inputs (hidden when Chained Message Sequence is active to avoid confusion) */}
      {!config.sequenceEnabled && (
        <div className="bg-slate-800/50 border border-slate-700/70 rounded-xl p-3 space-y-3">
          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-xs font-medium text-indigo-200">
              <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block" />
              {config.textModeStyle === TextModeStyle.DualWordShadow
                ? 'Back Wall Word'
                : 'Word or Phrase'}
            </label>
            <input
              type="text"
              value={config.textPhrase}
              onChange={(e) => update('textPhrase', e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white tracking-wider uppercase focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="SPIRO"
              maxLength={16}
            />
          </div>

          {config.textModeStyle === TextModeStyle.DualWordShadow && (
            <div className="space-y-2.5">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-medium text-cyan-200">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
                  Floor Shadow Word
                </label>
                <input
                  type="text"
                  value={config.textPhraseFloor}
                  onChange={(e) => update('textPhraseFloor', e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white tracking-wider uppercase focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
                  placeholder="VERSE"
                  maxLength={16}
                />
              </div>

              <label className="flex items-center justify-between bg-violet-500/10 border border-violet-500/30 rounded-lg px-2.5 py-2 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-violet-100 flex items-center gap-1.5">
                    <Orbit size={13} className="text-violet-400" />
                    Draw with Fourier Epicycles
                  </div>
                  <div className="text-[10px] text-violet-200/75">
                    Spinning gears on both Back Wall &amp; Floor!
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.dualWordFourier}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    update('dualWordFourier', checked);
                    if (checked && config.fourierCount < 90) {
                      update('fourierCount', 110);
                    }
                  }}
                  className="w-4 h-4 accent-violet-500 cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {/* Chained Multi-Scene Video Sequence */}
      <SequenceControls
        config={config}
        setConfig={setConfig}
        activeIndex={sequenceIndex}
        onJumpToSlide={onJumpToSlide}
      />

      {config.sequenceEnabled && config.textModeStyle === TextModeStyle.DualWordShadow && (
        <label className="flex items-center justify-between bg-violet-500/10 border border-violet-500/30 rounded-xl px-3 py-2.5 cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-violet-100 flex items-center gap-1.5">
              <Orbit size={13} className="text-violet-400" />
              Draw Sequence with Fourier Epicycles
            </div>
            <div className="text-[10px] text-violet-200/75">
              Spinning gears on both Back Wall &amp; Floor!
            </div>
          </div>
          <input
            type="checkbox"
            checked={config.dualWordFourier}
            onChange={(e) => {
              const checked = e.target.checked;
              update('dualWordFourier', checked);
              if (checked && config.fourierCount < 90) {
                update('fourierCount', 110);
              }
            }}
            className="w-4 h-4 accent-violet-500 cursor-pointer"
          />
        </label>
      )}

      {/* Font Style */}
      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <PenTool size={12} /> Letter Font
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {FONT_OPTIONS.map((font) => {
            const active = config.textFontStyle === font.value;
            return (
              <button
                key={font.value}
                type="button"
                onClick={() => update('textFontStyle', font.value)}
                className={`py-2 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                    : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {font.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Calligraphic Taper */}
      <label className="flex items-center justify-between bg-slate-800/50 border border-slate-700/70 rounded-xl px-3 py-2.5 cursor-pointer">
        <div>
          <div className="text-xs font-medium text-slate-200">Calligraphic Taper</div>
          <div className="text-[11px] text-slate-400">Thicker downstrokes &amp; tapered tips</div>
        </div>
        <input
          type="checkbox"
          checked={config.calligraphicWidth}
          onChange={(e) => update('calligraphicWidth', e.target.checked)}
          className="w-4 h-4 accent-indigo-500 rounded cursor-pointer"
        />
      </label>

      {/* Fourier Epicycle Count when in Fourier Letter mode OR Dual-Word Fourier */}
      {(config.textModeStyle === TextModeStyle.FourierEpicycle ||
        (config.textModeStyle === TextModeStyle.DualWordShadow && config.dualWordFourier)) && (
        <div className="bg-violet-500/10 border border-violet-500/30 rounded-xl p-3 space-y-2">
          <ControlSlider
            label="Epicycle Harmonics"
            value={config.fourierCount}
            min={10}
            max={Math.max(240, fourierData.length)}
            step={2}
            onChange={(v: number) => update('fourierCount', Math.round(v))}
          />
          <p className="text-[11px] text-violet-200/80">
            Lower values make dreamy looping orbits; higher values sharpen both words.
          </p>
        </div>
      )}
    </div>
  );
};
