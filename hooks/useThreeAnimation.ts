import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {
  SpiroConfig,
  MechanicsRefs,
  Complex,
  TubeRange,
  ProjectionRange,
  CameraPreset,
} from '../types';
import { PathPoint } from '../utils/geometry';
import {
  CameraPose,
  getCameraPresetPose,
  stepAutoOrbit,
  stepCameraTransition,
} from '../utils/cameraControl';
import {
  updateMechanics,
  updateTraceDrawRange,
  updateProjectionDrawRange,
} from '../utils/three/animationHelper';

interface UseThreeAnimationProps {
  scene: THREE.Scene | null;
  camera: THREE.PerspectiveCamera | null;
  renderer: THREE.WebGLRenderer | null;
  composer: EffectComposer | null;
  controls: OrbitControls | null;
  config: SpiroConfig;
  isPlaying: boolean;
  positions: number[];
  mechanics: MechanicsRefs | null;
  line: THREE.Mesh | null;
  geo2D: THREE.BufferGeometry | null;
  sideShadowLine: THREE.LineSegments | null;
  backShadowLine: THREE.LineSegments | null;
  ranges: TubeRange[];
  projectionRanges: ProjectionRange[];
  floorY: number;
  wallOffset: number;
  globalRadius: number;
  fourierData: Complex[];
  dualBackFourier?: Complex[];
  dualFloorFourier?: Complex[];
  fourierMaxAngle?: number;
  pointAngles?: number[];
  calculatedStatorLength: number;
  statorPath: PathPoint[];
  rotorPath: PathPoint[];
  onProgress?: (val: number) => void;
  onStop?: () => void;
  onSequenceStepComplete?: () => void;
  redrawTrigger: number;
  scrubProgress: number | null;
  cameraPreset: CameraPreset;
  cameraPresetTrigger: number;
}

export const useThreeAnimation = ({
  scene,
  camera,
  renderer,
  composer,
  controls,
  config,
  isPlaying,
  positions,
  mechanics,
  line,
  geo2D,
  sideShadowLine,
  backShadowLine,
  ranges,
  projectionRanges,
  floorY,
  wallOffset,
  globalRadius,
  fourierData,
  dualBackFourier = [],
  dualFloorFourier = [],
  fourierMaxAngle = Math.PI * 2,
  pointAngles = [],
  calculatedStatorLength,
  statorPath,
  rotorPath,
  onProgress,
  onStop,
  onSequenceStepComplete,
  redrawTrigger,
  scrubProgress,
  cameraPreset,
  cameraPresetTrigger,
}: UseThreeAnimationProps) => {
  const drawingProgress = useRef(0);
  const animationFrameId = useRef(0);
  const lastProgressReportRef = useRef(-1);
  const wasCompleteRef = useRef(false);
  const lastRedrawTriggerRef = useRef(redrawTrigger);
  const cameraTargetPoseRef = useRef<CameraPose | null>(null);
  const userInteractingRef = useRef(false);
  const hasAutoPositionedRef = useRef(false);
  const orbitTimeRef = useRef(0);
  const sequenceFiredRef = useRef(false);

  // Stop automated camera transition/orbit immediately when user drags
  useEffect(() => {
    if (!controls) return;
    const onStart = () => {
      userInteractingRef.current = true;
      cameraTargetPoseRef.current = null;
    };
    const onEnd = () => {
      userInteractingRef.current = false;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    return () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
    };
  }, [controls]);

  // Trigger smooth camera preset glide when user clicks a view pill or on first mount
  useEffect(() => {
    if (!camera || !controls) return;
    const vFOV = (45 * Math.PI) / 180;
    const aspect = Math.max(0.5, window.innerWidth / Math.max(1, window.innerHeight));
    const distToFitGlobal =
      (globalRadius * 1.45) / (Math.min(aspect, 1.1) * Math.tan(vFOV / 2));

    if (!hasAutoPositionedRef.current) {
      const pose = getCameraPresetPose(cameraPreset, distToFitGlobal, floorY);
      camera.position.copy(pose.position);
      controls.target.copy(pose.target);
      controls.update();
      hasAutoPositionedRef.current = true;
    } else if (cameraPresetTrigger > 0) {
      cameraTargetPoseRef.current = getCameraPresetPose(
        cameraPreset,
        distToFitGlobal,
        floorY
      );
    }
  }, [camera, controls, cameraPreset, cameraPresetTrigger, globalRadius, floorY]);

  // Reset or soft-update progress when geometry changes
  useEffect(() => {
    const totalPoints = positions.length / 3;
    if (redrawTrigger !== lastRedrawTriggerRef.current) {
      lastRedrawTriggerRef.current = redrawTrigger;
      drawingProgress.current = 0;
      wasCompleteRef.current = false;
      orbitTimeRef.current = 0;
      sequenceFiredRef.current = false;
    } else if (wasCompleteRef.current && totalPoints > 0) {
      drawingProgress.current = totalPoints - 1;
    } else {
      drawingProgress.current = 0;
    }
  }, [positions, redrawTrigger]);

  // Apply external timeline scrub immediately
  useEffect(() => {
    if (scrubProgress !== null) {
      const totalPoints = Math.max(1, positions.length / 3);
      drawingProgress.current = (scrubProgress / 100) * (totalPoints - 1);
      wasCompleteRef.current = scrubProgress >= 99.9;
    }
  }, [scrubProgress, positions.length]);

  useEffect(() => {
    if (!scene || !camera || !renderer || !controls || !mechanics) return;

    const totalPoints = Math.floor(positions.length / 3);
    const dynamicSpeed = Math.max(1, totalPoints / 420) * config.drawSpeed * 0.25;

    const getInterpolatedPos = (idx: number): THREE.Vector3 => {
      if (totalPoints === 0) return new THREE.Vector3();
      const clamped = Math.max(0, Math.min(totalPoints - 1, idx));
      const i = Math.floor(clamped);
      const next = Math.min(totalPoints - 1, i + 1);
      const t = clamped - i;
      const i1 = i * 3;
      const i2 = next * 3;
      return new THREE.Vector3(
        positions[i1] + (positions[i2] - positions[i1]) * t,
        positions[i1 + 1] + (positions[i2 + 1] - positions[i1 + 1]) * t,
        positions[i1 + 2] + (positions[i2 + 2] - positions[i1 + 2]) * t
      );
    };

    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.1);

      if (totalPoints > 1) {
        if (isPlaying && scrubProgress === null) {
          if (drawingProgress.current < totalPoints - 1) {
            drawingProgress.current = Math.min(
              totalPoints - 1,
              drawingProgress.current + dynamicSpeed * (delta * 60)
            );
            if (drawingProgress.current >= totalPoints - 1) {
              wasCompleteRef.current = true;
            }
          } else {
            wasCompleteRef.current = true;
          }
        }

        const progress = drawingProgress.current;
        const progressRatio = progress / Math.max(1, totalPoints - 1);
        const currentPenPos = getInterpolatedPos(progress);

        // Update 3D tube visibility & draw range
        if (line) {
          line.visible = config.showTrace;
          updateTraceDrawRange(line, ranges, progress, mechanics);
        }

        // Update Floor, Side Wall, and Back Wall shadow projections
        updateProjectionDrawRange(
          [geo2D ?? undefined, sideShadowLine?.geometry, backShadowLine?.geometry],
          projectionRanges,
          progress
        );

        // Update mechanical pen, dots, laser projectors, and epicycles/waves
        const normalizedT = progressRatio * Math.PI * 2;
        let activeEpicycleAngle = progressRatio * fourierMaxAngle;
        if (pointAngles.length > 0) {
          const clampedIdx = Math.max(0, Math.min(pointAngles.length - 1, progress));
          const i0 = Math.floor(clampedIdx);
          const i1 = Math.min(pointAngles.length - 1, i0 + 1);
          const frac = clampedIdx - i0;
          activeEpicycleAngle = pointAngles[i0] + (pointAngles[i1] - pointAngles[i0]) * frac;
        }
        updateMechanics(
          mechanics,
          config,
          currentPenPos,
          floorY,
          wallOffset,
          normalizedT,
          fourierData,
          statorPath,
          rotorPath,
          calculatedStatorLength,
          progressRatio,
          dualBackFourier,
          dualFloorFourier,
          activeEpicycleAngle
        );

        // Hide pen tip, lasers, and epicycles/gears once finished so the final artwork & shadows shine cleanly
        const isDone = progress >= totalPoints - 1 && scrubProgress === null;
        if (mechanics.penGroup) mechanics.penGroup.visible = !isDone;
        if (mechanics.xProjector) mechanics.xProjector.visible = config.showProjection && !isDone;
        if (mechanics.zProjector) mechanics.zProjector.visible = config.showProjection && !isDone;
        if (mechanics.heightLine) mechanics.heightLine.visible = config.showProjection && !isDone;
        if (mechanics.connectorLine) mechanics.connectorLine.visible = config.showProjection && !isDone;
        if (mechanics.backDot) mechanics.backDot.visible = config.showProjection && !isDone;
        if (mechanics.sideDot) mechanics.sideDot.visible = config.showProjection && !isDone;
        if (mechanics.floorDot) mechanics.floorDot.visible = config.showProjection && !isDone;
        if (mechanics.backEpicyclesGroup) mechanics.backEpicyclesGroup.visible = config.showProjection && !isDone;
        if (mechanics.floorEpicyclesGroup) mechanics.floorEpicyclesGroup.visible = config.showProjection && !isDone;
        if (mechanics.backWallGroup && isDone) mechanics.backWallGroup.visible = false;
        if (mechanics.sideWallGroup && isDone) mechanics.sideWallGroup.visible = false;
        if (mechanics.statorLine) mechanics.statorLine.visible = !isDone;
        if (mechanics.rotorLine) mechanics.rotorLine.visible = !isDone;
        if (mechanics.armLine) mechanics.armLine.visible = !isDone;

        // Report progress throttled
        const pct = Math.round(progressRatio * 100);
        if (onProgress && pct !== lastProgressReportRef.current) {
          lastProgressReportRef.current = pct;
          onProgress(pct);
        }

        // Advance hold timer when finished (used for auto-orbit & chained message sequence)
        if (isDone && isPlaying) {
          orbitTimeRef.current += delta;
          if (
            config.sequenceEnabled &&
            onSequenceStepComplete &&
            !sequenceFiredRef.current &&
            orbitTimeRef.current >= config.sequenceHoldSeconds
          ) {
            sequenceFiredRef.current = true;
            onSequenceStepComplete();
          }
        }

        // Camera preset glide or cinematic 3-plane auto-orbit finale (Hero -> Back Wall -> Floor -> Side Wall)
        if (cameraTargetPoseRef.current) {
          const settled = stepCameraTransition({
            camera,
            controls,
            targetPose: cameraTargetPoseRef.current,
            delta,
          });
          if (settled) cameraTargetPoseRef.current = null;
        } else if (
          isDone &&
          config.autoOrbitOnFinish &&
          isPlaying &&
          !userInteractingRef.current
        ) {
          const vFOV = (45 * Math.PI) / 180;
          const aspect = Math.max(0.5, window.innerWidth / Math.max(1, window.innerHeight));
          const distToFitGlobal =
            (globalRadius * 1.45) / (Math.min(aspect, 1.1) * Math.tan(vFOV / 2));
          const tourDuration = config.sequenceEnabled ? config.sequenceHoldSeconds : 16.0;
          stepAutoOrbit(camera, controls, orbitTimeRef.current, distToFitGlobal, floorY, delta, tourDuration);
        } else {
          controls.update();
        }
      } else {
        controls.update();
      }

      if (config.bloomEnabled && composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId.current);
    };
  }, [
    scene,
    camera,
    renderer,
    composer,
    controls,
    config,
    isPlaying,
    positions,
    mechanics,
    line,
    geo2D,
    sideShadowLine,
    backShadowLine,
    ranges,
    projectionRanges,
    floorY,
    wallOffset,
    fourierData,
    dualBackFourier,
    dualFloorFourier,
    fourierMaxAngle,
    pointAngles,
    calculatedStatorLength,
    statorPath,
    rotorPath,
    onProgress,
    onStop,
    onSequenceStepComplete,
    scrubProgress,
  ]);
};
