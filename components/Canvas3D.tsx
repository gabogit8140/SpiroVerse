import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as THREE from 'three';
import {
  SpiroConfig,
  Complex,
  GeneratorMode,
  MechanicsRefs,
  TubeRange,
  ProjectionRange,
  CameraPreset,
} from '../types';
import { generatePath } from '../utils/geometry';
import { generate3DSceneData } from '../utils/generator3D';
import { setupThreeScene, ThreeSceneContext } from '../utils/three/setup';
import { buildStaticScene } from '../utils/three/static';
import { buildMechanics } from '../utils/three/mechanics';
import { buildTubeTraces } from '../utils/three/traces';
import { buildProjections } from '../utils/three/projections';
import { useVideoRecorder } from '../hooks/useVideoRecorder';
import { useThreeAnimation } from '../hooks/useThreeAnimation';

interface SceneBuiltObjects {
  mechanics: MechanicsRefs;
  line: THREE.Mesh | null;
  geo2D: THREE.BufferGeometry;
  sideShadowLine: THREE.LineSegments;
  backShadowLine: THREE.LineSegments;
  ranges: TubeRange[];
  projectionRanges: ProjectionRange[];
}

interface Canvas3DProps {
  config: SpiroConfig;
  width: number;
  height: number;
  isPlaying: boolean;
  fourierData?: Complex[];
  redrawTrigger: number;
  downloadTrigger?: number;
  isRecording?: boolean;
  onStop?: () => void;
  onProgress?: (progress: number) => void;
  onSequenceStepComplete?: () => void;
  scrubProgress: number | null;
  cameraPreset: CameraPreset;
  cameraPresetTrigger: number;
  onPathsReady?: (paths: THREE.Vector3[][]) => void;
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const meshOrLine = obj as THREE.Mesh | THREE.Line;
    if (meshOrLine.geometry) {
      meshOrLine.geometry.dispose();
    }
    if (meshOrLine.material) {
      if (Array.isArray(meshOrLine.material)) {
        meshOrLine.material.forEach((m) => m.dispose());
      } else {
        meshOrLine.material.dispose();
      }
    }
  });
}

export const Canvas3D: React.FC<Canvas3DProps> = ({
  config,
  width,
  height,
  isPlaying,
  fourierData = [],
  redrawTrigger,
  downloadTrigger = 0,
  isRecording = false,
  onStop,
  onProgress,
  onSequenceStepComplete,
  scrubProgress,
  cameraPreset,
  cameraPresetTrigger,
  onPathsReady,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const threeRefs = useRef<(ThreeSceneContext & { dynamicGroup: THREE.Group }) | null>(null);
  const [sceneObjects, setSceneObjects] = useState<SceneBuiltObjects | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useVideoRecorder({ canvasRef, isRecording, format: config.videoFormat, onStop });

  // Handle PNG Snapshot Download
  useEffect(() => {
    if (downloadTrigger > 0 && threeRefs.current) {
      const link = document.createElement('a');
      link.download = `spiroverse-3d-${Date.now()}.png`;
      link.href = threeRefs.current.renderer.domElement.toDataURL('image/png');
      link.click();
    }
  }, [downloadTrigger]);

  // Generate 3D scene geometry data
  const sceneData = useMemo(() => {
    return generate3DSceneData(config, fourierData);
  }, [config, fourierData, redrawTrigger]);

  useEffect(() => {
    onPathsReady?.(sceneData.paths);
  }, [sceneData.paths, onPathsReady]);

  const statorPath = useMemo(
    () => generatePath(config.statorShape, config.outerRadius),
    [config.statorShape, config.outerRadius]
  );
  const rotorPath = useMemo(
    () => generatePath(config.rotorShape, config.innerRadius),
    [config.rotorShape, config.innerRadius]
  );

  // 1. Initialize Three.js once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const ctx = setupThreeScene(width, height, container);
    const dynamicGroup = new THREE.Group();
    ctx.scene.add(dynamicGroup);

    threeRefs.current = { ...ctx, dynamicGroup };
    canvasRef.current = ctx.renderer.domElement;

    return () => {
      disposeObjectTree(dynamicGroup);
      ctx.composer.dispose();
      ctx.controls.dispose();
      ctx.renderer.dispose();
      if (container.contains(ctx.renderer.domElement)) {
        container.removeChild(ctx.renderer.domElement);
      }
      threeRefs.current = null;
    };
  }, []);

  // 2. Resize handler
  useEffect(() => {
    if (!threeRefs.current) return;
    const { camera, renderer, composer, bloomPass } = threeRefs.current;
    camera.aspect = Math.max(0.1, width / Math.max(1, height));
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer.setSize(width, height);
    bloomPass.resolution.set(width, height);
  }, [width, height]);

  // 3. Live bloom tuning
  useEffect(() => {
    if (!threeRefs.current) return;
    threeRefs.current.bloomPass.enabled = config.bloomEnabled;
    threeRefs.current.bloomPass.strength = config.bloomStrength;
  }, [config.bloomEnabled, config.bloomStrength]);

  // 4. Rebuild scene content when geometry or style changes
  useEffect(() => {
    if (!threeRefs.current) return;
    const { dynamicGroup } = threeRefs.current;

    disposeObjectTree(dynamicGroup);
    dynamicGroup.clear();

    const buildTarget = dynamicGroup as unknown as THREE.Scene;
    const { sideGrid, backGrid } = buildStaticScene(
      buildTarget,
      sceneData.globalRadius,
      sceneData.floorY,
      sceneData.wallOffset
    );

    const mechanics = buildMechanics(
      buildTarget,
      config,
      fourierData,
      sceneData.floorY,
      sceneData.wallOffset,
      sceneData.zModMeshesBackData,
      sceneData.zModMeshesSideData,
      sceneData.backFourierData,
      sceneData.floorFourierData
    );
    mechanics.mechanicsGroup.add(sideGrid);
    mechanics.mechanicsGroup.add(backGrid);

    const isTextMode = config.generatorMode === GeneratorMode.Text;
    const { line, ranges } = buildTubeTraces(
      buildTarget,
      sceneData.paths,
      sceneData.colors,
      config,
      isTextMode
    );
    const { geo2D, sideShadowLine, backShadowLine, projectionRanges } = buildProjections(
      mechanics.mechanicsGroup,
      sceneData.paths,
      sceneData.points2D,
      sceneData.floorY,
      sceneData.wallOffset,
      isTextMode
    );

    setSceneObjects({
      mechanics,
      line,
      geo2D,
      sideShadowLine,
      backShadowLine,
      ranges,
      projectionRanges,
    });
  }, [sceneData, config, fourierData]);

  // 5. Animation & Camera Loop
  useThreeAnimation({
    scene: threeRefs.current?.scene ?? null,
    camera: threeRefs.current?.camera ?? null,
    renderer: threeRefs.current?.renderer ?? null,
    composer: threeRefs.current?.composer ?? null,
    controls: threeRefs.current?.controls ?? null,
    mechanics: sceneObjects?.mechanics ?? null,
    line: sceneObjects?.line ?? null,
    geo2D: sceneObjects?.geo2D ?? null,
    sideShadowLine: sceneObjects?.sideShadowLine ?? null,
    backShadowLine: sceneObjects?.backShadowLine ?? null,
    ranges: sceneObjects?.ranges ?? [],
    projectionRanges: sceneObjects?.projectionRanges ?? [],
    config,
    isPlaying,
    positions: sceneData.positions,
    floorY: sceneData.floorY,
    wallOffset: sceneData.wallOffset,
    globalRadius: sceneData.globalRadius,
    fourierData,
    dualBackFourier: sceneData.backFourierData,
    dualFloorFourier: sceneData.floorFourierData,
    fourierMaxAngle: sceneData.fourierMaxAngle,
    pointAngles: sceneData.pointAngles,
    calculatedStatorLength: sceneData.calculatedStatorLength,
    statorPath,
    rotorPath,
    onProgress,
    onStop,
    onSequenceStepComplete,
    redrawTrigger,
    scrubProgress,
    cameraPreset,
    cameraPresetTrigger,
  });

  return <div ref={mountRef} className="w-full h-full overflow-hidden bg-slate-950" />;
};
