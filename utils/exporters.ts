import * as THREE from 'three';

export type ProjectionPlane = 'back' | 'floor' | 'side';

function projectPoint(pt: THREE.Vector3, plane: ProjectionPlane): { x: number; y: number } {
  switch (plane) {
    case 'floor':
      return { x: pt.x, y: pt.z };
    case 'side':
      return { x: pt.z, y: -pt.y };
    case 'back':
    default:
      return { x: pt.x, y: -pt.y };
  }
}

/**
 * Generates a clean SVG document string from 3D paths projected onto the chosen plane.
 * Suitable for AxiDraw pen plotters, laser cutters, and vector editing.
 */
export function buildSVGString(
  paths: THREE.Vector3[][],
  plane: ProjectionPlane = 'back',
  strokeColor: string = '#38bdf8'
): string {
  if (paths.length === 0) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"></svg>';
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const projected = paths
    .filter((p) => p.length >= 2)
    .map((path) =>
      path.map((pt) => {
        const p2 = projectPoint(pt, plane);
        if (p2.x < minX) minX = p2.x;
        if (p2.x > maxX) maxX = p2.x;
        if (p2.y < minY) minY = p2.y;
        if (p2.y > maxY) maxY = p2.y;
        return p2;
      })
    );

  const pad = 20;
  const width = Math.max(10, maxX - minX + pad * 2);
  const height = Math.max(10, maxY - minY + pad * 2);
  const vbX = (minX - pad).toFixed(2);
  const vbY = (minY - pad).toFixed(2);

  const pathElements = projected
    .map((pts) => {
      const d = pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
        .join(' ');
      return `  <path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`;
    })
    .join('\n');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${width.toFixed(2)} ${height.toFixed(2)}" width="${Math.ceil(width)}" height="${Math.ceil(height)}">`,
    `  <rect x="${vbX}" y="${vbY}" width="${width.toFixed(2)}" height="${height.toFixed(2)}" fill="#020617" />`,
    pathElements,
    `</svg>`,
  ].join('\n');
}

/**
 * Generates a Wavefront .OBJ file containing 3D polyline curves for Blender / 3D CAD.
 */
export function buildOBJString(paths: THREE.Vector3[][]): string {
  const lines: string[] = [
    '# SpiroVerse 3D Curve Export',
    'o SpiroVersePattern',
  ];

  let vertexIndex = 1;
  paths.forEach((path, pIdx) => {
    if (path.length < 2) return;
    lines.push(`g stroke_${pIdx + 1}`);
    const indices: number[] = [];
    for (const pt of path) {
      lines.push(`v ${pt.x.toFixed(4)} ${pt.y.toFixed(4)} ${pt.z.toFixed(4)}`);
      indices.push(vertexIndex++);
    }
    lines.push(`l ${indices.join(' ')}`);
  });

  return lines.join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
