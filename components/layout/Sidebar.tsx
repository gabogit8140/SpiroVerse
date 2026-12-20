import React from 'react';
import { X, ChevronRight } from 'lucide-react';
import { SpiroConfig, Complex } from '../../types';
import { StudioPreset } from '../../utils/presets';
import { Controls } from '../Controls';
import { AppIcon } from '../icons/AppIcon';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  config: SpiroConfig;
  setConfig: React.Dispatch<React.SetStateAction<SpiroConfig>>;
  fourierData?: Complex[];
  setFourierData?: (data: Complex[]) => void;
  onApplyPreset?: (preset: StudioPreset) => void;
  sequenceIndex?: number;
  onJumpToSlide?: (idx: number) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  setIsOpen,
  config,
  setConfig,
  fourierData,
  setFourierData,
  onApplyPreset,
  sequenceIndex = 0,
  onJumpToSlide,
}) => {
  return (
    <>
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-40 h-dvh bg-slate-900 border-r border-slate-800
          transition-all duration-300 ease-in-out
          md:relative md:h-auto overflow-hidden
          ${isOpen ? 'translate-x-0 w-[88vw] max-w-sm md:w-96' : '-translate-x-full w-[88vw] max-w-sm md:w-0 md:translate-x-0'}
          flex flex-col flex-shrink-0 shadow-2xl md:shadow-none
          pt-[env(safe-area-inset-top)]
        `}
      >
        <div className="px-4 py-3.5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <AppIcon className="w-7 h-7" />
            <div>
              <h1 className="text-lg font-bold leading-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-400 whitespace-nowrap">
                SpiroVerse
              </h1>
              <p className="text-[10px] text-slate-400 leading-none">
                3D Spirograph &amp; 3-Plane Letter Studio
              </p>
            </div>
          </div>
          <button
            type="button"
            className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            onClick={() => setIsOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <Controls
            config={config}
            setConfig={setConfig}
            fourierData={fourierData}
            setFourierData={setFourierData}
            onApplyPreset={onApplyPreset}
            sequenceIndex={sequenceIndex}
            onJumpToSlide={onJumpToSlide}
          />
        </div>

        <div className="md:hidden p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-800 bg-slate-900 shrink-0">
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2 text-sm"
          >
            View 3D Stage <ChevronRight size={16} />
          </button>
        </div>
      </aside>
    </>
  );
};
