import { z } from 'zod';
import {
  ColorMode,
  DEFAULT_CONFIG,
  GeneratorMode,
  RenderMode,
  ShapeType,
  SpiroConfig,
  SpiroType,
  TextFontStyle,
  TextModeStyle,
  ZModulationType,
} from '../types';

export const SpiroConfigSchema = z.object({
  renderMode: z.nativeEnum(RenderMode).default(DEFAULT_CONFIG.renderMode),
  generatorMode: z.nativeEnum(GeneratorMode).default(DEFAULT_CONFIG.generatorMode),
  type: z.nativeEnum(SpiroType).default(DEFAULT_CONFIG.type),
  statorShape: z.nativeEnum(ShapeType).default(DEFAULT_CONFIG.statorShape),
  rotorShape: z.nativeEnum(ShapeType).default(DEFAULT_CONFIG.rotorShape),
  outerRadius: z.number().min(20).max(250).default(DEFAULT_CONFIG.outerRadius),
  innerRadius: z.number().min(5).max(200).default(DEFAULT_CONFIG.innerRadius),
  penOffset: z.number().min(0).max(200).default(DEFAULT_CONFIG.penOffset),
  resolution: z.number().min(0.5).max(10).default(DEFAULT_CONFIG.resolution),
  rotations: z.number().min(1).max(60).default(DEFAULT_CONFIG.rotations),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default(DEFAULT_CONFIG.color),
  colorMode: z.nativeEnum(ColorMode).default(DEFAULT_CONFIG.colorMode),
  lineWidth: z.number().min(0.5).max(20).default(DEFAULT_CONFIG.lineWidth),
  opacity: z.number().min(0.1).max(1).default(DEFAULT_CONFIG.opacity),
  drawSpeed: z.number().min(0.1).max(50).default(DEFAULT_CONFIG.drawSpeed),

  zAmplitude: z.number().min(0).max(150).default(DEFAULT_CONFIG.zAmplitude),
  zFrequency: z.number().min(0.5).max(20).default(DEFAULT_CONFIG.zFrequency),
  zModulationType: z.nativeEnum(ZModulationType).default(DEFAULT_CONFIG.zModulationType),

  zAmplitude2: z.number().min(0).max(150).default(DEFAULT_CONFIG.zAmplitude2),
  zFrequency2: z.number().min(0.5).max(20).default(DEFAULT_CONFIG.zFrequency2),
  zModulationType2: z.nativeEnum(ZModulationType).default(DEFAULT_CONFIG.zModulationType2),

  perspective: z.boolean().default(DEFAULT_CONFIG.perspective),
  showProjection: z.boolean().default(DEFAULT_CONFIG.showProjection),
  showTrace: z.boolean().default(DEFAULT_CONFIG.showTrace),
  fourierCount: z.number().int().min(1).max(200).default(DEFAULT_CONFIG.fourierCount),

  textPhrase: z.string().max(16).default(DEFAULT_CONFIG.textPhrase),
  textPhraseFloor: z.string().max(16).default(DEFAULT_CONFIG.textPhraseFloor),
  textModeStyle: z.nativeEnum(TextModeStyle).default(DEFAULT_CONFIG.textModeStyle),
  textFontStyle: z.nativeEnum(TextFontStyle).default(DEFAULT_CONFIG.textFontStyle),
  calligraphicWidth: z.boolean().default(DEFAULT_CONFIG.calligraphicWidth),
  dualWordFourier: z.boolean().default(DEFAULT_CONFIG.dualWordFourier),

  sequenceEnabled: z.boolean().default(DEFAULT_CONFIG.sequenceEnabled),
  sequenceItems: z
    .array(
      z.object({
        id: z.string().max(32),
        backWord: z.string().max(16),
        floorWord: z.string().max(16),
      })
    )
    .max(12)
    .default(DEFAULT_CONFIG.sequenceItems),
  sequenceHoldSeconds: z.number().min(2).max(20).default(DEFAULT_CONFIG.sequenceHoldSeconds),

  bloomEnabled: z.boolean().default(DEFAULT_CONFIG.bloomEnabled),
  bloomStrength: z.number().min(0).max(2).default(DEFAULT_CONFIG.bloomStrength),
  autoOrbitOnFinish: z.boolean().default(DEFAULT_CONFIG.autoOrbitOnFinish),

  videoFormat: z.string().default(DEFAULT_CONFIG.videoFormat),
});

/**
 * Encodes a SpiroConfig into a URL-safe base64 hash string.
 */
export function encodeConfigToHash(config: SpiroConfig): string {
  try {
    const json = JSON.stringify(config);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `#cfg=${base64}`;
  } catch {
    return '';
  }
}

/**
 * Safely parses and validates a SpiroConfig from a URL hash using Zod.
 * Returns null if no valid config hash is present.
 */
export function decodeConfigFromHash(hash: string): SpiroConfig | null {
  if (!hash || !hash.startsWith('#cfg=')) return null;
  try {
    const raw = hash.slice(5).replace(/-/g, '+').replace(/_/g, '/');
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    const validated = SpiroConfigSchema.safeParse(parsed);
    if (!validated.success) return null;
    return validated.data;
  } catch {
    return null;
  }
}
