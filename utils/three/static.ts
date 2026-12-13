import * as THREE from 'three';

function createWallBorder(width: number, height: number, color: number): THREE.LineLoop {
  const hw = width / 2;
  const hh = height / 2;
  const pts = [
    new THREE.Vector3(-hw, -hh, 0),
    new THREE.Vector3(hw, -hh, 0),
    new THREE.Vector3(hw, hh, 0),
    new THREE.Vector3(-hw, hh, 0),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.45,
  });
  return new THREE.LineLoop(geo, mat);
}

export const buildStaticScene = (
  scene: THREE.Scene,
  globalRadius: number,
  floorY: number,
  wallOffset: number
) => {
  const floorSize = Math.max(wallOffset * 2.2, globalRadius * 3.4);
  const wallHeight = Math.max(globalRadius * 2.2, 240);
  const wallCenterY = floorY + wallHeight / 2;

  // 1. Floor (Cyan themed)
  const floorGroup = new THREE.Group();
  const floorGrid = new THREE.GridHelper(floorSize, 28, 0x164e63, 0x0f172a);
  floorGrid.position.y = floorY - 1.5;
  floorGroup.add(floorGrid);

  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(floorSize, floorSize),
    new THREE.MeshBasicMaterial({
      color: 0x061526,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = floorY - 2;
  floorGroup.add(floorPlane);

  const floorBorder = createWallBorder(floorSize, floorSize, 0x22d3ee);
  floorBorder.rotation.x = -Math.PI / 2;
  floorBorder.position.y = floorY - 1;
  floorGroup.add(floorBorder);
  scene.add(floorGroup);

  // 2. Side Wall (X = -wallOffset, Emerald themed)
  const sideGrid = new THREE.Group();
  const sideGridLines = new THREE.GridHelper(wallHeight, 16, 0x065f46, 0x0f172a);
  sideGridLines.rotation.z = Math.PI / 2;
  sideGridLines.position.set(-wallOffset - 1.5, wallCenterY, 0);
  sideGrid.add(sideGridLines);

  const sidePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(floorSize, wallHeight),
    new THREE.MeshBasicMaterial({
      color: 0x041d17,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  sidePlane.rotation.y = Math.PI / 2;
  sidePlane.position.set(-wallOffset - 2, wallCenterY, 0);
  sideGrid.add(sidePlane);

  const sideBorder = createWallBorder(floorSize, wallHeight, 0x34d399);
  sideBorder.rotation.y = Math.PI / 2;
  sideBorder.position.set(-wallOffset - 1, wallCenterY, 0);
  sideGrid.add(sideBorder);

  // 3. Back Wall (Z = -wallOffset, Indigo themed)
  const backGrid = new THREE.Group();
  const backGridLines = new THREE.GridHelper(wallHeight, 16, 0x312e81, 0x0f172a);
  backGridLines.rotation.x = Math.PI / 2;
  backGridLines.position.set(0, wallCenterY, -wallOffset - 1.5);
  backGrid.add(backGridLines);

  const backPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(floorSize, wallHeight),
    new THREE.MeshBasicMaterial({
      color: 0x0c0a26,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  backPlane.position.set(0, wallCenterY, -wallOffset - 2);
  backGrid.add(backPlane);

  const backBorder = createWallBorder(floorSize, wallHeight, 0x818cf8);
  backBorder.position.set(0, wallCenterY, -wallOffset - 1);
  backGrid.add(backBorder);

  return { sideGrid, backGrid };
};
