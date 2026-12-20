import * as THREE from 'three';

export enum ColorMode {
  Solid = 'SOLID',
  Gradient = 'GRADIENT',
  Rainbow = 'RAINBOW',
}

export enum SpiroType {
  Hypotrochoid = 'INSIDE',
  Epitrochoid = 'OUTSIDE',
}

export enum RenderMode {
  TwoD = '2D',
  ThreeD = '3D',
}

export enum GeneratorMode {
  Spirograph = 'SPIROGRAPH',
  Fourier = 'FOURIER',
  Text = 'TEXT',
}

export enum TextModeStyle {
  Upright3Plane = 'UPRIGHT_3PLANE',
  DualWordShadow = 'DUAL_WORD',
  FourierEpicycle = 'FOURIER_EPICYCLE',
}

export enum TextFontStyle {
  Architectural = 'ARCHITECTURAL',
  Calligraphy = 'CALLIGRAPHY',
  NeonMono = 'NEON_MONO',
}

export enum CameraPreset {
  Hero = 'HERO',
  BackWall = 'BACK_WALL',
  SideWall = 'SIDE_WALL',
  Floor = 'FLOOR',
}

export enum ShapeType {
  Circle = 'CIRCLE',
  Square = 'SQUARE',
  Triangle = 'TRIANGLE',
  Stadium = 'STADIUM',
  Star = 'STAR',
  Hexagon = 'HEXAGON',
  Flower = 'FLOWER',
  Line = 'LINE',
  Cross = 'CROSS',
  Figure8 = 'FIGURE8',
  Spiral = 'SPIRAL',
}

export enum ZModulationType {
  None = 'NONE',
  Sine = 'SINE',
  Fourier = 'FOURIER',
}

export interface Complex {
  re: number;
  im: number;
  freq: number;
  amp: number;
  phase: number;
}

export interface TubeRange {
  pStart: number;
  pEnd: number;
  gStart: number;
  gEnd: number;
}

export interface ProjectionRange {
  start: number;
  end: number;
  vStart: number;
  vEnd: number;
}

export interface MessageSequenceItem {
  id: string;
  backWord: string;
  floorWord: string;
}

export interface SpiroConfig {
  renderMode: RenderMode;
  generatorMode: GeneratorMode;
  type: SpiroType;
  statorShape: ShapeType;
  rotorShape: ShapeType;
  outerRadius: number;
  innerRadius: number;
  penOffset: number;
  resolution: number;
  rotations: number;
  color: string;
  colorMode: ColorMode;
  lineWidth: number;
  opacity: number;
  drawSpeed: number;

  // Primary Z Modulation (Back Wall)
  zAmplitude: number;
  zFrequency: number;
  zModulationType: ZModulationType;

  // Secondary Z Modulation (Side Wall)
  zAmplitude2: number;
  zFrequency2: number;
  zModulationType2: ZModulationType;

  perspective: boolean;
  showProjection: boolean;
  showTrace: boolean;
  fourierCount: number;

  // Letter Drawing (2 Walls & Floor)
  textPhrase: string;
  textPhraseFloor: string;
  textModeStyle: TextModeStyle;
  textFontStyle: TextFontStyle;
  calligraphicWidth: boolean;
  dualWordFourier: boolean;

  // Chained Message Sequence (Multi-Scene Video)
  sequenceEnabled: boolean;
  sequenceItems: MessageSequenceItem[];
  sequenceHoldSeconds: number;

  // Visuals & Camera
  bloomEnabled: boolean;
  bloomStrength: number;
  autoOrbitOnFinish: boolean;

  videoFormat: string;
}

export const DEFAULT_CONFIG: SpiroConfig = {
  renderMode: RenderMode.ThreeD,
  generatorMode: GeneratorMode.Text,
  type: SpiroType.Hypotrochoid,
  statorShape: ShapeType.Circle,
  rotorShape: ShapeType.Circle,
  outerRadius: 100,
  innerRadius: 35,
  penOffset: 45,
  resolution: 2,
  rotations: 15,
  color: '#00ffcc',
  colorMode: ColorMode.Rainbow,
  lineWidth: 3,
  opacity: 0.95,
  drawSpeed: 5,

  // Wave 1 (Back Wall / Vertical)
  zAmplitude: 35,
  zFrequency: 3,
  zModulationType: ZModulationType.Sine,

  // Wave 2 (Side Wall / Depth)
  zAmplitude2: 45,
  zFrequency2: 2,
  zModulationType2: ZModulationType.Sine,

  perspective: true,
  showProjection: true,
  showTrace: true,
  fourierCount: 36,

  textPhrase: 'SPIRO',
  textPhraseFloor: 'VERSE',
  textModeStyle: TextModeStyle.Upright3Plane,
  textFontStyle: TextFontStyle.Calligraphy,
  calligraphicWidth: true,
  dualWordFourier: false,

  sequenceEnabled: false,
  sequenceItems: [
    { id: 'msg-1', backWord: 'MERRY', floorWord: 'CHRISTMAS' },
    { id: 'msg-2', backWord: 'TO CANAL+', floorWord: 'FINANCE' },
  ],
  sequenceHoldSeconds: 6,

  bloomEnabled: true,
  bloomStrength: 0.35,
  autoOrbitOnFinish: true,

  videoFormat: 'webm-vp9',
};

export interface EpicycleMeshPair {
  circle: THREE.Line;
  radius: THREE.Line;
}

export interface ZModMeshEntry extends EpicycleMeshPair {
  amp: number;
  freq: number;
  phase: number;
}

export interface MechanicsRefs {
  mechanicsGroup: THREE.Group;
  penGroup: THREE.Group;
  backWallGroup: THREE.Group;
  sideWallGroup: THREE.Group;
  floorEpicyclesGroup?: THREE.Group;
  backEpicyclesGroup?: THREE.Group;
  floorEpicycleMeshes: EpicycleMeshPair[];
  backEpicycleMeshes: EpicycleMeshPair[];
  zModMeshesBack: ZModMeshEntry[];
  zModMeshesSide: ZModMeshEntry[];
  backConnector: THREE.Line;
  sideConnector: THREE.Line;
  connectorLine: THREE.Line;
  statorLine?: THREE.Line;
  rotorLine?: THREE.Line;
  armLine?: THREE.Line;
  xProjector: THREE.Line;
  zProjector: THREE.Line;
  heightLine: THREE.Line;
  sideDot: THREE.Mesh;
  backDot: THREE.Mesh;
  floorDot: THREE.Mesh;
  tipLine: THREE.Line;
}
