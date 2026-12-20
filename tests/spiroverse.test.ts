import { describe, it, expect } from 'vitest';
import {
  DEFAULT_CONFIG,
  GeneratorMode,
  TextFontStyle,
  TextModeStyle,
} from '../types';
import {
  computeOptimalEpicycleCount,
  generateDualWord3DPaths,
  generateDualWordFourierData,
  generateTextPath,
  generateTextStrokes,
} from '../utils/textUtils';
import { generate3DSceneData } from '../utils/generator3D';
import { decodeConfigFromHash, encodeConfigToHash } from '../utils/configShare';
import { buildOBJString, buildSVGString } from '../utils/exporters';
import { dft } from '../utils/math';

describe('Vector Font & 3-Plane Letter Engine', () => {
  it('generates clean centered strokes for upright text in all font styles', () => {
    for (const style of Object.values(TextFontStyle)) {
      const strokes = generateTextStrokes('SPIRO', 1.0, style);
      expect(strokes.length).toBeGreaterThanOrEqual(5);
      for (const s of strokes) {
        expect(s.points.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('generates exact 3D Dual-Word paths covering both Back Wall and Floor words without repeating letters or branch-jump artifacts', () => {
    const paths = generateDualWord3DPaths('FRANCOIS', 'GABOREL', TextFontStyle.Architectural, 1.0);
    expect(paths.length).toBeGreaterThanOrEqual(10);

    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    let maxSingleSegmentJump = 0;

    for (const path of paths) {
      for (let i = 0; i < path.length; i++) {
        const pt = path[i];
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
        if (pt.z < minZ) minZ = pt.z;
        if (pt.z > maxZ) maxZ = pt.z;
        if (i > 0) {
          const prev = path[i - 1];
          const jump = Math.max(Math.abs(pt.y - prev.y), Math.abs(pt.z - prev.z));
          if (jump > maxSingleSegmentJump) maxSingleSegmentJump = jump;
        }
      }
    }

    // Both Back Wall (Y) and Floor (Z) should span full letter height (~95 units)
    expect(maxY - minY).toBeGreaterThan(80);
    expect(maxZ - minZ).toBeGreaterThan(80);
    // No discontinuous branch-jump lines across empty space
    expect(maxSingleSegmentJump).toBeLessThanOrEqual(12);
  });

  it('produces X-synchronized Back Wall and Floor Fourier epicycles for Dual-Word Fourier mode', () => {
    const { backFourier, floorFourier } = generateDualWordFourierData(
      'SPIRO',
      'VERSE',
      TextFontStyle.Architectural,
      1.0,
      180
    );
    expect(backFourier.length).toBeGreaterThan(20);
    expect(backFourier.length).toBe(floorFourier.length);

    // Verify Re(Back(t)) === Re(Floor(t)) at any t when summing conjugate pairs
    const K = Math.min(61, backFourier.length); // 1 DC + 30 conjugate pairs
    const t = 1.234;
    let xBack = 0;
    let xFloor = 0;
    for (let i = 0; i < K; i++) {
      xBack += backFourier[i].amp * Math.cos(backFourier[i].freq * t + backFourier[i].phase);
      xFloor += floorFourier[i].amp * Math.cos(floorFourier[i].freq * t + floorFourier[i].phase);
    }
    expect(Math.abs(xBack - xFloor)).toBeLessThan(1e-6);

    // Optimal epicycle count should adapt to text complexity and stay odd/bounded
    const shortData = generateDualWordFourierData('HI', '3D', TextFontStyle.Architectural, 1.0, 180);
    const optShort = computeOptimalEpicycleCount(shortData.backFourier, shortData.floorFourier);
    const optLong = computeOptimalEpicycleCount(backFourier, floorFourier);
    expect(optShort).toBeGreaterThanOrEqual(19);
    expect(optLong).toBeGreaterThanOrEqual(optShort);
  });

  it('generates valid 3D scene data for all 3 letter modes and Spirograph mode', () => {
    const textPoints = generateTextPath('WAVE', 1.0, TextFontStyle.Calligraphy);
    const fourier = dft(textPoints.filter((_, i) => i % 2 === 0));

    for (const mode of Object.values(TextModeStyle)) {
      const scene = generate3DSceneData(
        {
          ...DEFAULT_CONFIG,
          generatorMode: GeneratorMode.Text,
          textModeStyle: mode,
          textPhrase: 'WAVE',
          textPhraseFloor: 'ART!',
        },
        fourier
      );
      expect(scene.positions.length).toBeGreaterThan(30);
      expect(scene.paths.length).toBeGreaterThan(0);
      expect(scene.pointsBack.length).toBe(scene.positions.length / 3);
      expect(scene.pointsSide.length).toBe(scene.positions.length / 3);
    }

    const spiroScene = generate3DSceneData({
      ...DEFAULT_CONFIG,
      generatorMode: GeneratorMode.Spirograph,
    });
    expect(spiroScene.positions.length).toBeGreaterThan(300);
  });
});

describe('URL Config Sharing (Zod Validation)', () => {
  it('round-trips a SpiroConfig cleanly through URL hash', () => {
    const custom = {
      ...DEFAULT_CONFIG,
      textPhrase: 'HELLO',
      textPhraseFloor: 'WORLD',
      textModeStyle: TextModeStyle.DualWordShadow,
      bloomStrength: 1.1,
    };
    const hash = encodeConfigToHash(custom);
    expect(hash.startsWith('#cfg=')).toBe(true);

    const decoded = decodeConfigFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.textPhrase).toBe('HELLO');
    expect(decoded?.textPhraseFloor).toBe('WORLD');
    expect(decoded?.textModeStyle).toBe(TextModeStyle.DualWordShadow);
    expect(decoded?.bloomStrength).toBe(1.1);
  });

  it('safely rejects invalid or corrupted hashes', () => {
    expect(decodeConfigFromHash('')).toBeNull();
    expect(decodeConfigFromHash('#cfg=!!!not-base64!!!')).toBeNull();
    expect(decodeConfigFromHash('#other=123')).toBeNull();
  });

  it('round-trips chained message sequence config including Canal+ characters', () => {
    const custom = {
      ...DEFAULT_CONFIG,
      sequenceEnabled: true,
      sequenceHoldSeconds: 7.5,
      sequenceItems: [
        { id: 's1', backWord: 'MERRY', floorWord: 'CHRISTMAS' },
        { id: 's2', backWord: 'TO CANAL+', floorWord: 'FINANCE' },
      ],
    };
    const decoded = decodeConfigFromHash(encodeConfigToHash(custom));
    expect(decoded).not.toBeNull();
    expect(decoded?.sequenceEnabled).toBe(true);
    expect(decoded?.sequenceHoldSeconds).toBe(7.5);
    expect(decoded?.sequenceItems).toHaveLength(2);
    expect(decoded?.sequenceItems[1].backWord).toBe('TO CANAL+');

    const paths1 = generateDualWord3DPaths('MERRY', 'CHRISTMAS', TextFontStyle.Architectural, 1.0);
    const paths2 = generateDualWord3DPaths('TO CANAL+', 'FINANCE', TextFontStyle.Architectural, 1.0);
    expect(paths1.length).toBeGreaterThan(5);
    expect(paths2.length).toBeGreaterThan(5);
  });
});

describe('Vector & 3D Exporters', () => {
  it('exports valid SVG and OBJ strings from 3D paths', () => {
    const paths = generateDualWord3DPaths('HI', '3D', TextFontStyle.Architectural, 1.0);
    const svgBack = buildSVGString(paths, 'back', '#38bdf8');
    const svgFloor = buildSVGString(paths, 'floor', '#22d3ee');
    const obj = buildOBJString(paths);

    expect(svgBack).toContain('<svg');
    expect(svgBack).toContain('<path d="M');
    expect(svgFloor).toContain('<svg');
    expect(obj).toContain('o SpiroVersePattern');
    expect(obj).toContain('\nv ');
    expect(obj).toContain('\nl ');
  });
});
