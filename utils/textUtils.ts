import * as THREE from 'three';
import { Complex, TextFontStyle } from '../types';
import { PathPoint } from './geometry';
import { getStyledGlyphStrokes, Point2D, resampleStroke } from './fonts/vectorGlyphs';
import { dft } from './math';

export interface TextStroke {
  points: Point2D[];
  charIndex: number;
}

/**
 * Generates clean, upright vector strokes for a phrase.
 * Coordinates are centered at (0, 0), with +Y pointing UP.
 */
export const generateTextStrokes = (
  text: string,
  scale: number = 1,
  fontStyle: TextFontStyle = TextFontStyle.Architectural
): TextStroke[] => {
  const cleaned = text.trim();
  if (!cleaned) return [];

  const chars = Array.from(cleaned);
  const charHeight = 95 * scale;
  const charWidth = 66 * scale;
  const charGap = 20 * scale;
  const spaceWidth = 42 * scale;

  let totalWidth = 0;
  chars.forEach((ch, idx) => {
    totalWidth += ch === ' ' ? spaceWidth : charWidth;
    if (idx < chars.length - 1) totalWidth += charGap;
  });

  const strokes: TextStroke[] = [];
  let cursorX = -totalWidth / 2;

  chars.forEach((ch, charIndex) => {
    if (ch === ' ') {
      cursorX += spaceWidth + charGap;
      return;
    }

    const glyphStrokes = getStyledGlyphStrokes(ch, fontStyle);
    glyphStrokes.forEach((gStroke) => {
      const scaled = gStroke.map((p) => ({
        x: cursorX + p.x * charWidth,
        y: (p.y - 0.5) * charHeight,
      }));
      strokes.push({ points: scaled, charIndex });
    });

    cursorX += charWidth + charGap;
  });

  return strokes;
};

/**
 * Builds a closed, smoothly bridged 2D loop of points for Discrete Fourier Transform (DFT)
 * so spinning epicycles can trace multi-letter words with minimal Gibbs ringing.
 * Returns `forwardRatio` = fraction of the loop that is forward writing (excluding the return bridge),
 * so rendering stops at the end of the last letter without coming back over the trace.
 */
export const generateFourierTextLoop = (
  text: string,
  scale: number = 1,
  fontStyle: TextFontStyle = TextFontStyle.Architectural,
  maxSamples: number = 360
): { points: Point2D[]; forwardRatio: number; activeRanges: [number, number][] } => {
  const strokes = generateTextStrokes(text, scale, fontStyle);
  if (strokes.length === 0) return { points: [], forwardRatio: 1, activeRanges: [] };

  const continuous: Point2D[] = [];
  const rawRanges: [number, number][] = [];
  const bridgeSteps = 6;

  const appendBridge = (from: Point2D, to: Point2D, steps: number) => {
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      continuous.push({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      });
    }
  };

  strokes.forEach((stroke, sIdx) => {
    if (stroke.points.length === 0) return;
    if (sIdx > 0 && continuous.length > 0) {
      appendBridge(continuous[continuous.length - 1], stroke.points[0], bridgeSteps);
    }
    const startIdx = continuous.length;
    for (const p of stroke.points) {
      continuous.push({ x: p.x, y: -p.y }); // 2D canvas orientation (flipped upright in 3D)
    }
    const endIdx = continuous.length - 1;
    if (endIdx > startIdx) {
      rawRanges.push([startIdx, endIdx]);
    }
  });

  const forwardCount = continuous.length;

  // Smooth return bridge (hidden during playback via activeRanges) to keep DFT periodic & smooth
  if (continuous.length > 2) {
    const returnSteps = Math.max(12, Math.round(forwardCount * 0.1));
    appendBridge(continuous[continuous.length - 1], continuous[0], returnSteps);
  }

  const totalLen = Math.max(1, continuous.length);
  const forwardRatio = Math.min(0.98, Math.max(0.5, (forwardCount - 1) / totalLen));
  const activeRanges: [number, number][] = rawRanges.map(([s, e]) => [s / totalLen, e / totalLen]);

  if (continuous.length <= maxSamples) return { points: continuous, forwardRatio, activeRanges };
  const step = continuous.length / maxSamples;
  const sampled: Point2D[] = [];
  for (let i = 0; i < maxSamples; i++) {
    sampled.push(continuous[Math.floor(i * step)]);
  }
  return { points: sampled, forwardRatio, activeRanges };
};

/**
 * Backwards-compatible PathPoint[] generator for 2D canvas and Fourier DFT.
 * Note: 2D Canvas has +Y downward, so y is inverted here for 2D rendering.
 */
export const generateTextPath = (
  text: string,
  scale: number = 1,
  fontStyle: TextFontStyle = TextFontStyle.Architectural
): PathPoint[] => {
  const strokes = generateTextStrokes(text, scale, fontStyle);
  const out: PathPoint[] = [];

  strokes.forEach((stroke) => {
    stroke.points.forEach((p, idx) => {
      out.push({
        x: p.x,
        y: -p.y,
        penUp: idx === 0,
      });
    });
  });

  return out;
};

/**
 * Find the closest coordinate value along a set of strokes at a given X.
 * Returns null if no stroke covers targetX directly (unless fallback is allowed).
 */
function findMatchingCoordAtX(
  targetX: number,
  targetStrokes: Point2D[][],
  preferredValue: number | null
): number {
  const candidates: number[] = [];

  for (const stroke of targetStrokes) {
    for (let i = 0; i < stroke.length - 1; i++) {
      const a = stroke[i];
      const b = stroke[i + 1];
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      if (targetX >= minX - 0.5 && targetX <= maxX + 0.5) {
        const dx = b.x - a.x;
        const t = Math.abs(dx) > 1e-5 ? Math.max(0, Math.min(1, (targetX - a.x) / dx)) : 0.5;
        candidates.push(a.y + (b.y - a.y) * t);
      }
    }
  }

  if (candidates.length > 0) {
    if (preferredValue === null) return candidates[0];
    let best = candidates[0];
    let bestDiff = Math.abs(best - preferredValue);
    for (let i = 1; i < candidates.length; i++) {
      const diff = Math.abs(candidates[i] - preferredValue);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = candidates[i];
      }
    }
    return best;
  }

  // Fallback: nearest sample in X
  let nearestVal = 0;
  let nearestDx = Infinity;
  for (const stroke of targetStrokes) {
    for (const p of stroke) {
      const dx = Math.abs(p.x - targetX);
      if (dx < nearestDx) {
        nearestDx = dx;
        nearestVal = p.y;
      }
    }
  }
  return nearestVal;
}

/**
 * Layouts a word's vector strokes to span the exact horizontal range [-targetWidth/2, +targetWidth/2].
 * Never repeats characters when words have different lengths.
 */
function layoutWordToExactSpan(
  word: string,
  fontStyle: TextFontStyle,
  targetWidth: number,
  charHeight: number,
  resampleStep: number
): Point2D[][] {
  const rawStrokes = generateTextStrokes(word, 1.0, fontStyle);
  if (rawStrokes.length === 0) return [];

  let minX = Infinity;
  let maxX = -Infinity;
  for (const s of rawStrokes) {
    for (const p of s.points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
    }
  }

  const rawSpan = Math.max(1, maxX - minX);
  const scaleX = targetWidth / rawSpan;
  const scaleY = charHeight / 95;

  return rawStrokes.map((s) =>
    resampleStroke(
      s.points.map((p) => ({
        x: ((p.x - minX) * scaleX) - targetWidth / 2,
        y: p.y * scaleY,
      })),
      resampleStep
    )
  );
}

/**
 * Generates exact 3D paths for the Dual-Word Anamorphic Shadow Illusion:
 * - Back Wall projection (X, Y) spells `backWord`
 * - Floor projection (X, Z) spells `floorWord`
 *
 * Key guarantees:
 * 1. Different-length words (e.g. "FRANCOIS" vs "GABOREL") are proportionally aligned
 *    across the exact same horizontal span — characters are NEVER repeated.
 * 2. Whenever the matched orthogonal coordinate jumps between disconnected branches
 *    (e.g. across the serifs of 'I' or curves of 'S'), the 3D path splits cleanly (pen-up)
 *    instead of drawing unwanted connecting lines across empty space.
 */
export const generateDualWord3DPaths = (
  backWord: string,
  floorWord: string,
  fontStyle: TextFontStyle = TextFontStyle.Architectural,
  scale: number = 1
): THREE.Vector3[][] => {
  const cleanBack = (backWord.trim() || 'SPIRO').toUpperCase();
  const cleanFloor = (floorWord.trim() || 'VERSE').toUpperCase();

  const maxChars = Math.max(cleanBack.length, cleanFloor.length);
  const charHeight = 95 * scale;
  const targetWidth = Math.max(120 * scale, maxChars * 74 * scale);
  const stepSize = 2.6 * scale;
  const maxBranchJump = 11 * scale;

  const backStrokes = layoutWordToExactSpan(cleanBack, fontStyle, targetWidth, charHeight, stepSize);
  const floorStrokes = layoutWordToExactSpan(cleanFloor, fontStyle, targetWidth, charHeight, stepSize);

  if (backStrokes.length === 0 || floorStrokes.length === 0) return [];

  const paths3D: THREE.Vector3[][] = [];

  // Pass 1: Trace every Back Wall stroke (x, y) while z stays on the Floor word at x.
  // Split into a new pen-up stroke whenever z jumps across disconnected Floor branches.
  for (const bStroke of backStrokes) {
    if (bStroke.length < 2) continue;
    let currentPath: THREE.Vector3[] = [];
    let prevZ: number | null = null;

    for (const pt of bStroke) {
      const z = findMatchingCoordAtX(pt.x, floorStrokes, prevZ);
      if (prevZ !== null && Math.abs(z - prevZ) > maxBranchJump) {
        if (currentPath.length >= 2) paths3D.push(currentPath);
        currentPath = [];
      }
      prevZ = z;
      currentPath.push(new THREE.Vector3(pt.x, pt.y, -z));
    }
    if (currentPath.length >= 2) paths3D.push(currentPath);
  }

  // Pass 2: Trace every Floor stroke (x, z) while y stays on the Back Wall word at x.
  // Split into a new pen-up stroke whenever y jumps across disconnected Back Wall branches.
  for (const fStroke of floorStrokes) {
    if (fStroke.length < 2) continue;
    let currentPath: THREE.Vector3[] = [];
    let prevY: number | null = null;

    for (const pt of fStroke) {
      const y = findMatchingCoordAtX(pt.x, backStrokes, prevY);
      if (prevY !== null && Math.abs(y - prevY) > maxBranchJump) {
        if (currentPath.length >= 2) paths3D.push(currentPath);
        currentPath = [];
      }
      prevY = y;
      currentPath.push(new THREE.Vector3(pt.x, y, -pt.y));
    }
    if (currentPath.length >= 2) paths3D.push(currentPath);
  }

  return paths3D;
};

/**
 * Computes frequency-synchronized 2-plane Fourier epicycles for Dual-Word Illusion:
 * - backFourier drives the Back Wall (X, Y) epicycles spelling `backWord`
 * - floorFourier drives the Floor (X, Z) epicycles spelling `floorWord`
 *
 * Harmonics are ordered in conjugate (+/-freq) pairs sorted by combined 3D energy,
 * guaranteeing that Re(back(t)) === Re(floor(t)) === x(t) identically for any harmonic count!
 */
export const generateDualWordFourierData = (
  backWord: string,
  floorWord: string,
  fontStyle: TextFontStyle = TextFontStyle.Architectural,
  scale: number = 1,
  maxSamples: number = 360
): {
  backFourier: Complex[];
  floorFourier: Complex[];
  forwardRatio: number;
  activeRanges: [number, number][];
} => {
  const rawPaths = generateDualWord3DPaths(backWord, floorWord, fontStyle, scale);
  if (rawPaths.length === 0) {
    return { backFourier: [], floorFourier: [], forwardRatio: 1, activeRanges: [] };
  }

  // Sort all strokes strictly left-to-right by their starting X so the pen only moves forward!
  const paths = [...rawPaths].sort((a, b) => (a[0]?.x ?? 0) - (b[0]?.x ?? 0));

  // Build a smoothly bridged closed 3D loop, recording exact active stroke intervals (excluding bridges)
  const loop3D: THREE.Vector3[] = [];
  const rawRanges: [number, number][] = [];
  const bridgeSteps = 6;
  const appendBridge = (a: THREE.Vector3, b: THREE.Vector3, steps: number) => {
    for (let s = 1; s < steps; s++) {
      loop3D.push(new THREE.Vector3().lerpVectors(a, b, s / steps));
    }
  };

  paths.forEach((p, idx) => {
    if (p.length === 0) return;
    if (idx > 0 && loop3D.length > 0) {
      appendBridge(loop3D[loop3D.length - 1], p[0], bridgeSteps);
    }
    const startIdx = loop3D.length;
    for (const pt of p) loop3D.push(pt);
    const endIdx = loop3D.length - 1;
    if (endIdx > startIdx) {
      rawRanges.push([startIdx, endIdx]);
    }
  });

  const forwardCount = loop3D.length;

  // Smooth return bridge (excluded from visible playback via activeRanges)
  if (loop3D.length > 2) {
    const returnSteps = Math.max(14, Math.round(forwardCount * 0.1));
    appendBridge(loop3D[loop3D.length - 1], loop3D[0], returnSteps);
  }

  const totalLen = Math.max(1, loop3D.length);
  const forwardRatio = Math.min(0.98, Math.max(0.5, (forwardCount - 1) / totalLen));
  const activeRanges: [number, number][] = rawRanges.map(([s, e]) => [s / totalLen, e / totalLen]);

  let sampled = loop3D;
  if (loop3D.length > maxSamples) {
    const step = loop3D.length / maxSamples;
    sampled = [];
    for (let i = 0; i < maxSamples; i++) {
      sampled.push(loop3D[Math.floor(i * step)]);
    }
  }

  const rawBack = dft(sampled.map((p) => ({ x: p.x, y: p.y })));
  const rawFloor = dft(sampled.map((p) => ({ x: p.x, y: p.z })));

  // Index by frequency so we can group conjugate pairs (+f, -f) and sort by total 3D energy
  const backByFreq = new Map<number, Complex>();
  const floorByFreq = new Map<number, Complex>();
  rawBack.forEach((c) => backByFreq.set(c.freq, c));
  rawFloor.forEach((c) => floorByFreq.set(c.freq, c));

  const visited = new Set<number>();
  const groups: { energy: number; freqs: number[] }[] = [];

  for (const freq of backByFreq.keys()) {
    if (visited.has(freq)) continue;
    const negFreq = -freq;
    const freqs =
      negFreq !== freq && backByFreq.has(negFreq) ? [freq, negFreq] : [freq];
    freqs.forEach((f) => visited.add(f));

    let energy = 0;
    for (const f of freqs) {
      const b = backByFreq.get(f);
      const fl = floorByFreq.get(f);
      energy += (b ? b.amp * b.amp : 0) + (fl ? fl.amp * fl.amp : 0);
    }
    groups.push({ energy, freqs });
  }

  groups.sort((a, b) => b.energy - a.energy);

  const backFourier: Complex[] = [];
  const floorFourier: Complex[] = [];
  for (const g of groups) {
    for (const f of g.freqs) {
      const b = backByFreq.get(f);
      const fl = floorByFreq.get(f);
      if (b && fl) {
        backFourier.push(b);
        floorFourier.push(fl);
      }
    }
  }

  return { backFourier, floorFourier, forwardRatio, activeRanges };
};

/**
 * Computes the optimal number of Fourier epicycles for a word (or dual-word pair)
 * using cumulative spectral energy (Parseval's theorem).
 * Picks the smallest conjugate-aligned harmonic count capturing `targetEnergyRatio` of energy.
 */
export const computeOptimalEpicycleCount = (
  primary: Complex[],
  secondary: Complex[] = [],
  targetEnergyRatio: number = 0.996
): number => {
  if (primary.length === 0) return 36;

  let totalEnergy = 0;
  for (let i = 0; i < primary.length; i++) {
    const e1 = primary[i].amp * primary[i].amp;
    const e2 = i < secondary.length ? secondary[i].amp * secondary[i].amp : 0;
    totalEnergy += e1 + e2;
  }

  if (totalEnergy <= 1e-6) return Math.min(36, primary.length);

  let cumulative = 0;
  let optimal = primary.length;
  for (let i = 0; i < primary.length; i++) {
    const e1 = primary[i].amp * primary[i].amp;
    const e2 = i < secondary.length ? secondary[i].amp * secondary[i].amp : 0;
    cumulative += e1 + e2;
    if (cumulative / totalEnergy >= targetEnergyRatio) {
      optimal = i + 1;
      break;
    }
  }

  // Keep odd count (1 DC + N conjugate +/-f pairs) and clamp to practical range
  const clamped = Math.max(19, Math.min(221, Math.min(optimal, primary.length)));
  return clamped % 2 === 0 && clamped < primary.length ? clamped + 1 : clamped;
};

