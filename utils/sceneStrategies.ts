import * as THREE from 'three';
import {
  SpiroConfig,
  ColorMode,
  SpiroType,
  Complex,
  ZModulationType,
  TextModeStyle,
} from '../types';
import {
  generateDualWord3DPaths,
  generateDualWordFourierData,
  generateFourierTextLoop,
  generateTextStrokes,
} from './textUtils';
import { getZComponents } from './zModulation';
import { generatePath, getPointAt } from './geometry';

export interface SceneBuffers {
  positions: number[];
  colors: number[];
  points2D: THREE.Vector3[];
  paths: THREE.Vector3[][];
  backFourierData?: Complex[];
  floorFourierData?: Complex[];
  fourierMaxAngle?: number;
  pointAngles?: number[];
}

function getColorAtProgress(
  t: number,
  config: SpiroConfig,
  target: THREE.Color
): void {
  if (config.colorMode === ColorMode.Rainbow) {
    const hue = ((t * 360) % 360 + 360) % 360;
    target.setHSL(hue / 360, 0.95, 0.6);
  } else if (config.colorMode === ColorMode.Gradient) {
    const base = new THREE.Color(config.color);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    const shiftedHue = (hsl.h + t * 0.35) % 1;
    target.setHSL(shiftedHue, Math.min(1, hsl.s + 0.1), Math.max(0.45, hsl.l));
  } else {
    target.set(config.color);
  }
}

function appendPathsToBuffers(
  paths: THREE.Vector3[][],
  floorY: number,
  config: SpiroConfig
): SceneBuffers {
  const positions: number[] = [];
  const colors: number[] = [];
  const points2D: THREE.Vector3[] = [];
  const totalPts = Math.max(
    1,
    paths.reduce((acc, p) => acc + p.length, 0)
  );
  const tmpColor = new THREE.Color();
  let runningIdx = 0;

  for (const path of paths) {
    for (const pt of path) {
      positions.push(pt.x, pt.y, pt.z);
      points2D.push(new THREE.Vector3(pt.x, floorY, pt.z));
      getColorAtProgress(runningIdx / totalPts, config, tmpColor);
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      runningIdx++;
    }
  }

  return { positions, colors, points2D, paths };
}

export const generateTextScene = (
  config: SpiroConfig,
  fourierData: Complex[],
  floorY: number
): SceneBuffers => {
  // 1. Dual-Word Anamorphic Shadow Mode (Back Wall = textPhrase, Floor = textPhraseFloor)
  if (config.textModeStyle === TextModeStyle.DualWordShadow) {
    if (config.dualWordFourier) {
      const { backFourier, floorFourier, forwardRatio, activeRanges } =
        generateDualWordFourierData(
          config.textPhrase,
          config.textPhraseFloor,
          config.textFontStyle,
          1.0,
          360
        );
      if (backFourier.length > 0 && floorFourier.length > 0) {
        const count = Math.min(config.fourierCount, backFourier.length);
        const totalSegments = Math.max(1400, backFourier.length * 4);
        const maxAngle = Math.PI * 2 * forwardRatio;
        const paths: THREE.Vector3[][] = [];
        const pointAngles: number[] = [];

        // Reconstruct ONLY active stroke ranges — never draw connecting bridge lines between letters or words!
        for (const [startR, endR] of activeRanges) {
          const span = Math.max(0.001, endR - startR);
          const steps = Math.max(4, Math.round(span * totalSegments));
          const strokePath: THREE.Vector3[] = [];

          for (let s = 0; s <= steps; s++) {
            const ratio = startR + (s / steps) * span;
            const t = ratio * Math.PI * 2;
            let bx = 0;
            let by = 0;
            let fz = 0;

            for (let j = 0; j < count; j++) {
              const cb = backFourier[j];
              const cf = floorFourier[j];
              bx += cb.amp * Math.cos(cb.freq * t + cb.phase);
              by += cb.amp * Math.sin(cb.freq * t + cb.phase);
              fz += cf.amp * Math.sin(cf.freq * t + cf.phase);
            }

            strokePath.push(new THREE.Vector3(bx, by, fz));
            pointAngles.push(t);
          }

          if (strokePath.length >= 2) paths.push(strokePath);
        }

        const buffers = appendPathsToBuffers(paths, floorY, config);
        return {
          ...buffers,
          backFourierData: backFourier,
          floorFourierData: floorFourier,
          fourierMaxAngle: maxAngle,
          pointAngles,
        };
      }
    }

    const paths = generateDualWord3DPaths(
      config.textPhrase,
      config.textPhraseFloor,
      config.textFontStyle,
      1.0
    );
    return appendPathsToBuffers(paths, floorY, config);
  }

  // 2. Fourier Epicycle Handwriting Mode (Back Wall epicycles draw upright letters in X-Y, Z modulated by Side Wall wave)
  if (
    config.textModeStyle === TextModeStyle.FourierEpicycle &&
    fourierData.length > 0
  ) {
    const { forwardRatio, activeRanges } = generateFourierTextLoop(
      config.textPhrase,
      1.0,
      config.textFontStyle,
      360
    );
    const maxAngle = Math.PI * 2 * forwardRatio;
    const count = Math.min(config.fourierCount, fourierData.length);
    const totalSegments = Math.max(1400, fourierData.length * 4);
    const paths: THREE.Vector3[][] = [];
    const pointAngles: number[] = [];

    // Reconstruct ONLY active stroke ranges — no connecting lines between letters or words!
    for (const [startR, endR] of activeRanges) {
      const span = Math.max(0.001, endR - startR);
      const steps = Math.max(4, Math.round(span * totalSegments));
      const strokePath: THREE.Vector3[] = [];

      for (let s = 0; s <= steps; s++) {
        const ratio = startR + (s / steps) * span;
        const t = ratio * Math.PI * 2;
        let x = 0;
        let y = 0;

        for (let j = 0; j < count; j++) {
          const { freq, amp, phase } = fourierData[j];
          x += amp * Math.cos(freq * t + phase);
          y += amp * Math.sin(freq * t + phase);
        }

        const uprightY = -y;
        const { val2 } = getZComponents(t, config, fourierData);
        const z =
          config.zModulationType2 !== ZModulationType.None
            ? val2
            : Math.sin(t * Math.max(1, config.zFrequency2)) * 35;

        strokePath.push(new THREE.Vector3(x, uprightY, z));
        pointAngles.push(t);
      }

      if (strokePath.length >= 2) paths.push(strokePath);
    }

    return {
      ...appendPathsToBuffers(paths, floorY, config),
      fourierMaxAngle: maxAngle,
      pointAngles,
    };
  }

  // 3. Upright 3-Plane Construction Mode (Default)
  // Back Wall (X-Y) shows crisp upright typography.
  // Floor (X-Z) shows a lush flowing harmonic/spirograph ribbon.
  // Side Wall (Z-Y) shows the vertical vs depth wave profile.
  const strokes = generateTextStrokes(
    config.textPhrase,
    1.0,
    config.textFontStyle
  );
  if (strokes.length === 0) {
    return { positions: [], colors: [], points2D: [], paths: [] };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  for (const stroke of strokes) {
    for (const p of stroke.points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
    }
  }
  const textWidth = Math.max(1, maxX - minX);
  const paths: THREE.Vector3[][] = [];

  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue;
    const currentPath: THREE.Vector3[] = [];

    for (const p of stroke.points) {
      const normalizedX = (p.x - minX) / textWidth;
      const phase = normalizedX * Math.PI * 2;
      const { val1, val2 } = getZComponents(phase, config, fourierData);

      // Gentle vertical undulation on Y (scaled down so letters stay super legible on the Back Wall)
      const yWave =
        config.zModulationType !== ZModulationType.None ? val1 * 0.35 : 0;

      // Flowing depth sculpture on Z (gives the Floor a gorgeous sinusoidal/ribbon shadow!)
      let zDepth = 0;
      if (config.zModulationType2 !== ZModulationType.None) {
        zDepth = val2;
      } else if (config.zModulationType !== ZModulationType.None) {
        zDepth =
          config.zAmplitude * Math.cos(phase * Math.max(1, config.zFrequency));
      }

      // Add a subtle calligraphic curve along Y so vertical strokes also trace graceful arcs on the floor
      const verticalCurveZ = Math.sin((p.y / 60) * Math.PI * 0.5) * 14;

      currentPath.push(new THREE.Vector3(p.x, p.y + yWave, zDepth + verticalCurveZ));
    }

    if (currentPath.length >= 2) {
      paths.push(currentPath);
    }
  }

  return appendPathsToBuffers(paths, floorY, config);
};

export const generateFourierScene = (
  config: SpiroConfig,
  fourierData: Complex[],
  floorY: number
): SceneBuffers => {
  const count = Math.min(config.fourierCount, fourierData.length);
  const segments = Math.max(2000, fourierData.length * 2);
  const currentPath: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    let x = 0;
    let y = 0;

    for (let j = 0; j < count; j++) {
      const { freq, amp, phase } = fourierData[j];
      x += amp * Math.cos(freq * t + phase);
      y += amp * Math.sin(freq * t + phase);
    }

    const { val1, val2 } = getZComponents(t, config, fourierData);
    const heightVal = val1 + val2;

    currentPath.push(new THREE.Vector3(x, heightVal, y));
  }

  return appendPathsToBuffers(
    currentPath.length >= 2 ? [currentPath] : [],
    floorY,
    config
  );
};

export const generateSpiroScene = (
  config: SpiroConfig,
  fourierData: Complex[],
  floorY: number,
  calculatedStatorLength: number
): SceneBuffers => {
  const statorPath = generatePath(config.statorShape, config.outerRadius);
  const rotorPath = generatePath(config.rotorShape, config.innerRadius);

  const totalDistance = calculatedStatorLength * config.rotations;
  const stepSize = Math.max(0.5, 4 / config.resolution);
  const numSteps = Math.min(50000, Math.ceil(totalDistance / stepSize));

  const currentPath: THREE.Vector3[] = [];

  for (let i = 0; i <= numSteps; i++) {
    const d = (i / numSteps) * totalDistance;
    const s = getPointAt(statorPath, d);
    const r = getPointAt(rotorPath, d);

    const isHypo = config.type === SpiroType.Hypotrochoid;
    const rot = isHypo ? s.angle - r.angle : s.angle + Math.PI - r.angle;

    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const rx = r.x * cos - r.y * sin;
    const ry = r.x * sin + r.y * cos;
    const cx = s.x - rx;
    const cy = s.y - ry;

    const penX = cx + config.penOffset * Math.cos(rot);
    const penY = cy + config.penOffset * Math.sin(rot);

    const tCycle = (d / calculatedStatorLength) * Math.PI * 2;
    const { val1, val2 } = getZComponents(tCycle, config, fourierData);
    const heightVal = val1 + val2;

    currentPath.push(new THREE.Vector3(penX, heightVal, penY));
  }

  return appendPathsToBuffers(
    currentPath.length >= 2 ? [currentPath] : [],
    floorY,
    config
  );
};
