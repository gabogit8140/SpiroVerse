import * as THREE from 'three';
import {
  SpiroConfig,
  GeneratorMode,
  TextModeStyle,
  SpiroType,
  MechanicsRefs,
  Complex,
  TubeRange,
  ProjectionRange,
} from '../../types';
import { getPointAt, PathPoint } from '../geometry';

export const updateTraceDrawRange = (
  line: THREE.Mesh | null,
  ranges: TubeRange[],
  progress: number,
  mechanics: MechanicsRefs
) => {
  if (!line) return;

  let drawRangeLimit = 0;

  if (ranges.length > 0) {
    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i];
      if (progress >= r.pStart && progress <= r.pEnd) {
        const localP = progress - r.pStart;
        const fullSegments = Math.floor(localP);
        const indicesPerSegment = 6 * 6;
        drawRangeLimit = Math.min(r.gEnd, r.gStart + fullSegments * indicesPerSegment);
        if (mechanics.tipLine) mechanics.tipLine.visible = true;
        break;
      } else if (i < ranges.length - 1 && progress > r.pEnd && progress < ranges[i + 1].pStart) {
        drawRangeLimit = r.gEnd;
        if (mechanics.tipLine) mechanics.tipLine.visible = false;
        break;
      }
    }
    if (progress > ranges[ranges.length - 1].pEnd) {
      drawRangeLimit = ranges[ranges.length - 1].gEnd;
      if (mechanics.tipLine) mechanics.tipLine.visible = false;
    }
  }

  line.geometry.setDrawRange(0, Math.floor(drawRangeLimit));
};

export const updateProjectionDrawRange = (
  geometries: (THREE.BufferGeometry | undefined)[],
  ranges: ProjectionRange[],
  progress: number
) => {
  if (!ranges.length) return;

  let drawCount = 0;

  if (progress >= ranges[ranges.length - 1].end) {
    drawCount = ranges[ranges.length - 1].vEnd;
  } else {
    const range = ranges.find((r) => progress >= r.start && progress <= r.end + 0.001);
    if (range) {
      const localProgress = progress - range.start;
      const pathLength = range.end - range.start;
      if (pathLength > 0) {
        const ratio = Math.max(0, Math.min(1, localProgress / pathLength));
        const localVerts = Math.floor(ratio * (range.vEnd - range.vStart));
        drawCount = range.vStart + (localVerts - (localVerts % 2));
      } else {
        drawCount = range.vStart;
      }
    } else {
      for (let i = ranges.length - 1; i >= 0; i--) {
        if (progress > ranges[i].end) {
          drawCount = ranges[i].vEnd;
          break;
        }
      }
    }
  }

  geometries.forEach((g) => {
    if (g) g.setDrawRange(0, drawCount);
  });
};

export const updateMechanics = (
  mechanics: MechanicsRefs,
  config: SpiroConfig,
  currentPenPos: THREE.Vector3,
  floorY: number,
  wallOffset: number,
  normalizedT: number,
  fourierData: Complex[],
  statorPath: PathPoint[],
  rotorPath: PathPoint[],
  calculatedStatorLength: number,
  progressRatio: number,
  dualBackFourier: Complex[] = [],
  dualFloorFourier: Complex[] = [],
  epicycleAngle: number = 0
) => {
  if (!mechanics.mechanicsGroup) return;

  if (mechanics.penGroup) {
    mechanics.penGroup.position.copy(currentPenPos);
  }

  const showProj = config.showProjection;
  if (mechanics.sideDot) mechanics.sideDot.visible = showProj;
  if (mechanics.backDot) mechanics.backDot.visible = showProj;
  if (mechanics.floorDot) mechanics.floorDot.visible = showProj;
  if (mechanics.xProjector) mechanics.xProjector.visible = showProj;
  if (mechanics.zProjector) mechanics.zProjector.visible = showProj;
  if (mechanics.heightLine) mechanics.heightLine.visible = showProj;
  if (mechanics.connectorLine) mechanics.connectorLine.visible = showProj;

  if (showProj) {
    const sidePos = new THREE.Vector3(-wallOffset + 0.5, currentPenPos.y, currentPenPos.z);
    const backPos = new THREE.Vector3(currentPenPos.x, currentPenPos.y, -wallOffset + 0.5);
    const floorPos = new THREE.Vector3(currentPenPos.x, floorY + 0.5, currentPenPos.z);

    if (mechanics.sideDot) mechanics.sideDot.position.copy(sidePos);
    if (mechanics.backDot) mechanics.backDot.position.copy(backPos);
    if (mechanics.floorDot) mechanics.floorDot.position.copy(floorPos);

    if (mechanics.xProjector) {
      mechanics.xProjector.geometry.setFromPoints([sidePos, currentPenPos]);
      mechanics.xProjector.computeLineDistances();
    }
    if (mechanics.zProjector) {
      mechanics.zProjector.geometry.setFromPoints([backPos, currentPenPos]);
      mechanics.zProjector.computeLineDistances();
    }
    if (mechanics.heightLine) {
      mechanics.heightLine.geometry.setFromPoints([floorPos, currentPenPos]);
    }
    if (mechanics.connectorLine) {
      mechanics.connectorLine.geometry.setFromPoints([floorPos, currentPenPos]);
      mechanics.connectorLine.computeLineDistances();
    }
  }

  // Update Back Wall wave generator rig (for non-Fourier-Text modes)
  const isFourierText =
    config.generatorMode === GeneratorMode.Text &&
    config.textModeStyle === TextModeStyle.FourierEpicycle;
  const isDualWordFourier =
    config.generatorMode === GeneratorMode.Text &&
    config.textModeStyle === TextModeStyle.DualWordShadow &&
    config.dualWordFourier &&
    dualBackFourier.length > 0 &&
    dualFloorFourier.length > 0;

  if (mechanics.backWallGroup) {
    mechanics.backWallGroup.visible =
      showProj && !isFourierText && !isDualWordFourier && mechanics.zModMeshesBack.length > 0;
    if (mechanics.backWallGroup.visible) {
      mechanics.backWallGroup.position.set(wallOffset * 0.72, 0, -wallOffset + 1);
      let bx = 0;
      let by = 0;
      const t1 = normalizedT * config.zFrequency;
      mechanics.zModMeshesBack.forEach((m) => {
        m.circle.position.set(bx, by, 0);
        const angle = m.freq * t1 + m.phase;
        const nx = bx + m.amp * Math.cos(angle);
        const ny = by + m.amp * Math.sin(angle);
        m.radius.geometry.setFromPoints([
          new THREE.Vector3(bx, by, 0),
          new THREE.Vector3(nx, ny, 0),
        ]);
        bx = nx;
        by = ny;
      });
      if (mechanics.backConnector) {
        mechanics.backConnector.geometry.setFromPoints([
          new THREE.Vector3(bx, by, 0),
          new THREE.Vector3(currentPenPos.x - wallOffset * 0.72, currentPenPos.y, 0),
        ]);
        mechanics.backConnector.computeLineDistances();
      }
    }
  }

  // Update Side Wall wave generator rig
  if (mechanics.sideWallGroup) {
    mechanics.sideWallGroup.visible = showProj && mechanics.zModMeshesSide.length > 0;
    if (mechanics.sideWallGroup.visible) {
      mechanics.sideWallGroup.position.set(-wallOffset + 1, 0, wallOffset * 0.72);
      mechanics.sideWallGroup.rotation.y = Math.PI / 2;
      let sx = 0;
      let sy = 0;
      const t2 = normalizedT * config.zFrequency2;
      mechanics.zModMeshesSide.forEach((m) => {
        m.circle.position.set(sx, sy, 0);
        const angle = m.freq * t2 + m.phase;
        const nx = sx + m.amp * Math.cos(angle);
        const ny = sy + m.amp * Math.sin(angle);
        m.radius.geometry.setFromPoints([
          new THREE.Vector3(sx, sy, 0),
          new THREE.Vector3(nx, ny, 0),
        ]);
        sx = nx;
        sy = ny;
      });
      if (mechanics.sideConnector) {
        mechanics.sideConnector.geometry.setFromPoints([
          new THREE.Vector3(sx, sy, 0),
          new THREE.Vector3(wallOffset * 0.72 - currentPenPos.z, currentPenPos.y, 0),
        ]);
        mechanics.sideConnector.computeLineDistances();
      }
    }
  }

  // Update Back Wall Fourier Epicycles (Fourier Epicycle Handwriting OR Dual-Word Fourier mode)
  if ((isFourierText || isDualWordFourier) && mechanics.backEpicyclesGroup) {
    const activeBack = isDualWordFourier ? dualBackFourier : fourierData;
    const yFlip = isDualWordFourier ? 1 : -1;
    if (activeBack.length > 0) {
      mechanics.backEpicyclesGroup.visible = showProj;
      const t = epicycleAngle;
      let ex = 0;
      let ey = 0;
      const count = Math.min(mechanics.backEpicycleMeshes.length, activeBack.length);
      for (let i = 0; i < count; i++) {
        const { freq, amp, phase } = activeBack[i];
        const mesh = mechanics.backEpicycleMeshes[i];
        mesh.circle.position.set(ex, ey * yFlip, 0);
        const nx = ex + amp * Math.cos(freq * t + phase);
        const ny = ey + amp * Math.sin(freq * t + phase);
        mesh.radius.geometry.setFromPoints([
          new THREE.Vector3(ex, ey * yFlip, 0),
          new THREE.Vector3(nx, ny * yFlip, 0),
        ]);
        ex = nx;
        ey = ny;
      }
    }
  }

  // Update Floor Fourier Epicycles (Freehand Path OR Dual-Word Fourier mode)
  if (
    (config.generatorMode === GeneratorMode.Fourier || isDualWordFourier) &&
    mechanics.floorEpicyclesGroup
  ) {
    const activeFloor = isDualWordFourier ? dualFloorFourier : fourierData;
    if (activeFloor.length > 0) {
      mechanics.floorEpicyclesGroup.visible = showProj;
      const t = epicycleAngle;
      let ex = 0;
      let ez = 0;
      const count = Math.min(mechanics.floorEpicycleMeshes.length, activeFloor.length);
      for (let i = 0; i < count; i++) {
        const { freq, amp, phase } = activeFloor[i];
        const mesh = mechanics.floorEpicycleMeshes[i];
        mesh.circle.position.set(ex, 0, ez);
        const nx = ex + amp * Math.cos(freq * t + phase);
        const nz = ez + amp * Math.sin(freq * t + phase);
        mesh.radius.geometry.setFromPoints([
          new THREE.Vector3(ex, 0, ez),
          new THREE.Vector3(nx, 0, nz),
        ]);
        ex = nx;
        ez = nz;
      }
    }
  }

  // Update Spirograph Gears on Floor
  if (
    config.generatorMode === GeneratorMode.Spirograph &&
    mechanics.rotorLine &&
    mechanics.armLine &&
    statorPath.length > 0 &&
    rotorPath.length > 0
  ) {
    const totalDistance = calculatedStatorLength * config.rotations;
    const d = progressRatio * totalDistance;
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

    const penX = cx + config.penOffset * cos;
    const penZ = cy + config.penOffset * sin;

    mechanics.rotorLine.position.set(cx, floorY + 0.8, cy);
    mechanics.rotorLine.rotation.y = -rot;

    mechanics.armLine.geometry.setFromPoints([
      new THREE.Vector3(cx, floorY + 0.8, cy),
      new THREE.Vector3(penX, floorY + 0.8, penZ),
    ]);
  }
};
