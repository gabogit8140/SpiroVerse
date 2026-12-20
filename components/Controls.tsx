import React, { useState } from 'react';
import {
  SpiroConfig,
  ColorMode,
  RenderMode,
  GeneratorMode,
  ZModulationType,
  Complex,
  SpiroType,
  ShapeType,
} from '../types';
import {
  Shuffle,
  Monitor,
  BoxSelect,
  Pencil,
  Activity,
  Type,
  Palette,
  Layers,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { calculateRequiredRotations } from '../utils/math';
import { StudioPreset } from '../utils/presets';
import { ControlSlider } from './controls/ControlUI';
import { SpiroControls } from './controls/SpiroControls';
import { WaveControls } from './controls/WaveControls';
import { LetterControls } from './controls/LetterControls';
import { PresetGallery } from './controls/PresetGallery';

interface ControlsProps {
  config: SpiroConfig;
  setConfig: React.Dispatch<React.SetStateAction<SpiroConfig>>;
  fourierData?: Complex[];
  setFourierData?: (data: Complex[]) => void;
  onApplyPreset?: (preset: StudioPreset) => void;
  sequenceIndex?: number;
  onJumpToSlide?: (idx: number) => void;
}

type SidebarTab = 'create' | 'walls' | 'style';

export const Controls: React.FC<ControlsProps> = ({
  config,
  setConfig,
  fourierData,
  onApplyPreset,
  sequenceIndex = 0,
  onJumpToSlide,
}) => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('create');

  const handleChange = <K extends keyof SpiroConfig>(key: K, value: SpiroConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleRandomize = () => {
    const r = Math.floor(Math.random() * 80) + 12;
    const R = Math.floor(Math.random() * 110) + 45;
    const d = Math.floor(Math.random() * 75) + 12;
    const type = Math.random() > 0.5 ? SpiroType.Hypotrochoid : SpiroType.Epitrochoid;
    const hex = Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0');
    const shapes = Object.values(ShapeType);
    const rotorShape = shapes[Math.floor(Math.random() * shapes.length)];
    const statorShape = shapes[Math.floor(Math.random() * shapes.length)];

    setConfig((prev) => ({
      ...prev,
      type,
      rotorShape,
      statorShape,
      innerRadius: r,
      outerRadius: R,
      penOffset: d,
      colorMode: ColorMode.Rainbow,
      color: `#${hex}`,
      rotations: calculateRequiredRotations(R, r),
      zAmplitude: Math.round(Math.random() * 65 + 20),
      zFrequency: Math.floor(Math.random() * 6) + 1,
      zModulationType: ZModulationType.Sine,
      zAmplitude2: Math.random() > 0.4 ? Math.round(Math.random() * 50 + 15) : 0,
      zFrequency2: Math.floor(Math.random() * 4) + 1,
      zModulationType2: Math.random() > 0.4 ? ZModulationType.Sine : ZModulationType.None,
      showProjection: true,
    }));
  };

  const applyPreset = (preset: StudioPreset) => {
    if (onApplyPreset) {
      onApplyPreset(preset);
    } else {
      setConfig((prev) => ({ ...prev, ...preset.patch }));
    }
  };

  return (
    <div className="flex flex-col h-full text-sm">
      {/* Clean 3-Tab Switcher */}
      <div className="px-4 pt-3 pb-2 border-b border-slate-800 bg-slate-900/60 shrink-0">
        <div className="grid grid-cols-3 gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'create'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <SlidersHorizontal size={13} /> Create
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('walls')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'walls'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers size={13} /> 3 Planes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('style')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'style'
                ? 'bg-pink-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Palette size={13} /> Style
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'create' && (
          <>
            {/* Mode Picker */}
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Studio Mode
              </span>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-800/70 p-1 rounded-xl border border-slate-700/60">
                <button
                  type="button"
                  onClick={() => {
                    handleChange('generatorMode', GeneratorMode.Text);
                    handleChange('renderMode', RenderMode.ThreeD);
                    handleChange('showProjection', true);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                    config.generatorMode === GeneratorMode.Text
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Type size={16} /> Letters
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('generatorMode', GeneratorMode.Spirograph)}
                  className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                    config.generatorMode === GeneratorMode.Spirograph
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Activity size={16} /> Spiro
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleChange('generatorMode', GeneratorMode.Fourier);
                    handleChange('renderMode', RenderMode.TwoD);
                  }}
                  className={`flex flex-col items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-semibold transition-all ${
                    config.generatorMode === GeneratorMode.Fourier
                      ? 'bg-pink-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Pencil size={16} /> Draw
                </button>
              </div>
            </div>

            {/* 2D / 3D Switch */}
            {config.generatorMode !== GeneratorMode.Fourier && (
              <div className="flex bg-slate-800/70 p-1 rounded-xl border border-slate-700/60">
                <button
                  type="button"
                  onClick={() => handleChange('renderMode', RenderMode.ThreeD)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    config.renderMode === RenderMode.ThreeD
                      ? 'bg-indigo-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <BoxSelect size={14} /> 3D Room (2 Walls &amp; Floor)
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('renderMode', RenderMode.TwoD)}
                  className={`px-3 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    config.renderMode === RenderMode.TwoD
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor size={14} /> 2D
                </button>
              </div>
            )}

            {/* Mode-Specific Controls */}
            {config.generatorMode === GeneratorMode.Text && (
              <LetterControls
                config={config}
                setConfig={setConfig}
                fourierData={fourierData}
                sequenceIndex={sequenceIndex}
                onJumpToSlide={onJumpToSlide}
              />
            )}

            {config.generatorMode === GeneratorMode.Spirograph && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={handleRandomize}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 border border-slate-700"
                >
                  <Shuffle size={15} /> Randomize Spirograph
                </button>
                <SpiroControls config={config} setConfig={setConfig} />
              </div>
            )}

            {config.generatorMode === GeneratorMode.Fourier && (
              <div className="bg-pink-500/10 border border-pink-500/30 rounded-xl p-4 text-center space-y-1.5">
                <p className="text-pink-200 text-xs font-semibold">Freehand Fourier Canvas</p>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Draw any continuous loop directly on the canvas to watch rotating epicycle gears reconstruct it. Then switch to 3D!
                </p>
              </div>
            )}

            {/* Curated Quick Presets */}
            <PresetGallery onApplyPreset={applyPreset} />
          </>
        )}

        {activeTab === 'walls' && (
          <div className="space-y-4">
            <div className="bg-slate-800/50 border border-slate-700/70 rounded-xl p-3 space-y-2.5">
              <div className="text-xs font-semibold text-slate-200">
                Orthographic Projection Visibility
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Your 3D pen casts live shadows onto the{' '}
                <span className="text-indigo-300 font-medium">Back Wall</span>,{' '}
                <span className="text-emerald-300 font-medium">Side Wall</span>, and{' '}
                <span className="text-cyan-300 font-medium">Floor</span>.
              </p>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs text-slate-200">Show 2 Walls &amp; Floor Projections</span>
                <input
                  type="checkbox"
                  checked={config.showProjection}
                  onChange={(e) => handleChange('showProjection', e.target.checked)}
                  className="w-4 h-4 accent-cyan-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs text-slate-200">Show 3D Floating Ribbon</span>
                <input
                  type="checkbox"
                  checked={config.showTrace}
                  onChange={(e) => handleChange('showTrace', e.target.checked)}
                  className="w-4 h-4 accent-pink-500 cursor-pointer"
                />
              </label>
            </div>

            <WaveControls config={config} setConfig={setConfig} fourierData={fourierData} />
          </div>
        )}

        {activeTab === 'style' && (
          <div className="space-y-5">
            {/* Animation Speed */}
            <div className="bg-slate-800/50 border border-slate-700/70 rounded-xl p-3 space-y-3">
              <ControlSlider
                label="Drawing Speed"
                value={config.drawSpeed}
                min={0.5}
                max={30}
                step={0.5}
                onChange={(v: number) => handleChange('drawSpeed', v)}
              />
              <label className="flex items-center justify-between cursor-pointer pt-1">
                <div>
                  <div className="text-xs font-medium text-slate-200">Auto-Orbit Finale</div>
                  <div className="text-[11px] text-slate-400">Gently orbit once drawing finishes</div>
                </div>
                <input
                  type="checkbox"
                  checked={config.autoOrbitOnFinish}
                  onChange={(e) => handleChange('autoOrbitOnFinish', e.target.checked)}
                  className="w-4 h-4 accent-indigo-500 cursor-pointer"
                />
              </label>
            </div>

            {/* Color Mode */}
            <div className="bg-slate-800/50 border border-slate-700/70 rounded-xl p-3 space-y-3">
              <span className="text-xs font-semibold text-slate-200 block">Color Palette</span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleChange('colorMode', ColorMode.Rainbow)}
                  className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    config.colorMode === ColorMode.Rainbow
                      ? 'bg-gradient-to-r from-indigo-500 via-cyan-400 to-pink-500 text-white border-transparent shadow'
                      : 'border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  Rainbow
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('colorMode', ColorMode.Gradient)}
                  className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    config.colorMode === ColorMode.Gradient
                      ? 'bg-indigo-600 text-white border-indigo-400 shadow'
                      : 'border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  Gradient
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('colorMode', ColorMode.Solid)}
                  className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    config.colorMode === ColorMode.Solid
                      ? 'bg-slate-600 text-white border-slate-400 shadow'
                      : 'border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  Solid
                </button>
              </div>

              {config.colorMode !== ColorMode.Rainbow && (
                <div className="flex justify-between items-center pt-1">
                  <span className="text-xs text-slate-300">Base Color</span>
                  <input
                    type="color"
                    value={config.color}
                    onChange={(e) => handleChange('color', e.target.value)}
                    className="w-9 h-7 rounded-md cursor-pointer bg-transparent border border-slate-600"
                  />
                </div>
              )}

              <ControlSlider
                label="Ribbon Thickness"
                value={config.lineWidth}
                min={1}
                max={12}
                step={0.2}
                onChange={(v: number) => handleChange('lineWidth', v)}
              />
              <ControlSlider
                label="Opacity"
                value={config.opacity}
                min={0.2}
                max={1}
                step={0.05}
                onChange={(v: number) => handleChange('opacity', v)}
              />
            </div>

            {/* Neon Bloom FX */}
            <div className="bg-slate-800/50 border border-slate-700/70 rounded-xl p-3 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <Sparkles size={14} className="text-cyan-400" />
                  <div>
                    <div className="text-xs font-medium text-slate-200">Neon Bloom Glow</div>
                    <div className="text-[11px] text-slate-400">Luminous laser effect in 3D</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.bloomEnabled}
                  onChange={(e) => handleChange('bloomEnabled', e.target.checked)}
                  className="w-4 h-4 accent-cyan-500 cursor-pointer"
                />
              </label>

              {config.bloomEnabled && (
                <ControlSlider
                  label="Glow Intensity"
                  value={config.bloomStrength}
                  min={0.1}
                  max={1.6}
                  step={0.05}
                  onChange={(v: number) => handleChange('bloomStrength', v)}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
