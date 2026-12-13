import * as THREE from 'three';
import {
  SpiroConfig,
  GeneratorMode,
  TextModeStyle,
  MechanicsRefs,
  Complex,
  EpicycleMeshPair,
  ZModMeshEntry,
} from '../../types';
import { generatePath } from '../geometry';
import { ZModMechanismData } from '../zModulation';

export const buildMechanics = (
  scene: THREE.Scene,
  config: SpiroConfig,
  fourierData: Complex[],
  floorY: number,
  wallOffset: number,
  zModMeshesBackData: ZModMechanismData[],
  zModMeshesSideData: ZModMechanismData[],
  dualBackFourier: Complex[] = [],
  dualFloorFourier: Complex[] = []
): MechanicsRefs => {
  const mechanicsGroup = new THREE.Group();
  scene.add(mechanicsGroup);

  // Pen tip with glowing halo
  const penGroup = new THREE.Group();
  const penSphere = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const penHalo = new THREE.Mesh(
    new THREE.SphereGeometry(7.5, 16, 16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
    })
  );
  penGroup.add(penSphere, penHalo);
  mechanicsGroup.add(penGroup);

  const backWallGroup = new THREE.Group();
  const sideWallGroup = new THREE.Group();
  mechanicsGroup.add(backWallGroup, sideWallGroup);

  const buildZModMeshes = (
    group: THREE.Group,
    data: ZModMechanismData[],
    color: number
  ): ZModMeshEntry[] => {
    const meshes: ZModMeshEntry[] = [];
    data.forEach((d) => {
      if (d.amp <= 0.1) return;
      const circleCurve = new THREE.EllipseCurve(0, 0, d.amp, d.amp, 0, Math.PI * 2, false, 0);
      const circlePts = circleCurve.getPoints(48);
      const circleGeo = new THREE.BufferGeometry().setFromPoints(
        circlePts.map((p) => new THREE.Vector3(p.x, p.y, 0))
      );
      const circle = new THREE.Line(
        circleGeo,
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 })
      );
      group.add(circle);

      const radiusGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(d.amp, 0, 0),
      ]);
      const radius = new THREE.Line(
        radiusGeo,
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
      );
      group.add(radius);

      meshes.push({ circle, radius, amp: d.amp, freq: d.freq, phase: d.phase });
    });
    return meshes;
  };

  const zModMeshesBack = buildZModMeshes(backWallGroup, zModMeshesBackData, 0x818cf8);
  const zModMeshesSide = buildZModMeshes(sideWallGroup, zModMeshesSideData, 0x34d399);

  const createConnector = (color: number) =>
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({
        color,
        dashSize: 4,
        gapSize: 3,
        opacity: 0.8,
        transparent: true,
      })
    );
  const backConnector = createConnector(0x818cf8);
  const sideConnector = createConnector(0x34d399);
  backWallGroup.add(backConnector);
  sideWallGroup.add(sideConnector);

  let floorEpicyclesGroup: THREE.Group | undefined;
  const floorEpicycleMeshes: EpicycleMeshPair[] = [];
  let backEpicyclesGroup: THREE.Group | undefined;
  const backEpicycleMeshes: EpicycleMeshPair[] = [];
  let statorLine: THREE.Line | undefined;
  let rotorLine: THREE.Line | undefined;
  let armLine: THREE.Line | undefined;

  const isDualWordFourier =
    config.generatorMode === GeneratorMode.Text &&
    config.textModeStyle === TextModeStyle.DualWordShadow &&
    config.dualWordFourier &&
    dualBackFourier.length > 0 &&
    dualFloorFourier.length > 0;

  if (
    (config.generatorMode === GeneratorMode.Fourier && fourierData.length > 0) ||
    isDualWordFourier
  ) {
    const activeFloorFourier = isDualWordFourier ? dualFloorFourier : fourierData;
    floorEpicyclesGroup = new THREE.Group();
    floorEpicyclesGroup.position.y = floorY + 0.8;
    mechanicsGroup.add(floorEpicyclesGroup);

    const count = Math.min(config.fourierCount, activeFloorFourier.length);
    for (let i = 0; i < count; i++) {
      const amp = activeFloorFourier[i].amp;
      const circleCurve = new THREE.EllipseCurve(0, 0, amp, amp, 0, Math.PI * 2, false, 0);
      const circlePts = circleCurve.getPoints(48);
      const circleGeo = new THREE.BufferGeometry().setFromPoints(
        circlePts.map((p) => new THREE.Vector3(p.x, 0, p.y))
      );
      const circleMesh = new THREE.Line(
        circleGeo,
        new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: amp > 1 ? 0.42 : 0.15 })
      );
      floorEpicyclesGroup.add(circleMesh);

      const radiusGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(amp, 0, 0),
      ]);
      const radiusMesh = new THREE.Line(
        radiusGeo,
        new THREE.LineBasicMaterial({ color: 0xecfeff, opacity: 0.72, transparent: true })
      );
      floorEpicyclesGroup.add(radiusMesh);

      floorEpicycleMeshes.push({ circle: circleMesh, radius: radiusMesh });
    }
  }

  if (
    (config.generatorMode === GeneratorMode.Text &&
      config.textModeStyle === TextModeStyle.FourierEpicycle &&
      fourierData.length > 0) ||
    isDualWordFourier
  ) {
    // Epicycles directly on the Back Wall (X-Y plane) drawing the upright letters!
    const activeBackFourier = isDualWordFourier ? dualBackFourier : fourierData;
    backEpicyclesGroup = new THREE.Group();
    backEpicyclesGroup.position.z = -wallOffset + 1.2;
    mechanicsGroup.add(backEpicyclesGroup);

    const count = Math.min(config.fourierCount, activeBackFourier.length);
    for (let i = 0; i < count; i++) {
      const amp = activeBackFourier[i].amp;
      const circleCurve = new THREE.EllipseCurve(0, 0, amp, amp, 0, Math.PI * 2, false, 0);
      const circlePts = circleCurve.getPoints(48);
      const circleGeo = new THREE.BufferGeometry().setFromPoints(
        circlePts.map((p) => new THREE.Vector3(p.x, p.y, 0))
      );
      const circleMesh = new THREE.Line(
        circleGeo,
        new THREE.LineBasicMaterial({ color: 0x818cf8, transparent: true, opacity: amp > 1 ? 0.42 : 0.15 })
      );
      backEpicyclesGroup.add(circleMesh);

      const radiusGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(amp, 0, 0),
      ]);
      const radiusMesh = new THREE.Line(
        radiusGeo,
        new THREE.LineBasicMaterial({ color: 0xe0e7ff, opacity: 0.72, transparent: true })
      );
      backEpicyclesGroup.add(radiusMesh);

      backEpicycleMeshes.push({ circle: circleMesh, radius: radiusMesh });
    }
  } else if (config.generatorMode === GeneratorMode.Spirograph) {
    const statorPath = generatePath(config.statorShape, config.outerRadius);
    const rotorPath = generatePath(config.rotorShape, config.innerRadius);

    const statorPoints = statorPath.map((p) => new THREE.Vector3(p.x, floorY + 0.8, p.y));
    if (statorPoints.length > 0) statorPoints.push(statorPoints[0]);
    statorLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(statorPoints),
      new THREE.LineBasicMaterial({ color: 0x22d3ee, opacity: 0.9, transparent: true })
    );
    mechanicsGroup.add(statorLine);

    const rotorPoints = rotorPath.map((p) => new THREE.Vector3(p.x, 0, p.y));
    if (rotorPoints.length > 0) rotorPoints.push(rotorPoints[0]);
    rotorLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(rotorPoints),
      new THREE.LineBasicMaterial({ color: 0xf43f5e, opacity: 0.9, transparent: true })
    );
    mechanicsGroup.add(rotorLine);

    armLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: 0xffffff, opacity: 1.0 })
    );
    mechanicsGroup.add(armLine);
  }

  const connectorLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineDashedMaterial({
      color: 0x22d3ee,
      dashSize: 4,
      gapSize: 3,
      transparent: true,
      opacity: 0.85,
    })
  );
  mechanicsGroup.add(connectorLine);

  const tipLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
  );
  mechanicsGroup.add(tipLine);

  // Color-coded glowing laser dots on all 3 planes
  const createDot = (color: number) =>
    new THREE.Mesh(
      new THREE.SphereGeometry(3.6, 12, 12),
      new THREE.MeshBasicMaterial({ color })
    );

  const sideDot = createDot(0x34d399); // Emerald (Side Wall)
  const backDot = createDot(0x818cf8); // Indigo (Back Wall)
  const floorDot = createDot(0x22d3ee); // Cyan (Floor)
  mechanicsGroup.add(sideDot, backDot, floorDot);

  // Color-coded laser beams from each wall/floor to the 3D pen tip
  const xProjector = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineDashedMaterial({
      color: 0x34d399,
      dashSize: 5,
      gapSize: 3,
      opacity: 0.82,
      transparent: true,
    })
  );
  const zProjector = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineDashedMaterial({
      color: 0x818cf8,
      dashSize: 5,
      gapSize: 3,
      opacity: 0.85,
      transparent: true,
    })
  );
  const heightLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, opacity: 0.78, transparent: true })
  );

  mechanicsGroup.add(xProjector, zProjector, heightLine);

  return {
    mechanicsGroup,
    penGroup,
    backWallGroup,
    sideWallGroup,
    floorEpicyclesGroup,
    backEpicyclesGroup,
    floorEpicycleMeshes,
    backEpicycleMeshes,
    zModMeshesBack,
    zModMeshesSide,
    backConnector,
    sideConnector,
    connectorLine,
    statorLine,
    rotorLine,
    armLine,
    xProjector,
    zProjector,
    heightLine,
    sideDot,
    backDot,
    floorDot,
    tipLine,
  };
};
