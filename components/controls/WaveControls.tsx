import React from 'react';
import { SpiroConfig, ZModulationType, Complex } from '../../types';
import { ControlSlider } from './ControlUI';

interface WaveControlsProps {
  config: SpiroConfig;
  setConfig: React.Dispatch<React.SetStateAction<SpiroConfig>>;
  fourierData?: Complex[];
}

export const WaveControls: React.FC<WaveControlsProps> = ({
  config,
  setConfig,
  fourierData = [],
}) => {
  const update = <K extends keyof SpiroConfig>(key: K, value: SpiroConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-4">
      {/* Back Wall Wave (Indigo) */}
      <div className="bg-slate-800/50 border border-indigo-500/30 rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
            Back Wall Wave (Height)
          </div>
          <select
            value={config.zModulationType}
            onChange={(e) => update('zModulationType', e.target.value as ZModulationType)}
            className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-indigo-400"
          >
            <option value={ZModulationType.None}>Off</option>
            <option value={ZModulationType.Sine}>Sine Wave</option>
            {fourierData.length > 0 && <option value={ZModulationType.Fourier}>Fourier</option>}
          </select>
        </div>

        {config.zModulationType !== ZModulationType.None && (
          <div className="space-y-2.5 pt-1">
            <ControlSlider
              label="Wave Height"
              value={config.zAmplitude}
              min={0}
              max={120}
              step={1}
              onChange={(v: number) => update('zAmplitude', v)}
            />
            <ControlSlider
              label="Wave Cycles"
              value={config.zFrequency}
              min={1}
              max={12}
              step={0.5}
              onChange={(v: number) => update('zFrequency', v)}
            />
          </div>
        )}
      </div>

      {/* Side Wall Wave (Emerald) */}
      <div className="bg-slate-800/50 border border-emerald-500/30 rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            Side Wall Wave (Depth)
          </div>
          <select
            value={config.zModulationType2}
            onChange={(e) => update('zModulationType2', e.target.value as ZModulationType)}
            className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-emerald-400"
          >
            <option value={ZModulationType.None}>Off</option>
            <option value={ZModulationType.Sine}>Sine Wave</option>
            {fourierData.length > 0 && <option value={ZModulationType.Fourier}>Fourier</option>}
          </select>
        </div>

        {config.zModulationType2 !== ZModulationType.None && (
          <div className="space-y-2.5 pt-1">
            <ControlSlider
              label="Wave Depth"
              value={config.zAmplitude2}
              min={0}
              max={120}
              step={1}
              onChange={(v: number) => update('zAmplitude2', v)}
            />
            <ControlSlider
              label="Wave Cycles"
              value={config.zFrequency2}
              min={1}
              max={12}
              step={0.5}
              onChange={(v: number) => update('zFrequency2', v)}
            />
          </div>
        )}
      </div>
    </div>
  );
};
