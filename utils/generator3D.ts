import * as THREE from 'three';
import { SpiroConfig, GeneratorMode, Complex } from '../types';
import { generatePath } from './geometry';
import {
  generateTextScene,
  generateFourierScene,
  generateSpiroScene,
  SceneBuffers,
} from './sceneStrategies';
import { buildZData, ZModMechanismData } from './zModulation';

export interface GeneratedSceneData {
  positions: number[];
  paths: THREE.Vector3[][];
  colors: number[];
  points2D: THREE.Vector3[];
  pointsSide: THREE.Vector3[];
  pointsBack: THREE.Vector3[];
  floorY: number;
  totalMaxAmp: number;
  calculatedStatorLength: number;
  globalRadius: number;
  wallOffset: number;
  zModMeshesBackData: ZModMechanismData[];
  zModMeshesSideData: ZModMechanismData[];
  backFourierData: Complex[];
  floorFourierData: Complex[];
  fourierMaxAngle: number;
  pointAngles: number[];
}

export { getZComponents } from './zModulation';
export type { ZModMechanismData } from './zModulation';

export const generate3DSceneData = (
  config: SpiroConfig,
  fourierData: Complex[] = []
): GeneratedSceneData => {
  const isTextMode = config.generatorMode === GeneratorMode.Text;
  const isFourierPathMode = config.generatorMode === GeneratorMode.Fourier;
  const isSpiro = config.generatorMode === GeneratorMode.Spirograph;

  // Compute comfortable vertical clearance so upright letters never collide with the floor
  const totalMaxAmp = isTextMode
    ? Math.max(70, config.zAmplitude * 0.4 + 60)
    : config.zAmplitude + config.zAmplitude2;

  const floorY = -totalMaxAmp - 55;
  let calculatedStatorLength = 100;

  let sceneBuffers: SceneBuffers = {
    positions: [],
    colors: [],
    points2D: [],
    paths: [],
  };

  if (isTextMode) {
    sceneBuffers = generateTextScene(config, fourierData, floorY);
  } else if (isFourierPathMode && fourierData.length > 0) {
    sceneBuffers = generateFourierScene(config, fourierData, floorY);
  } else if (isSpiro) {
    const statorPath = generatePath(config.statorShape, config.outerRadius);
    calculatedStatorLength = statorPath[statorPath.length - 1]?.dist || 100;
    sceneBuffers = generateSpiroScene(
      config,
      fourierData,
      floorY,
      calculatedStatorLength
    );
  }

  const { positions, colors, points2D, paths } = sceneBuffers;

  // Calculate spatial bounds
  let bMinX = Infinity;
  let bMaxX = -Infinity;
  let bMinY = Infinity;
  let bMaxY = -Infinity;
  let bMinZ = Infinity;
  let bMaxZ = -Infinity;

  for (let i = 0; i < positions.length; i += 3) {
    const px = positions[i];
    const py = positions[i + 1];
    const pz = positions[i + 2];
    if (px < bMinX) bMinX = px;
    if (px > bMaxX) bMaxX = px;
    if (py < bMinY) bMinY = py;
    if (py > bMaxY) bMaxY = py;
    if (pz < bMinZ) bMinZ = pz;
    if (pz > bMaxZ) bMaxZ = pz;
  }

  if (bMinX === Infinity) {
    bMinX = -100;
    bMaxX = 100;
    bMinY = -60;
    bMaxY = 60;
    bMinZ = -100;
    bMaxZ = 100;
  }

  const adjustedFloorY = Math.min(floorY, bMinY - 45);

  const globalRadius = Math.max(
    Math.hypot(bMinX, bMinZ),
    Math.hypot(bMaxX, bMinZ),
    Math.hypot(bMinX, bMaxZ),
    Math.hypot(bMaxX, bMaxZ),
    Math.abs(bMaxY - bMinY) * 0.75,
    95
  );

  const wallOffset = Math.max(globalRadius * 1.28, Math.abs(bMinX) + 55, Math.abs(bMinZ) + 55);
  const pointsSide: THREE.Vector3[] = [];
  const pointsBack: THREE.Vector3[] = [];

  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const h = positions[i + 1];
    const z = positions[i + 2];
    pointsSide.push(new THREE.Vector3(-wallOffset, h, z));
    pointsBack.push(new THREE.Vector3(x, h, -wallOffset));
  }

  const getZData = (isSide: boolean): ZModMechanismData[] => {
    const type = isSide ? config.zModulationType2 : config.zModulationType;
    const amp = isSide ? config.zAmplitude2 : config.zAmplitude;
    const { zModData, zScale } = buildZData(
      type,
      amp,
      fourierData,
      config.fourierCount
    );
    return zModData.map((d) => ({
      amp: d.amp * zScale,
      freq: d.freq,
      phase: d.phase,
    }));
  };

  return {
    positions,
    paths,
    colors,
    points2D,
    pointsSide,
    pointsBack,
    floorY: adjustedFloorY,
    totalMaxAmp,
    calculatedStatorLength,
    globalRadius,
    wallOffset,
    zModMeshesBackData: getZData(false),
    zModMeshesSideData: getZData(true),
    backFourierData: sceneBuffers.backFourierData ?? [],
    floorFourierData: sceneBuffers.floorFourierData ?? [],
    fourierMaxAngle: sceneBuffers.fourierMaxAngle ?? Math.PI * 2,
    pointAngles: sceneBuffers.pointAngles ?? [],
  };
};
