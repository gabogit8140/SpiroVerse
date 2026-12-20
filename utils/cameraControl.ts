import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CameraPreset } from '../types';

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * Returns ideal camera position & look-at target for each 2-Walls-and-Floor view preset.
 */
export function getCameraPresetPose(
  preset: CameraPreset,
  distToFitGlobal: number,
  floorY: number
): CameraPose {
  const dist = Math.max(260, distToFitGlobal * 1.15);
  const centerY = floorY * 0.25;

  switch (preset) {
    case CameraPreset.BackWall:
      // Straight-on view facing the Back Wall (X-Y plane)
      return {
        position: new THREE.Vector3(0, 10, dist * 1.05),
        target: new THREE.Vector3(0, 0, 0),
      };
    case CameraPreset.SideWall:
      // Straight-on view facing the Side Wall (Z-Y plane)
      return {
        position: new THREE.Vector3(dist * 1.05, 10, 0),
        target: new THREE.Vector3(0, 0, 0),
      };
    case CameraPreset.Floor:
      // Top-down view looking directly at the Floor (X-Z plane)
      return {
        position: new THREE.Vector3(0, dist * 1.15, 4),
        target: new THREE.Vector3(0, floorY * 0.4, 0),
      };
    case CameraPreset.Hero:
    default:
      // Elevated 3/4 isometric-style angle framing Back Wall, Side Wall, 3D Sculpture, AND Floor together
      return {
        position: new THREE.Vector3(dist * 0.82, dist * 0.82, dist * 1.05),
        target: new THREE.Vector3(-dist * 0.06, floorY * 0.45, -dist * 0.06),
      };
  }
}

interface SmoothCameraTransitionProps {
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  targetPose: CameraPose | null;
  delta: number;
}

/**
 * Smoothly glides the camera toward a target pose. Returns true once settled.
 */
export function stepCameraTransition({
  camera,
  controls,
  targetPose,
  delta,
}: SmoothCameraTransitionProps): boolean {
  if (!targetPose) return true;

  const alpha = 1 - Math.exp(-5.5 * Math.min(delta, 0.1));
  camera.position.lerp(targetPose.position, alpha);
  controls.target.lerp(targetPose.target, alpha);
  controls.update();

  const posDist = camera.position.distanceTo(targetPose.position);
  const tgtDist = controls.target.distanceTo(targetPose.target);
  return posDist < 1.5 && tgtDist < 1.5;
}

/**
 * Smoothstep easing for silky cinematic transitions.
 */
function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Cinematic 3-Plane Auto-Orbit Finale:
 * Smoothly tours 3/4 Hero -> Back Wall (straight-on) -> Top-Down Floor View -> Side Wall -> 3/4 Hero
 * so both words/projections are clearly revealed during every turn!
 */
export function stepAutoOrbit(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  orbitTime: number,
  distToFitGlobal: number,
  floorY: number,
  delta: number,
  cycleDuration: number = 16.0
): void {
  const hero = getCameraPresetPose(CameraPreset.Hero, distToFitGlobal, floorY);
  const back = getCameraPresetPose(CameraPreset.BackWall, distToFitGlobal, floorY);
  const floor = getCameraPresetPose(CameraPreset.Floor, distToFitGlobal, floorY);
  const side = getCameraPresetPose(CameraPreset.SideWall, distToFitGlobal, floorY);

  // Seamless showcase cycle passing directly through Back Wall, Floor, and Side Wall views
  const u = (orbitTime % Math.max(1.0, cycleDuration)) / Math.max(1.0, cycleDuration);

  const waypoints: { t: number; pose: CameraPose }[] = [
    { t: 0.0, pose: hero },
    { t: 0.22, pose: back },
    { t: 0.30, pose: back }, // Brief hold on Back Wall word
    { t: 0.54, pose: floor },
    { t: 0.64, pose: floor }, // Brief hold directly over Floor word!
    { t: 0.84, pose: side },
    { t: 1.0, pose: hero },
  ];

  let segIdx = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    if (u >= waypoints[i].t && u <= waypoints[i + 1].t) {
      segIdx = i;
      break;
    }
  }

  const w0 = waypoints[segIdx];
  const w1 = waypoints[segIdx + 1];
  const localT = smoothstep((u - w0.t) / Math.max(1e-4, w1.t - w0.t));

  const desiredPos = new THREE.Vector3().lerpVectors(w0.pose.position, w1.pose.position, localT);
  const desiredTarget = new THREE.Vector3().lerpVectors(w0.pose.target, w1.pose.target, localT);

  // Smoothly blend camera toward the tour curve so entering/leaving auto-orbit never snaps
  const blend = 1 - Math.exp(-3.5 * Math.min(delta, 0.1));
  camera.position.lerp(desiredPos, blend);
  controls.target.lerp(desiredTarget, blend);
  controls.update();
}
