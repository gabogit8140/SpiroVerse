import * as THREE from 'three';
import { ProjectionRange } from '../../types';

export const buildProjections = (
  group: THREE.Group,
  paths: THREE.Vector3[][],
  _points2D: THREE.Vector3[],
  floorY: number,
  wallOffset: number,
  isTextMode: boolean = false
) => {
  const floorVertices: number[] = [];
  const sideVertices: number[] = [];
  const backVertices: number[] = [];

  const projectionRanges: ProjectionRange[] = [];
  let globalPointIndex = 0;
  let vertexCount = 0;

  paths.forEach((path) => {
    if (path.length < 2) {
      globalPointIndex += path.length;
      return;
    }

    const pathStartIndex = globalPointIndex;
    const pathVertexStart = vertexCount;

    for (let i = 0; i < path.length - 1; i++) {
      const p1 = path[i];
      const p2 = path[i + 1];

      floorVertices.push(p1.x, floorY + 0.5, p1.z);
      floorVertices.push(p2.x, floorY + 0.5, p2.z);

      sideVertices.push(-wallOffset + 0.5, p1.y, p1.z);
      sideVertices.push(-wallOffset + 0.5, p2.y, p2.z);

      backVertices.push(p1.x, p1.y, -wallOffset + 0.5);
      backVertices.push(p2.x, p2.y, -wallOffset + 0.5);

      vertexCount += 2;
    }

    projectionRanges.push({
      start: pathStartIndex,
      end: pathStartIndex + path.length - 1,
      vStart: pathVertexStart,
      vEnd: vertexCount,
    });

    globalPointIndex += path.length;
  });

  const createLine = (vertices: number[], color: number, opacity: number) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const line = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ color, opacity, transparent: true })
    );
    group.add(line);
    return { line, geo };
  };

  // Balanced shadow opacities: crisp for letters, subtle for dense spirographs to prevent whiteout
  const { geo: geo2D } = createLine(floorVertices, 0x22d3ee, isTextMode ? 0.62 : 0.32);
  const { line: sideShadowLine } = createLine(sideVertices, 0x34d399, isTextMode ? 0.45 : 0.26);
  const { line: backShadowLine } = createLine(backVertices, 0x818cf8, isTextMode ? 0.68 : 0.34);

  geo2D.setDrawRange(0, 0);
  sideShadowLine.geometry.setDrawRange(0, 0);
  backShadowLine.geometry.setDrawRange(0, 0);

  return { geo2D, sideShadowLine, backShadowLine, projectionRanges };
};
