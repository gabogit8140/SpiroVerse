import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import {
  SpiroConfig,
  DEFAULT_CONFIG,
  Complex,
  GeneratorMode,
  CameraPreset,
  TextModeStyle,
} from '../types';
import {
  computeOptimalEpicycleCount,
  generateDualWordFourierData,
  generateFourierTextLoop,
} from '../utils/textUtils';
import { dft } from '../utils/math';
import { decodeConfigFromHash, encodeConfigToHash } from '../utils/configShare';
import { StudioPreset } from '../utils/presets';
import {
  buildOBJString,
  buildSVGString,
  ProjectionPlane,
  triggerFileDownload,
} from '../utils/exporters';

function loadInitialConfig(): SpiroConfig {
  if (typeof window !== 'undefined' && window.location.hash) {
    const decoded = decodeConfigFromHash(window.location.hash);
    if (decoded) return decoded;
  }
  return DEFAULT_CONFIG;
}

export const useSpiroController = () => {
  const [config, setConfig] = useState<SpiroConfig>(loadInitialConfig);
  const [isSidebarOpen, setSidebarOpen] = useState(
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );
  const [redrawTrigger, setRedrawTrigger] = useState(0);
  const [downloadTrigger, setDownloadTrigger] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [fourierData, setFourierData] = useState<Complex[]>([]);
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(CameraPreset.Hero);
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState(0);
  const [sequenceIndex, setSequenceIndex] = useState(0);

  const latestPathsRef = useRef<THREE.Vector3[][]>([]);

  const handlePathsReady = useCallback((paths: THREE.Vector3[][]) => {
    latestPathsRef.current = paths;
  }, []);

  const isSequenceActive =
    config.generatorMode === GeneratorMode.Text &&
    config.sequenceEnabled &&
    config.sequenceItems.length > 0;

  const safeSequenceIndex = isSequenceActive
    ? Math.min(sequenceIndex, config.sequenceItems.length - 1)
    : 0;

  const activeConfig = useMemo<SpiroConfig>(() => {
    if (!isSequenceActive) return config;
    const item = config.sequenceItems[safeSequenceIndex];
    if (!item) return config;
    return {
      ...config,
      textPhrase: item.backWord,
      textPhraseFloor: item.floorWord,
    };
  }, [config, isSequenceActive, safeSequenceIndex]);

  // Auto-compute Fourier epicycles and optimal harmonic count when active text or Fourier mode changes
  useEffect(() => {
    if (activeConfig.generatorMode === GeneratorMode.Text && activeConfig.textPhrase.trim()) {
      const timeoutId = setTimeout(() => {
        if (
          activeConfig.textModeStyle === TextModeStyle.DualWordShadow &&
          activeConfig.dualWordFourier
        ) {
          const { backFourier, floorFourier } = generateDualWordFourierData(
            activeConfig.textPhrase,
            activeConfig.textPhraseFloor,
            activeConfig.textFontStyle,
            1.0,
            360
          );
          setFourierData(backFourier);
          const optimal = computeOptimalEpicycleCount(backFourier, floorFourier, 0.996);
          setConfig((prev) =>
            prev.fourierCount === optimal ? prev : { ...prev, fourierCount: optimal }
          );
          return;
        }

        const { points: loopPoints } = generateFourierTextLoop(
          activeConfig.textPhrase,
          1.0,
          activeConfig.textFontStyle,
          360
        );
        if (loopPoints.length === 0) {
          setFourierData([]);
          return;
        }

        const fourier = dft(loopPoints);
        setFourierData(fourier);

        if (activeConfig.textModeStyle === TextModeStyle.FourierEpicycle) {
          const optimal = computeOptimalEpicycleCount(fourier, [], 0.995);
          setConfig((prev) =>
            prev.fourierCount === optimal ? prev : { ...prev, fourierCount: optimal }
          );
        }
      }, 220);

      return () => clearTimeout(timeoutId);
    }
  }, [
    activeConfig.textPhrase,
    activeConfig.textPhraseFloor,
    activeConfig.textFontStyle,
    activeConfig.textModeStyle,
    activeConfig.dualWordFourier,
    activeConfig.generatorMode,
  ]);

  const handleJumpToSlide = useCallback((idx: number) => {
    setSequenceIndex(idx);
    setRedrawTrigger((prev) => prev + 1);
    setIsPlaying(true);
    setCameraPreset(CameraPreset.Hero);
    setCameraPresetTrigger((prev) => prev + 1);
  }, []);

  const handleSequenceStepComplete = useCallback(() => {
    if (!isSequenceActive) return;
    const total = config.sequenceItems.length;
    if (safeSequenceIndex < total - 1) {
      setSequenceIndex(safeSequenceIndex + 1);
      setRedrawTrigger((prev) => prev + 1);
      setCameraPreset(CameraPreset.Hero);
      setCameraPresetTrigger((prev) => prev + 1);
    } else if (isRecording) {
      // Auto-stop recording after the final message finishes its reveal!
      setIsRecording(false);
    } else {
      // Loop back to the first message for continuous preview
      setSequenceIndex(0);
      setRedrawTrigger((prev) => prev + 1);
      setCameraPreset(CameraPreset.Hero);
      setCameraPresetTrigger((prev) => prev + 1);
    }
  }, [isSequenceActive, config.sequenceItems.length, safeSequenceIndex, isRecording]);

  const handlePlay = useCallback(() => {
    if (isSequenceActive) {
      setSequenceIndex(0);
    }
    setRedrawTrigger((prev) => prev + 1);
    setIsPlaying(true);
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  }, [isSequenceActive]);

  const togglePause = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const stop = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const toggleProjection = useCallback(() => {
    setConfig((prev) => ({ ...prev, showProjection: !prev.showProjection }));
  }, []);

  const toggleTrace = useCallback(() => {
    setConfig((prev) => ({ ...prev, showTrace: !prev.showTrace }));
  }, []);

  const handleDownload = useCallback(() => {
    setDownloadTrigger((prev) => prev + 1);
  }, []);

  const handleExportSVG = useCallback(
    (plane: ProjectionPlane) => {
      const svg = buildSVGString(latestPathsRef.current, plane, config.color);
      triggerFileDownload(svg, `spiroverse-${plane}-${Date.now()}.svg`, 'image/svg+xml');
    },
    [config.color]
  );

  const handleExportOBJ = useCallback(() => {
    const obj = buildOBJString(latestPathsRef.current);
    triggerFileDownload(obj, `spiroverse-3d-${Date.now()}.obj`, 'text/plain');
  }, []);

  const handleShareLink = useCallback(() => {
    const hash = encodeConfigToHash(config);
    if (!hash || typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, '', hash);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
  }, [config]);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetTrigger((prev) => prev + 1);
  }, []);

  const handleApplyPreset = useCallback((preset: StudioPreset) => {
    setConfig((prev) => ({ ...prev, ...preset.patch }));
    setRedrawTrigger((prev) => prev + 1);
    setIsPlaying(true);
    setCameraPreset(CameraPreset.Hero);
    setCameraPresetTrigger((prev) => prev + 1);
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  }, []);

  const handleOpenRecordingModal = useCallback(() => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      setIsRecordingModalOpen(true);
    }
  }, [isRecording]);

  const handleStartRecording = useCallback((format: string) => {
    setConfig((prev) => ({ ...prev, videoFormat: format }));
    setSequenceIndex(0);
    setIsRecording(true);
    setRedrawTrigger((prev) => prev + 1);
    setIsPlaying(true);
    setIsRecordingModalOpen(false);
  }, []);

  // Keyboard shortcuts (Space: play/pause, R: restart, 1-4: camera presets)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        handlePlay();
      } else if (e.key === '1') {
        handleSelectCameraPreset(CameraPreset.Hero);
      } else if (e.key === '2') {
        handleSelectCameraPreset(CameraPreset.BackWall);
      } else if (e.key === '3') {
        handleSelectCameraPreset(CameraPreset.SideWall);
      } else if (e.key === '4') {
        handleSelectCameraPreset(CameraPreset.Floor);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePause, handlePlay, handleSelectCameraPreset]);

  return {
    config,
    activeConfig,
    setConfig,
    sequenceIndex: safeSequenceIndex,
    isSequenceActive,
    handleJumpToSlide,
    handleSequenceStepComplete,
    isSidebarOpen,
    setSidebarOpen,
    redrawTrigger,
    downloadTrigger,
    isRecording,
    isPlaying,
    stop,
    isRecordingModalOpen,
    setIsRecordingModalOpen,
    handlePlay,
    togglePause,
    toggleProjection,
    toggleTrace,
    handleDownload,
    handleExportSVG,
    handleExportOBJ,
    handleShareLink,
    handleOpenRecordingModal,
    handleStartRecording,
    fourierData,
    setFourierData,
    cameraPreset,
    cameraPresetTrigger,
    handleSelectCameraPreset,
    handleApplyPreset,
    handlePathsReady,
  };
};
