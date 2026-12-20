import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas3D } from './Canvas3D';
import { Canvas2D } from './Canvas2D';
import { CameraPreset, SpiroConfig, RenderMode, Complex } from '../types';
import { CameraPresetBar } from './layout/CameraPresetBar';
import { TimelineBar } from './layout/TimelineBar';

interface SpiroCanvasProps {
  config: SpiroConfig;
  redrawTrigger: number;
  downloadTrigger: number;
  isRecording: boolean;
  isPlaying: boolean;
  onStop?: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  fourierData: Complex[];
  setFourierData: (data: Complex[]) => void;
  cameraPreset: CameraPreset;
  cameraPresetTrigger: number;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onPathsReady: (paths: THREE.Vector3[][]) => void;
  isSequenceActive?: boolean;
  sequenceIndex?: number;
  sequenceTotal?: number;
  onSequenceStepComplete?: () => void;
}

export const SpiroCanvas: React.FC<SpiroCanvasProps> = ({
  config,
  redrawTrigger,
  downloadTrigger,
  isRecording,
  isPlaying,
  onStop,
  onTogglePause,
  onRestart,
  fourierData,
  setFourierData,
  cameraPreset,
  cameraPresetTrigger,
  onSelectCameraPreset,
  onPathsReady,
  isSequenceActive = false,
  sequenceIndex = 0,
  sequenceTotal = 0,
  onSequenceStepComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [progress, setProgress] = useState(0);
  const [scrubProgress, setScrubProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setViewport((prev) => {
          if (Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1) return prev;
          return { width, height };
        });
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  const handleScrubStart = (val: number) => {
    setScrubProgress(val);
    setProgress(val);
  };

  const handleScrubMove = (val: number) => {
    setScrubProgress(val);
    setProgress(val);
  };

  const handleScrubEnd = () => {
    setScrubProgress(null);
  };

  return (
    <div className="flex-1 relative bg-slate-950 flex flex-col min-h-0 w-full">
      <div className="flex-1 overflow-hidden p-0 relative" ref={containerRef}>
        {viewport.width > 0 && viewport.height > 0 && (
          <>
            {config.renderMode === RenderMode.ThreeD ? (
              <Canvas3D
                key="canvas-3d-view"
                config={config}
                width={viewport.width}
                height={viewport.height}
                isPlaying={isPlaying}
                isRecording={isRecording}
                onStop={onStop}
                fourierData={fourierData}
                redrawTrigger={redrawTrigger}
                downloadTrigger={downloadTrigger}
                onProgress={(val) => {
                  if (scrubProgress === null) setProgress(val);
                }}
                onSequenceStepComplete={onSequenceStepComplete}
                scrubProgress={scrubProgress}
                cameraPreset={cameraPreset}
                cameraPresetTrigger={cameraPresetTrigger}
                onPathsReady={onPathsReady}
              />
            ) : (
              <Canvas2D
                key={`${redrawTrigger}-2d`}
                config={config}
                width={viewport.width}
                height={viewport.height}
                isPlaying={isPlaying}
                isRecording={isRecording}
                onStop={onStop}
                fourierData={fourierData}
                setFourierData={setFourierData}
                downloadTrigger={downloadTrigger}
                onProgress={setProgress}
              />
            )}
          </>
        )}

        {/* Subtle Sequence Indicator Pill */}
        {isSequenceActive && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-slate-900/75 backdrop-blur-md border border-slate-700/70 rounded-full px-3 py-1 text-[11px] font-semibold text-slate-200 shadow-lg whitespace-nowrap max-w-[92vw] overflow-hidden">
            <span className="px-1.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 font-mono text-[10px]">
              {sequenceIndex + 1}/{sequenceTotal}
            </span>
            <span className="text-indigo-200 uppercase truncate">{config.textPhrase}</span>
            <span className="text-slate-500">|</span>
            <span className="text-cyan-200 uppercase truncate">{config.textPhraseFloor}</span>
          </div>
        )}

        {/* Floating Camera View Selector (3D Mode) */}
        {config.renderMode === RenderMode.ThreeD && (
          <CameraPresetBar
            activePreset={cameraPreset}
            onSelectPreset={onSelectCameraPreset}
          />
        )}
      </div>

      {/* Interactive Timeline Scrubber & 3-Plane Legend */}
      <TimelineBar
        config={config}
        progress={scrubProgress ?? progress}
        isPlaying={isPlaying}
        isRecording={isRecording}
        onTogglePause={onTogglePause}
        onRestart={onRestart}
        onScrubStart={handleScrubStart}
        onScrubMove={handleScrubMove}
        onScrubEnd={handleScrubEnd}
      />
    </div>
  );
};
