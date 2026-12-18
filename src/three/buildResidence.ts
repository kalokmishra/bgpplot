import * as THREE from 'three';
import {
  CAR_BAY_W_FT,
  GEOMETRY_REV_G,
  ROOM_TINTS,
  RoomSpec,
  STAIR_WELL_FT,
  TERRACE_OPEN_W_FT,
} from '../data/geometry_rev_g';
import {
  FloorKey,
  WalkthroughFilterState,
  roomMatchesZoneFocus,
} from '../engine/walkthroughPaths';
import {
  CarOption,
  buildAcUnit,
  buildActivaScooter,
  buildBathFixtures,
  buildBedGroup,
  buildBrezzaCar,
  buildBulletMotorcycle,
  buildDiningGroup,
  buildKitchenCounter,
  buildLoungePair,
  buildMandirUnit,
  buildPlanter,
  buildRoadsideTree,
  buildSofaGroup,
  buildSwiftHatch,
  buildTharSuv,
  buildTvConsole,
  buildWardrobe,
  buildWashingMachine,
} from './furniture';
import { ResidenceMaterials } from './materials';

export type CutawayMode = 'none' | 'gf' | 'ff' | 'tf';

export interface ResidenceSceneHandles {
  root: THREE.Group;
  floors: {
    gf: THREE.Group;
    ff: THREE.Group;
    tf: THREE.Group;
    roof: THREE.Group;
  };
  roomProxies: THREE.Mesh[];
  todoStructureGroup: THREE.Group;
  contextNeighboursGroup: THREE.Group;
  setExplodedFactor: (factor: number) => void;
  setCutawayMode: (mode: CutawayMode) => void;
  setWalkthroughFilters: (floor: FloorKey | null, filters: WalkthroughFilterState | null) => void;
  setCarOption: (car: CarOption) => void;
  dispose: () => void;
}

/**
 * Scales BoxGeometry UVs so a 4x4 tile canvas maps cleanly in real-world feet
 */
function applyWorldBoxTileUvs(
  geo: THREE.BoxGeometry,
  w_x: number,
  h_z: number,
  d_y: number,
  blockFt: number,
) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.5) {
      uv.setXY(i, (pos.getX(i) + w_x / 2) / blockFt, (pos.getZ(i) + d_y / 2) / blockFt);
    } else if (nx > 0.5) {
      uv.setXY(i, (pos.getZ(i) + d_y / 2) / blockFt, (pos.getY(i) + h_z / 2) / blockFt);
    } else {
      uv.setXY(i, (pos.getX(i) + w_x / 2) / blockFt, (pos.getY(i) + h_z / 2) / blockFt);
    }
  }
  uv.needsUpdate = true;
}

/**
 * Maps Spec coordinates (x east, y south, z up) to Three.js (X=x, Y=z, Z=y)
 */
function addSpecBox(
  parent: THREE.Object3D,
  x0: number,
  y0: number,
  z0: number,
  w_x: number,
  d_y: number,
  h_z: number,
  mat: THREE.Material,
  name: string,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w_x, h_z, d_y);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x0 + w_x / 2, z0 + h_z / 2, y0 + d_y / 2);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds an extruded wall segment along X or Y with optional rectangular door/window openings
 */
function buildWallWithOpenings(
  parent: THREE.Object3D,
  orientation: 'north_south_face' | 'east_west_face',
  fixedCoord: number,
  startCoord: number,
  endCoord: number,
  zBottom: number,
  height: number,
  thickness: number,
  mat: THREE.Material,
  openings: { from: number; to: number; zMin: number; zMax: number }[],
  name: string,
) {
  const span = endCoord - startCoord;
  if (span <= 0.01 || height <= 0.01) return;

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(span, 0);
  shape.lineTo(span, height);
  shape.lineTo(0, height);
  shape.closePath();

  for (const op of openings) {
    const a = Math.max(0.05, op.from - startCoord);
    const b = Math.min(span - 0.05, op.to - startCoord);
    const zb = Math.max(0.0, op.zMin - zBottom);
    const zt = Math.min(height - 0.05, op.zMax - zBottom);
    if (b > a + 0.05 && zt > zb + 0.05) {
      const hole = new THREE.Path();
      hole.moveTo(a, zb);
      hole.lineTo(b, zb);
      hole.lineTo(b, zt);
      hole.lineTo(a, zt);
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  if (orientation === 'north_south_face') {
    mesh.position.set(startCoord, zBottom, fixedCoord - thickness / 2);
  } else {
    mesh.rotation.y = -Math.PI / 2;
    mesh.position.set(fixedCoord + thickness / 2, zBottom, startCoord);
  }
  parent.add(mesh);
}

function addWindowAssembly(
  parent: THREE.Object3D,
  orientation: 'north_south_face' | 'east_west_face',
  fixedCoord: number,
  from: number,
  to: number,
  zMin: number,
  zMax: number,
  mats: ResidenceMaterials,
  name: string,
  hasChajja: boolean,
  isSlidingDoor = false,
) {
  const w = to - from;
  const h = zMax - zMin;
  const mid = (from + to) / 2;
  const zMid = (zMin + zMax) / 2;
  const grp = new THREE.Group();
  grp.name = name;

  const frameT = 0.14;
  const frameD = 0.25;

  if (orientation === 'north_south_face') {
    addSpecBox(grp, from, fixedCoord - frameD / 2, zMax - frameT, w, frameD, frameT, mats.windowFrame, `${name}_Top`);
    addSpecBox(grp, from, fixedCoord - frameD / 2, zMin, w, frameD, frameT, mats.windowFrame, `${name}_Bot`);
    addSpecBox(grp, from, fixedCoord - frameD / 2, zMin, frameT, frameD, h, mats.windowFrame, `${name}_L`);
    addSpecBox(grp, to - frameT, fixedCoord - frameD / 2, zMin, frameT, frameD, h, mats.windowFrame, `${name}_R`);
    addSpecBox(grp, mid - frameT / 2, fixedCoord - frameD / 2, zMin, frameT, frameD, h, mats.windowFrame, `${name}_Mid`);
    addSpecBox(grp, from + frameT, fixedCoord - 0.03, zMin + frameT, w - 2 * frameT, 0.06, h - 2 * frameT, mats.windowGlass, `${name}_Glass`, false, false);
    if (hasChajja) {
      addSpecBox(grp, from - 0.3, fixedCoord - 2.0, zMax, w + 0.6, 2.0, 0.5, mats.chajja, `${name}_Chajja`);
    }
  } else {
    addSpecBox(grp, fixedCoord - frameD / 2, from, zMax - frameT, frameD, w, frameT, mats.windowFrame, `${name}_Top`);
    addSpecBox(grp, fixedCoord - frameD / 2, from, zMin, frameD, w, frameT, mats.windowFrame, `${name}_Bot`);
    addSpecBox(grp, fixedCoord - frameD / 2, from, zMin, frameD, frameT, h, mats.windowFrame, `${name}_N`);
    addSpecBox(grp, fixedCoord - frameD / 2, to - frameT, zMin, frameD, frameT, h, mats.windowFrame, `${name}_S`);
    addSpecBox(grp, fixedCoord - frameD / 2, mid - frameT / 2, zMin, frameD, frameT, h, mats.windowFrame, `${name}_Mid`);
    addSpecBox(grp, fixedCoord - 0.03, from + frameT, zMin + frameT, 0.06, w - 2 * frameT, h - 2 * frameT, mats.windowGlass, `${name}_Glass`, false, false);
    if (hasChajja) {
      addSpecBox(grp, fixedCoord - 2.0, from - 0.3, zMax, 2.0, w + 0.6, 0.5, mats.chajja, `${name}_Chajja`);
    }
  }

  if (isSlidingDoor) {
    if (orientation === 'north_south_face') {
      addSpecBox(grp, mid + 0.25, fixedCoord - 0.16, zMid - 0.4, 0.08, 0.32, 0.9, mats.chrome, `${name}_Handle`);
    } else {
      addSpecBox(grp, fixedCoord - 0.16, mid + 0.25, zMid - 0.4, 0.32, 0.08, 0.9, mats.chrome, `${name}_Handle`);
    }
  }

  parent.add(grp);
}

function addDoorPanel(
  parent: THREE.Object3D,
  orientation: 'north_south_face' | 'east_west_face',
  fixedCoord: number,
  from: number,
  to: number,
  zBottom: number,
  height: number,
  mats: ResidenceMaterials,
  name: string,
  isTeak = false,
  swingAngleRad = 0,
  hingeSide: 'start' | 'end' = 'start',
  isDoubleLeaf = false,
) {
  const w = to - from;
  const leafW = Math.max(0.4, w - 0.28);
  const leafH = height - 0.16;
  const grp = new THREE.Group();
  grp.name = name;
  const mat = isTeak ? mats.woodTeak : mats.woodDark;
  const jambDepth = 0.44;
  const jambT = 0.14;

  const leafPivot = new THREE.Group();
  leafPivot.name = `${name}_Pivot`;

  if (orientation === 'north_south_face') {
    addSpecBox(grp, from, fixedCoord - jambDepth / 2, zBottom, jambT, jambDepth, height, mats.windowFrame, `${name}_FrameL`);
    addSpecBox(grp, to - jambT, fixedCoord - jambDepth / 2, zBottom, jambT, jambDepth, height, mats.windowFrame, `${name}_FrameR`);
    addSpecBox(grp, from, fixedCoord - jambDepth / 2, zBottom + height - jambT, w, jambDepth, jambT, mats.windowFrame, `${name}_Top`);

    if (isDoubleLeaf) {
      const halfLeafW = Math.max(0.4, (w - 2 * jambT) / 2 - 0.02);
      leafPivot.position.set(from + jambT, zBottom, fixedCoord);
      addSpecBox(leafPivot, 0, -0.075, 0.02, halfLeafW, 0.15, leafH, mat, `${name}_LeafL`);
      addSpecBox(leafPivot, 0.16, -0.095, 0.5, halfLeafW - 0.32, 0.19, leafH - 1.0, mats.sofaFrame, `${name}_InlayL`, false, false);
      addSpecBox(leafPivot, halfLeafW - 0.28, -0.14, 3.2, 0.16, 0.28, 0.36, mats.brass, `${name}_HandleL`);
      leafPivot.rotation.y = swingAngleRad;

      const rightPivot = new THREE.Group();
      rightPivot.name = `${name}_PivotR`;
      rightPivot.position.set(to - jambT, zBottom, fixedCoord);
      addSpecBox(rightPivot, -halfLeafW, -0.075, 0.02, halfLeafW, 0.15, leafH, mat, `${name}_LeafR`);
      addSpecBox(rightPivot, -halfLeafW + 0.16, -0.095, 0.5, halfLeafW - 0.32, 0.19, leafH - 1.0, mats.sofaFrame, `${name}_InlayR`, false, false);
      addSpecBox(rightPivot, -halfLeafW + 0.12, -0.14, 3.2, 0.16, 0.28, 0.36, mats.brass, `${name}_HandleR`);
      rightPivot.rotation.y = -swingAngleRad;
      grp.add(leafPivot, rightPivot);
      parent.add(grp);
      return;
    }

    const hx = hingeSide === 'start' ? from + jambT : to - jambT;
    leafPivot.position.set(hx, zBottom, fixedCoord);
    const xStart = hingeSide === 'start' ? 0 : -leafW;
    const handleX = hingeSide === 'start' ? leafW - 0.38 : -leafW + 0.24;
    addSpecBox(leafPivot, xStart, -0.075, 0.02, leafW, 0.15, leafH, mat, `${name}_Leaf`);
    addSpecBox(leafPivot, xStart + 0.25, -0.095, 0.5, leafW - 0.5, 0.19, leafH - 1.0, mats.sofaFrame, `${name}_Inlay`, false, false);
    addSpecBox(leafPivot, handleX, -0.14, 3.2, 0.18, 0.28, 0.36, mats.brass, `${name}_Handle`);
  } else {
    addSpecBox(grp, fixedCoord - jambDepth / 2, from, zBottom, jambDepth, jambT, height, mats.windowFrame, `${name}_FrameN`);
    addSpecBox(grp, fixedCoord - jambDepth / 2, to - jambT, zBottom, jambDepth, jambT, height, mats.windowFrame, `${name}_FrameS`);
    addSpecBox(grp, fixedCoord - jambDepth / 2, from, zBottom + height - jambT, jambDepth, w, jambT, mats.windowFrame, `${name}_Top`);

    const hz = hingeSide === 'start' ? from + jambT : to - jambT;
    leafPivot.position.set(fixedCoord, zBottom, hz);
    const yStart = hingeSide === 'start' ? 0 : -leafW;
    const handleY = hingeSide === 'start' ? leafW - 0.38 : -leafW + 0.24;
    addSpecBox(leafPivot, -0.075, yStart, 0.02, 0.15, leafW, leafH, mat, `${name}_Leaf`);
    addSpecBox(leafPivot, -0.095, yStart + 0.25, 0.5, 0.19, leafW - 0.5, leafH - 1.0, mats.sofaFrame, `${name}_Inlay`, false, false);
    addSpecBox(leafPivot, -0.14, handleY, 3.2, 0.28, 0.18, 0.36, mats.brass, `${name}_Handle`);
  }

  leafPivot.rotation.y = swingAngleRad;
  grp.add(leafPivot);
  parent.add(grp);
}

/**
 * Dog-leg staircase inside x ∈ [0, 8′-10″], y ∈ [0, 14′-9″]
 * 2 flights of 9 risers each (6⅔″ riser, 10″ tread, 3′-6″ clear flights, 4″ gap, 2×9″ walls)
 */
function buildStairFlightSet(
  parent: THREE.Object3D,
  zBase: number,
  mats: ResidenceMaterials,
  name: string,
) {
  const g = new THREE.Group();
  g.name = name;
  const riser = GEOMETRY_REV_G.stair.riser_ft;
  const tread = GEOMETRY_REV_G.stair.tread_ft;
  const risersPerFlight = GEOMETRY_REV_G.stair.risers_per_flight;
  const flightW = GEOMETRY_REV_G.stair.flight_clear_ft; // 3.5 ft
  const sideWallT = GEOMETRY_REV_G.stair.side_wall_ft; // 0.75 ft
  const gap = GEOMETRY_REV_G.stair.center_gap_ft; // 0.3333 ft
  const f1X = sideWallT; // 0.75..4.25
  const f2X = sideWallT + flightW + gap; // 4.5833..8.0833

  const midZ = zBase + risersPerFlight * riser;
  addSpecBox(
    g,
    f1X,
    0.75,
    midZ - 0.45,
    STAIR_WELL_FT - 2 * sideWallT,
    3.5,
    0.45,
    mats.floorLiving,
    `${name}_MidLanding`,
  );

  for (let i = 0; i < risersPerFlight; i++) {
    const stepY = 11.75 - (i + 1) * tread;
    const stepZ = zBase + i * riser;
    addSpecBox(g, f1X, stepY, stepZ, flightW, tread + 0.04, riser, mats.floorLiving, `${name}_F1_Step_${i + 1}`);
  }

  for (let i = 0; i < risersPerFlight; i++) {
    const stepY = 4.25 + i * tread;
    const stepZ = midZ + i * riser;
    addSpecBox(g, f2X, stepY, stepZ, flightW, tread + 0.04, riser, mats.floorLiving, `${name}_F2_Step_${i + 1}`);
  }

  const railMat = mats.windowFrame;
  const buildRail = (rx: number, yStart: number, yEnd: number, zStart: number, zEnd: number) => {
    const pts = [new THREE.Vector3(rx, zStart + 2.8, yStart), new THREE.Vector3(rx, zEnd + 2.8, yEnd)];
    const curve = new THREE.LineCurve3(pts[0], pts[1]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.06, 8, false), railMat);
    g.add(tube);
    for (let k = 0; k <= 3; k++) {
      const t = k / 3;
      const py = THREE.MathUtils.lerp(yStart, yEnd, t);
      const pz = THREE.MathUtils.lerp(zStart, zEnd, t);
      addSpecBox(g, rx - 0.04, py - 0.04, pz, 0.08, 0.08, 2.8, railMat, `${name}_Baluster`);
    }
  };
  buildRail(f1X + 0.14, 11.75, 4.25, zBase, midZ);
  buildRail(f1X + flightW - 0.12, 11.75, 4.25, zBase, midZ);
  buildRail(f2X + 0.12, 4.25, 11.75, midZ, zBase + 10);
  buildRail(f2X + flightW - 0.14, 4.25, 11.75, midZ, zBase + 10);

  parent.add(g);
}

/**
 * Circular-Cutout Terracotta Jaali Panel Builder (0.9 ft pitch, 0.24 ft radius)
 */
function buildJaaliGeometry(width: number, height: number, pitch = 0.9, radius = 0.24): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(width, 0);
  shape.lineTo(width, height);
  shape.lineTo(0, height);
  shape.closePath();

  const cols = Math.floor((width - 0.4) / pitch);
  const rows = Math.floor((height - 0.6) / pitch);
  const startX = (width - (cols - 1) * pitch) / 2;
  const startY = (height - (rows - 1) * pitch) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = startX + c * pitch;
      const cy = startY + r * pitch;
      const hole = new THREE.Path();
      hole.absarc(cx, cy, radius, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.35,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 14,
  });
}

function buildTerracottaJaaliPanels(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Jaali';

  // 1. North Face Terracotta Jaali centered inside 8'-10" NW Stair Tower (x = 2.12..6.72, 4.6 ft wide)
  const northX = (STAIR_WELL_FT - 4.6) / 2;
  const northGeo = buildJaaliGeometry(4.6, 14.0);
  const northPanel = new THREE.Mesh(northGeo, mats.terracotta);
  northPanel.name = 'Terracotta_Jaali_North';
  northPanel.position.set(northX, 12.5, -0.02);
  northPanel.castShadow = true;
  northPanel.receiveShadow = true;
  g.add(northPanel);
  addSpecBox(g, northX + 0.05, 0.52, 12.6, 4.5, 0.1, 13.8, mats.windowGlass, 'Jaali_North_Glass', false, false);

  // 2. West Face Terracotta Jaali on NW Stair Tower (y = 2.0..6.6, 4.6 ft wide x 14 ft high, z = 12.5..26.5)
  const westGeo = buildJaaliGeometry(4.6, 14.0);
  const westPanel = new THREE.Mesh(westGeo, mats.terracotta);
  westPanel.name = 'Terracotta_Jaali_West';
  westPanel.rotation.y = -Math.PI / 2;
  westPanel.position.set(0.32, 12.5, 2.0);
  westPanel.castShadow = true;
  westPanel.receiveShadow = true;
  g.add(westPanel);
  addSpecBox(g, 0.52, 2.05, 12.6, 0.1, 4.5, 13.8, mats.windowGlass, 'Jaali_West_Glass', false, false);

  return g;
}

export function buildResidenceScene(mats: ResidenceMaterials): ResidenceSceneHandles {
  const root = new THREE.Group();
  root.name = 'RESIDENCE';

  const roomProxies: THREE.Mesh[] = [];

  // =========================================================================
  // 1. SITE
  // =========================================================================
  const siteGroup = new THREE.Group();
  siteGroup.name = 'SITE';
  root.add(siteGroup);

  const groundMesh = addSpecBox(siteGroup, -120, -120, -0.6, 260, 280, 0.6, mats.groundEarth, 'Ground_NGL', false, true);
  groundMesh.receiveShadow = true;

  const plotPts = [
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(25, 0.04, 0),
    new THREE.Vector3(25, 0.04, 40),
    new THREE.Vector3(0, 0.04, 40),
    new THREE.Vector3(0, 0.04, 0),
  ];
  const plotGeo = new THREE.BufferGeometry().setFromPoints(plotPts);
  const plotLine = new THREE.Line(plotGeo, new THREE.LineBasicMaterial({ color: 0x0f172a }));
  plotLine.name = 'Plot_Boundary';
  siteGroup.add(plotLine);

  addSpecBox(siteGroup, -35, -14, -0.08, 100, 14, 0.12, mats.roadAsphalt, 'Road_North', false, true);
  for (let rx = -28; rx <= 56; rx += 6) {
    addSpecBox(siteGroup, rx, -7.2, 0.05, 3.0, 0.25, 0.02, mats.ceramic, 'Road_North_Stripe', false, false);
  }
  addSpecBox(siteGroup, -10, 0, -0.05, 10, 65, 0.1, mats.westLanePaver, 'Lane_West', false, true);

  addSpecBox(siteGroup, 25.02, 0, 0, 0.6, 40, 26, mats.neighbourWall, 'Neighbour_East_Wall', true, true);
  addSpecBox(siteGroup, 0, 40.02, 0, 25.6, 0.6, 26, mats.neighbourWall, 'Neighbour_South_Wall', true, true);

  const contextNeighboursGroup = new THREE.Group();
  contextNeighboursGroup.name = 'Context_Neighbours_ASSUMED';
  addSpecBox(contextNeighboursGroup, -38, 0, 0, 28, 42, 31, mats.neighbourContext, 'West_Neighbour_Context_ASSUMED', true, true);
  addSpecBox(contextNeighboursGroup, 25.6, 0, 0, 25, 40, 26, mats.neighbourContext, 'East_Neighbour_Mass_ASSUMED', false, true);
  siteGroup.add(contextNeighboursGroup);

  // =========================================================================
  // FLOOR GROUPS
  // =========================================================================
  const gfGroup = new THREE.Group();
  gfGroup.name = 'GROUND_FLOOR';
  const ffGroup = new THREE.Group();
  ffGroup.name = 'FIRST_FLOOR';
  const tfGroup = new THREE.Group();
  tfGroup.name = 'TERRACE';
  const roofGroup = new THREE.Group();
  roofGroup.name = 'ROOF_AND_TANKS';
  const facadeGroup = new THREE.Group();
  facadeGroup.name = 'FACADE';
  const landscapeGroup = new THREE.Group();
  landscapeGroup.name = 'LANDSCAPE';

  root.add(gfGroup, ffGroup, tfGroup, roofGroup, facadeGroup, landscapeGroup);

  // Track roof slabs & TF-only facade glass so Cutaway / Walkthrough modes toggle cleanly (F10)
  const tfStudioRoofParts: THREE.Object3D[] = [];
  const tfOnlyFacadeParts: THREE.Object3D[] = [];
  const floorTileMeshes: Record<FloorKey, THREE.Mesh[]> = { gf: [], ff: [], tf: [] };

  const buildFloorRoomsGroup = (
    floorKey: 'gf' | 'ff' | 'tf',
    parent: THREE.Group,
    zFloor: number,
  ) => {
    const roomsGroup = new THREE.Group();
    roomsGroup.name = 'Rooms';
    parent.add(roomsGroup);

    const floorData = GEOMETRY_REV_G.floors.find((f) => f.key === floorKey)!;
    for (const room of floorData.rooms) {
      const rGrp = new THREE.Group();
      rGrp.name = room.id;
      roomsGroup.add(rGrp);

      let floorMat: THREE.Material = mats.floorLiving;
      let tileBlockFt = 8.0; // 4x4 grid of 2'x2' light cream room tiles
      if (room.id.includes('kit') || room.id.includes('bar')) {
        floorMat = mats.floorKitchen;
        tileBlockFt = 4.0;
      } else if (room.kind === 'wet') {
        floorMat = mats.floorWet;
        tileBlockFt = 4.0; // 4x4 grid of 1'x1' matte anti-skid washroom tiles
      } else if (room.kind === 'car') {
        floorMat = mats.floorCar;
        tileBlockFt = 4.0; // 4x4 grid of 1'x1' brown/grey exterior parking pavers
      } else if (room.kind === 'open' || room.kind === 'bal') {
        floorMat = mats.floorTerrace;
        tileBlockFt = 6.0;
      } else if (room.kind === 'residual') {
        floorMat = mats.groundEarth;
      }

      if (room.kind !== 'vent' && room.kind !== 'residual' && !(floorKey !== 'gf' && room.kind === 'stair')) {
        const fw = Math.max(0.1, room.w_ft - 0.1);
        const fh = Math.max(0.1, room.h_ft - 0.1);
        const fMesh = addSpecBox(
          rGrp,
          room.x_ft + 0.05,
          room.y_ft + 0.05,
          zFloor + 0.01,
          fw,
          fh,
          0.04,
          floorMat,
          `${room.id}_finish`,
          false,
          true,
        );
        applyWorldBoxTileUvs(fMesh.geometry as THREE.BoxGeometry, fw, 0.04, fh, tileBlockFt);
        fMesh.userData.roomSpec = room;
        fMesh.userData.floorLabel = floorData.label;
        fMesh.userData.defaultMat = floorMat;
        floorTileMeshes[floorKey].push(fMesh);
      }

      const proxyH = room.kind === 'residual' ? 0.3 : Math.max(2.0, room.wall_height_ft);
      const proxyGeo = new THREE.BoxGeometry(room.w_ft, proxyH, room.h_ft);
      const proxyMat = new THREE.MeshBasicMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.name = `${room.id}_proxy`;
      proxy.position.set(room.x_ft + room.w_ft / 2, zFloor + proxyH / 2, room.y_ft + room.h_ft / 2);
      proxy.layers.set(1);
      proxy.userData.roomSpec = room;
      proxy.userData.floorLabel = floorData.label;
      proxy.userData.floorKey = floorKey;
      rGrp.add(proxy);
      roomProxies.push(proxy);
    }
  };

  // Add 7" skirting (7/12 ft) along room walls and 7 ft tiled dado inside washrooms
  type OpeningGap = [number, number];
  const subtractGaps = (from: number, to: number, gaps: OpeningGap[]): OpeningGap[] => {
    let segs: OpeningGap[] = [[from, to]];
    for (const [gs, ge] of gaps) {
      const next: OpeningGap[] = [];
      for (const [a, b] of segs) {
        if (ge <= a || gs >= b) {
          next.push([a, b]);
        } else {
          if (gs > a + 0.08) next.push([a, gs]);
          if (ge < b - 0.08) next.push([ge, b]);
        }
      }
      segs = next;
    }
    return segs.filter(([a, b]) => b - a > 0.15);
  };

  const WASHROOM_IDS = new Set(['g_bath1', 'g_bath2', 'f_gbath', 'f_bath', 't_bath']);
  const SKIP_SKIRT_IDS = new Set(['g_entry', 'g_sland', 'f_tentry', 'f_throat', 'f_land', 't_mland']);

  const buildSkirtingAndDado = (
    floorKey: FloorKey,
    wallParent: THREE.Group,
    zFloor: number,
    doorCutouts: {
      n?: Record<string, OpeningGap[]>;
      s?: Record<string, OpeningGap[]>;
      w?: Record<string, OpeningGap[]>;
      e?: Record<string, OpeningGap[]>;
    },
  ) => {
    const skirtGroup = new THREE.Group();
    skirtGroup.name = 'Skirting_And_Dado';
    wallParent.add(skirtGroup);
    const floorData = GEOMETRY_REV_G.floors.find((f) => f.key === floorKey)!;
    const tTrim = 0.075;
    const zBase = zFloor + 0.05;

    for (const r of floorData.rooms) {
      if (
        r.kind === 'residual' ||
        r.kind === 'vent' ||
        r.kind === 'open' ||
        r.kind === 'bal' ||
        r.kind === 'util' ||
        r.kind === 'car' ||
        SKIP_SKIRT_IDS.has(r.id)
      ) {
        continue;
      }

      const isWashroom = WASHROOM_IDS.has(r.id);
      const hTrim = isWashroom ? 7.0 : 7 / 12; // 7 ft washroom wall dado vs 7" room skirting
      const trimMat = isWashroom ? mats.washroomDado : mats.skirtingRoom;

      const xW = r.x_ft <= 0.05 ? 0.75 : r.x_ft + 0.1875;
      const xE = r.x_ft + r.w_ft >= 24.95 ? 24.25 : r.x_ft + r.w_ft - 0.1875;
      const yN =
        r.y_ft <= 0.05
          ? 0.75
          : floorKey === 'ff' && Math.abs(r.y_ft - 15.5) < 0.15
            ? 15.625
            : r.y_ft + 0.1875;
      const yS =
        r.y_ft + r.h_ft >= 39.95
          ? 39.25
          : floorKey === 'ff' && Math.abs(r.y_ft + r.h_ft - 15.25) < 0.15
            ? 14.875
            : r.y_ft + r.h_ft - 0.1875;

      const emitStrip = (
        x0: number,
        y0: number,
        w: number,
        d: number,
        edgeTag: string,
      ) => {
        const mesh = addSpecBox(
          skirtGroup,
          x0,
          y0,
          zBase,
          w,
          d,
          hTrim,
          trimMat,
          `${r.id}_${isWashroom ? 'dado' : 'skirt'}_${edgeTag}`,
          false,
          true,
        );
        if (isWashroom) {
          applyWorldBoxTileUvs(mesh.geometry as THREE.BoxGeometry, w, hTrim, d, 4.0);
          addSpecBox(
            skirtGroup,
            x0,
            y0,
            zBase + hTrim,
            w,
            d,
            0.09,
            mats.dadoTrim,
            `${r.id}_dado_cap_${edgeTag}`,
            false,
            true,
          );
        }
        // Subtle architectural ceiling reveal molding along top of interior walls
        addSpecBox(
          skirtGroup,
          x0,
          y0,
          zFloor + 9.41,
          w,
          d,
          0.09,
          mats.dadoTrim,
          `${r.id}_cove_${edgeTag}`,
          false,
          false,
        );
      };

      // North edge
      for (const [sa, sb] of subtractGaps(xW, xE, doorCutouts.n?.[r.id] ?? [])) {
        emitStrip(sa, yN, sb - sa, tTrim, 'N');
      }
      // South edge
      for (const [sa, sb] of subtractGaps(xW, xE, doorCutouts.s?.[r.id] ?? [])) {
        emitStrip(sa, yS - tTrim, sb - sa, tTrim, 'S');
      }
      // West edge
      for (const [sa, sb] of subtractGaps(yN, yS, doorCutouts.w?.[r.id] ?? [])) {
        emitStrip(xW, sa, tTrim, sb - sa, 'W');
      }
      // East edge
      for (const [sa, sb] of subtractGaps(yN, yS, doorCutouts.e?.[r.id] ?? [])) {
        emitStrip(xE - tTrim, sa, tTrim, sb - sa, 'E');
      }
    }
  };

  const addPartitionWallsFromRooms = (
    parent: THREE.Group,
    rooms: RoomSpec[],
    zFloor: number,
    options?: {
      skipWallCheck?: (r: RoomSpec, edge: 'W' | 'N') => boolean;
      openingsByWallKey?: Record<string, { from: number; to: number; zMin: number; zMax: number }[]>;
    },
  ) => {
    const tInt = GEOMETRY_REV_G.wall_thickness_ft.internal;
    for (const r of rooms) {
      if (r.kind === 'residual' || r.wall_height_ft <= 0 || r.kind === 'open' || r.kind === 'bal') continue;
      const h = r.wall_height_ft;
      if (r.x_ft > 0.1 && r.x_ft < 24.9 && r.kind !== 'car') {
        if (!options?.skipWallCheck?.(r, 'W')) {
          const ops = options?.openingsByWallKey?.[`${r.id}_W`];
          if (ops && ops.length > 0) {
            buildWallWithOpenings(
              parent,
              'east_west_face',
              r.x_ft,
              r.y_ft,
              r.y_ft + r.h_ft,
              zFloor,
              h,
              tInt,
              mats.intWall,
              ops,
              `wall_${r.id}_W`,
            );
          } else {
            addSpecBox(parent, r.x_ft - tInt / 2, r.y_ft, zFloor, tInt, r.h_ft, h, mats.intWall, `wall_${r.id}_W`);
          }
        }
      }
      if (r.y_ft > 0.1 && r.y_ft < 39.9 && r.kind !== 'car') {
        if (!options?.skipWallCheck?.(r, 'N')) {
          const ops = options?.openingsByWallKey?.[`${r.id}_N`];
          if (ops && ops.length > 0) {
            buildWallWithOpenings(
              parent,
              'north_south_face',
              r.y_ft,
              r.x_ft,
              r.x_ft + r.w_ft,
              zFloor,
              h,
              tInt,
              mats.intWall,
              ops,
              `wall_${r.id}_N`,
            );
          } else {
            addSpecBox(parent, r.x_ft, r.y_ft - tInt / 2, zFloor, r.w_ft, tInt, h, mats.intWall, `wall_${r.id}_N`);
          }
        }
      }
    }
  };

  // =========================================================================
  // 2. GROUND FLOOR
  // =========================================================================
  const zGF = GEOMETRY_REV_G.levels_ft.plinth_top;
  const tExt = GEOMETRY_REV_G.wall_thickness_ft.external;
  const tInt = GEOMETRY_REV_G.wall_thickness_ft.internal;

  const gfSlabs = new THREE.Group();
  gfSlabs.name = 'Slabs';
  const gfWalls = new THREE.Group();
  gfWalls.name = 'Walls';
  const gfOpenings = new THREE.Group();
  gfOpenings.name = 'Openings';
  const gfFurn = new THREE.Group();
  gfFurn.name = 'Furniture';
  gfGroup.add(gfSlabs, gfWalls, gfOpenings, gfFurn);

  addSpecBox(gfSlabs, 0, 0, 2.0, 25, 40, 0.5, mats.floorLiving, 'GF_Plinth_Slab');

  const plinthGroup = new THREE.Group();
  plinthGroup.name = 'Plinth';
  facadeGroup.add(plinthGroup);
  addSpecBox(plinthGroup, 0, 0, 0, 9.0, 0.75, 2.5, mats.plinthStone, 'Plinth_North_Stair');
  addSpecBox(plinthGroup, 18.0, 0, 0, 1.0, 0.75, 2.5, mats.plinthStone, 'Plinth_North_Pier');
  addSpecBox(plinthGroup, 24.5, 0, 0, 0.5, 0.75, 2.5, mats.plinthStone, 'Plinth_North_NE');
  addSpecBox(plinthGroup, 0, 0.75, 0, 0.75, 11.0, 2.5, mats.plinthStone, 'Plinth_West_N');
  addSpecBox(plinthGroup, 0, 14.75, 0, 0.75, 25.25, 2.5, mats.plinthStone, 'Plinth_West_S');
  addSpecBox(plinthGroup, 24.25, 0.75, 0, 0.75, 39.25, 2.5, mats.plinthStone, 'Plinth_East');
  addSpecBox(plinthGroup, 0.75, 39.25, 0, 23.5, 0.75, 2.5, mats.plinthStone, 'Plinth_South');
  // Entry steps for West Tenant Gate (y=11.75..14.75) & Owner West Entry (y=16.5..19.5, 3'-0")
  for (let s = 0; s < 4; s++) {
    addSpecBox(plinthGroup, -0.6 * (4 - s), 11.75, 0, 0.6, 3.0, 0.625 * (s + 1), mats.plinthStone, `West_Tenant_Step_${s + 1}`);
    addSpecBox(plinthGroup, -0.6 * (4 - s), 16.5, 0, 0.6, 3.0, 0.625 * (s + 1), mats.plinthStone, `West_Owner_Step_${s + 1}`);
  }
  addSpecBox(plinthGroup, 8.9, -3.5, 0, 9.2, 3.5, 0.25, mats.floorCar, 'Car_Apron_Ramp');

  // GF External Walls
  buildWallWithOpenings(gfWalls, 'east_west_face', 25 - tExt / 2, 0, 40, zGF, 9.5, tExt, mats.extWall, [], 'GF_Wall_East_Blank');
  buildWallWithOpenings(gfWalls, 'north_south_face', 40 - tExt / 2, 0, 25, zGF, 9.5, tExt, mats.extWall, [], 'GF_Wall_South_Blank');
  buildWallWithOpenings(gfWalls, 'north_south_face', tExt / 2, 0, 25, zGF, 9.5, tExt, mats.extWall, [
    { from: 2.4, to: 6.4, zMin: zGF + 1.5, zMax: zGF + 6.5 }, // Stair tower GF north window under 24" chajja
    { from: 9.0, to: 18.0, zMin: zGF, zMax: zGF + 8.5 },
    { from: 19.0, to: 24.5, zMin: zGF, zMax: zGF + 8.5 },
  ], 'GF_Wall_North');
  // West wall: West Tenant Stair Gate (y=11.75..14.75), Owner West Entry 3'-0" (y=16.5..19.5), Living W1 (y=20.5..25.5), Master W2 (y=28.5..32.5)
  buildWallWithOpenings(gfWalls, 'east_west_face', tExt / 2, 0, 40, zGF, 9.5, tExt, mats.extWall, [
    { from: 11.75, to: 14.75, zMin: zGF, zMax: zGF + 7.2 },
    { from: 16.5, to: 19.5, zMin: zGF, zMax: zGF + 7.0 },
    { from: 20.5, to: 25.5, zMin: zGF + 3.0, zMax: zGF + 7.5 },
    { from: 28.5, to: 32.5, zMin: zGF + 6.5, zMax: zGF + 9.0 },
  ], 'GF_Wall_West');

  addPartitionWallsFromRooms(gfWalls, GEOMETRY_REV_G.floors[0].rooms, zGF, {
    skipWallCheck: (r, edge) => {
      if (r.id === 'g_sland') return true;
      if (r.id === 'g_entry' && edge === 'N') return true;
      if (r.id === 'g_mandir' && (edge === 'W' || edge === 'N')) return true;
      if (r.id === 'g_liv' && edge === 'N') return true;
      if (r.id === 'g_pass' && edge === 'W') return true;
      if (r.id === 'g_kit' && edge === 'N') return true;
      return false;
    },
    openingsByWallKey: {
      g_bed1_N: [{ from: 21.0, to: 23.5, zMin: zGF, zMax: zGF + 7.0 }],
      g_pass_N: [{ from: 15.5, to: 18.5, zMin: zGF, zMax: zGF + 7.0 }],
      g_master_N: [{ from: 7.5, to: 10.5, zMin: zGF, zMax: zGF + 7.0 }],
      g_bath2_N: [{ from: 12.0, to: 14.5, zMin: zGF, zMax: zGF + 7.0 }],
      g_kit_W: [{ from: 34.2, to: 36.7, zMin: zGF, zMax: zGF + 7.0 }],
    },
  });
  addSpecBox(gfWalls, STAIR_WELL_FT - tExt, 0.75, zGF, tExt, 14.5, 9.5, mats.intWall, 'GF_Wall_Stair_Car_Sep');
  addSpecBox(gfWalls, 0.75, 15.25 - tInt / 2, zGF, STAIR_WELL_FT - 0.75, tInt, 9.5, mats.intWall, 'GF_Wall_Stair_South');
  buildWallWithOpenings(gfWalls, 'north_south_face', 15.25, STAIR_WELL_FT, 15.125, zGF, 9.5, tInt, mats.intWall, [
    { from: 9.05, to: 12.05, zMin: zGF, zMax: zGF + 7.0 },
  ], 'GF_Wall_Entry_North');

  addWindowAssembly(gfOpenings, 'north_south_face', tExt / 2, 2.4, 6.4, zGF + 1.5, zGF + 6.5, mats, 'GF_W_Stair_North', true);
  addDoorPanel(gfOpenings, 'north_south_face', 15.25, 9.05, 12.05, zGF, 7.0, mats, 'GF_Door_Main_North', true, -1.05, 'start', true);
  addDoorPanel(gfOpenings, 'east_west_face', tExt / 2, 16.5, 19.5, zGF, 7.0, mats, 'GF_Door_Owner_West', true, 0.7, 'start');
  addDoorPanel(gfOpenings, 'north_south_face', 14.56, 21.0, 23.5, zGF, 7.0, mats, 'GF_Door_Bath1', false, 1.15, 'start');
  addDoorPanel(gfOpenings, 'north_south_face', 23.375, 15.5, 18.5, zGF, 7.0, mats, 'GF_Door_Bed1', true, 1.15, 'start');
  addDoorPanel(gfOpenings, 'north_south_face', 26.375, 7.5, 10.5, zGF, 7.0, mats, 'GF_Door_Master', true, 1.15, 'end');
  addDoorPanel(gfOpenings, 'north_south_face', 26.375, 12.0, 14.5, zGF, 7.0, mats, 'GF_Door_Bath2', false, -1.15, 'start');
  addDoorPanel(gfOpenings, 'east_west_face', 15.5, 34.2, 36.7, zGF, 7.0, mats, 'GF_Door_Kitchen_OTS', false, 1.1, 'start');
  addWindowAssembly(gfOpenings, 'east_west_face', tExt / 2, 20.5, 25.5, zGF + 3.0, zGF + 7.5, mats, 'GF_W1_Living', true);
  addWindowAssembly(gfOpenings, 'east_west_face', tExt / 2, 28.5, 32.5, zGF + 6.5, zGF + 9.0, mats, 'GF_W2_Master', true);

  buildFloorRoomsGroup('gf', gfGroup, zGF);
  buildSkirtingAndDado('gf', gfWalls, zGF, {
    n: {
      g_liv: [[0, 15.2]], // Open into 3'-6" N. entry hall & mandir
      g_mandir: [[12.1, 15.1]],
      g_bed1: [[20.8, 23.8]],
      g_master: [[7.5, 10.8]],
      g_bath2: [[11.8, 14.6]],
      g_kit: [[15.5, 19.6]],
      g_pass: [[15.0, 25.0]],
    },
    s: {
      g_mandir: [[12.1, 15.1]],
      g_liv: [[11, 14]],
      g_bath1: [[20.8, 23.8]],
      g_bed1: [[15.2, 18.8]],
    },
    w: {
      g_stair: [[11.5, 15.25]],
      g_mandir: [[15.25, 18.25]],
      g_liv: [[18.25, 19.8]],
      g_kit: [[34.0, 37.0]],
      g_pass: [[23.3, 26.4]],
    },
    e: {
      g_stair: [[11.5, 15.25]],
      g_liv: [[18.25, 26.4]],
    },
  });
  buildStairFlightSet(gfGroup, zGF, mats, 'GF_Stair_Flights');

  // GF Furniture + Selectable Cars (Brezza / Thar / Swift / Empty) positioned from GEOMETRY_REV_G.vehicles
  const parkedCar = GEOMETRY_REV_G.vehicles.parked_car;
  const tharSpec = GEOMETRY_REV_G.vehicles.alternate_cars.find((c) => c.id === 'thar');
  const swiftSpec = GEOMETRY_REV_G.vehicles.alternate_cars.find((c) => c.id === 'swift');
  const carSlotGroup = new THREE.Group();
  carSlotGroup.name = 'Parked_Car_Slot';
  carSlotGroup.position.set(parkedCar.cx_ft, zGF + 0.05, parkedCar.cy_ft);
  const brezzaMesh = buildBrezzaCar(mats);
  const tharMesh = buildTharSuv(mats);
  tharMesh.position.set(
    (tharSpec?.cx_ft ?? parkedCar.cx_ft) - parkedCar.cx_ft,
    0,
    (tharSpec?.cy_ft ?? parkedCar.cy_ft) - parkedCar.cy_ft,
  );
  tharMesh.visible = false;
  const swiftMesh = buildSwiftHatch(mats);
  swiftMesh.position.set(
    (swiftSpec?.cx_ft ?? parkedCar.cx_ft) - parkedCar.cx_ft,
    0,
    (swiftSpec?.cy_ft ?? parkedCar.cy_ft) - parkedCar.cy_ft,
  );
  swiftMesh.visible = false;
  carSlotGroup.add(brezzaMesh, tharMesh, swiftMesh);
  gfFurn.add(carSlotGroup);

  const bullet = buildBulletMotorcycle(mats);
  bullet.position.set(20.8, zGF + 0.05, 3.9);
  gfFurn.add(bullet);
  const activa = buildActivaScooter(mats);
  activa.position.set(23.2, zGF + 0.05, 3.9);
  gfFurn.add(activa);

  const gfSofa = buildSofaGroup(mats, 'g_liv_sofa', true);
  gfSofa.position.set(3.8, zGF + 0.05, 23.6);
  gfFurn.add(gfSofa);
  const gfTv = buildTvConsole(mats, 4.2, 'g_liv_tv');
  gfTv.position.set(5.6, zGF + 0.05, 19.0);
  gfFurn.add(gfTv);

  const gfDining = buildDiningGroup(mats, 'g_liv_dining');
  gfDining.position.set(11.9, zGF + 0.05, 22.0);
  gfFurn.add(gfDining);

  const gfMandir = buildMandirUnit(mats);
  gfMandir.position.set(14.2, zGF + 0.05, 16.75);
  gfMandir.rotation.y = -Math.PI / 2;
  gfFurn.add(gfMandir);

  const gfBed1 = buildBedGroup(mats, false, 'g_bed1_queen');
  gfBed1.position.set(21.7, zGF + 0.05, 17.85);
  gfBed1.rotation.y = Math.PI / 2;
  gfFurn.add(gfBed1);
  const gfBed1Wardrobe = buildWardrobe(mats, 5.4, 'g_bed1_wardrobe');
  gfBed1Wardrobe.position.set(21.8, zGF + 0.05, 22.25);
  gfBed1Wardrobe.rotation.y = Math.PI;
  gfFurn.add(gfBed1Wardrobe);

  const gfMasterBed = buildBedGroup(mats, true, 'g_master_king');
  gfMasterBed.position.set(5.6, zGF + 0.05, 33.4);
  gfMasterBed.rotation.y = Math.PI;
  gfFurn.add(gfMasterBed);
  const gfMasterWardrobe = buildWardrobe(mats, 6.0, 'g_master_wardrobe');
  gfMasterWardrobe.position.set(4.0, zGF + 0.05, 27.6);
  gfFurn.add(gfMasterWardrobe);

  const gfKitchen = buildKitchenCounter(mats, 7.25, 11.0, 'g_kit_counter', true);
  gfKitchen.position.set(15.5 + 3.625, zGF + 0.05, 26.375 + 5.5);
  gfFurn.add(gfKitchen);

  const gfBath1 = buildBathFixtures(mats, 4.5, 6.75, 'g_bath1_fix', 'south');
  gfBath1.position.set(20.5 + 2.25, zGF + 0.05, 7.625 + 3.0);
  gfFurn.add(gfBath1);
  const gfBath2 = buildBathFixtures(mats, 4.25, 7.625, 'g_bath2_fix', 'north');
  gfBath2.position.set(11.25 + 2.125, zGF + 0.05, 26.375 + 4.1);
  gfFurn.add(gfBath2);
  const gfWasher = buildWashingMachine(mats, 'g_ots_washer');
  gfWasher.position.set(13.3, zGF + 0.05, 35.5);
  gfFurn.add(gfWasher);

  // =========================================================================
  // 3. FIRST FLOOR
  // =========================================================================
  const zFF = GEOMETRY_REV_G.levels_ft.FFL_1;
  const ffSlabs = new THREE.Group();
  ffSlabs.name = 'Slabs';
  const ffWalls = new THREE.Group();
  ffWalls.name = 'Walls';
  const ffOpenings = new THREE.Group();
  ffOpenings.name = 'Openings';
  const ffFurn = new THREE.Group();
  ffFurn.name = 'Furniture';
  ffGroup.add(ffSlabs, ffWalls, ffOpenings, ffFurn);

  addSpecBox(ffSlabs, STAIR_WELL_FT, 0, 12.0, TERRACE_OPEN_W_FT, 34.0, 0.5, mats.slabConcrete, 'FF_Slab_NorthMain');
  addSpecBox(ffSlabs, 0, 11.75, 12.0, STAIR_WELL_FT, 22.25, 0.5, mats.slabConcrete, 'FF_Slab_WestMid');
  addSpecBox(ffSlabs, 0, 34.0, 12.0, 11.25, 6.0, 0.5, mats.slabConcrete, 'FF_Slab_SW');
  addSpecBox(ffSlabs, 15.5, 34.0, 12.0, 9.5, 6.0, 0.5, mats.slabConcrete, 'FF_Slab_SE');
  addSpecBox(ffSlabs, 11.25, 37.0, 12.0, 4.25, 3.0, 0.5, mats.slabConcrete, 'FF_Slab_OTS_South');

  buildWallWithOpenings(ffWalls, 'east_west_face', 25 - tExt / 2, 0, 40, zFF, 9.5, tExt, mats.extWall, [], 'FF_Wall_East_Blank');
  buildWallWithOpenings(ffWalls, 'north_south_face', 40 - tExt / 2, 0, 25, zFF, 9.5, tExt, mats.extWall, [], 'FF_Wall_South_Blank');
  buildWallWithOpenings(ffWalls, 'north_south_face', tExt / 2, 0, STAIR_WELL_FT, zFF, 9.5, tExt, mats.extWall, [], 'FF_Wall_North_Tower');
  buildWallWithOpenings(ffWalls, 'north_south_face', 3.5, STAIR_WELL_FT, 18.25, zFF, 9.5, tExt, mats.extWall, [
    { from: 10.5, to: 16.5, zMin: zFF, zMax: zFF + 7.0 },
  ], 'FF_Wall_Guest_North_SD1');
  buildWallWithOpenings(ffWalls, 'north_south_face', tExt / 2, 18.25, 25.0, zFF, 9.5, tExt, mats.extWall, [
    { from: 18.6, to: 22.4, zMin: zFF + 1.0, zMax: zFF + 9.0 },
  ], 'FF_Wall_AC_North');

  buildWallWithOpenings(ffWalls, 'east_west_face', tExt / 2, 0, 17.25, zFF, 9.5, tExt, mats.extWall, [], 'FF_Wall_West_North');
  buildWallWithOpenings(ffWalls, 'east_west_face', tExt / 2, 26.25, 40.0, zFF, 9.5, tExt, mats.extWall, [
    { from: 28.5, to: 32.5, zMin: zFF + 6.5, zMax: zFF + 9.0 },
  ], 'FF_Wall_West_South');
  buildWallWithOpenings(ffWalls, 'east_west_face', 3.25, 17.25, 26.25, zFF, 9.5, tExt, mats.extWall, [
    { from: 18.75, to: 24.75, zMin: zFF, zMax: zFF + 7.0 },
  ], 'FF_Wall_WestBal_Inner_SD1');

  addSpecBox(
    ffWalls,
    GEOMETRY_REV_G.solid_wall_ff.x_from,
    GEOMETRY_REV_G.solid_wall_ff.y - 0.375,
    zFF,
    GEOMETRY_REV_G.solid_wall_ff.x_to - GEOMETRY_REV_G.solid_wall_ff.x_from,
    GEOMETRY_REV_G.wall_thickness_ft.guest_tenant_solid,
    9.5,
    mats.solidWall,
    'solid_wall_ff',
  );

  // Stair tower east 9" masonry wall from North boundary to Shared Landing door (y=0.75..11.75)
  addSpecBox(ffWalls, STAIR_WELL_FT - tExt, 0.75, zFF, tExt, 11.0, 9.5, mats.intWall, 'FF_Wall_Stair_East');

  addPartitionWallsFromRooms(ffWalls, GEOMETRY_REV_G.floors[1].rooms, zFF, {
    skipWallCheck: (r, edge) => {
      if (r.id === 'f_land' && edge === 'N') return true;
      if (r.id === 'f_tentry' && edge === 'N') return true;
      if (r.id === 'f_tliv' && (edge === 'N' || edge === 'W')) return true;
      if (r.id === 'f_throat' && edge === 'W') return true;
      if (r.id === 'f_guest' && edge === 'N') return true;
      if (r.id === 'f_kit' && edge === 'N') return true;
      return false;
    },
    openingsByWallKey: {
      f_guest_W: [{ from: 12.0, to: 14.75, zMin: zFF, zMax: zFF + 7.0 }],
      f_tea_W: [{ from: 10.8, to: 14.5, zMin: zFF, zMax: zFF + 7.0 }],
      f_tea_N: [{ from: 21.0, to: 23.5, zMin: zFF, zMax: zFF + 7.0 }],
      f_store_W: [{ from: 18.2, to: 21.2, zMin: zFF, zMax: zFF + 7.0 }],
      f_bed_N: [{ from: 7.5, to: 10.5, zMin: zFF, zMax: zFF + 7.0 }],
      f_bath_N: [{ from: 12.0, to: 14.5, zMin: zFF, zMax: zFF + 7.0 }],
      f_kit_W: [{ from: 34.2, to: 36.7, zMin: zFF, zMax: zFF + 7.0 }],
    },
  });
  // Shared Landing (5'-6" deep) -> 1BHK Apartment Entry at y = 17.25
  buildWallWithOpenings(ffWalls, 'north_south_face', 17.25, 3.25, STAIR_WELL_FT, zFF, 9.5, tInt, mats.intWall, [
    { from: 5.2, to: 8.2, zMin: zFF, zMax: zFF + 7.0 },
  ], 'FF_Wall_1BHK_Landing_S');

  addWindowAssembly(ffOpenings, 'north_south_face', 3.5, 10.5, 16.5, zFF, zFF + 7.0, mats, 'FF_SD1_NorthBal', true, true);
  addWindowAssembly(ffOpenings, 'east_west_face', 3.25, 18.75, 24.75, zFF, zFF + 7.0, mats, 'FF_SD1_WestBal', false, true);
  addWindowAssembly(ffOpenings, 'east_west_face', tExt / 2, 28.5, 32.5, zFF + 6.5, zFF + 9.0, mats, 'FF_W2_1BHK_Bed', true);
  addDoorPanel(ffOpenings, 'east_west_face', STAIR_WELL_FT, 12.0, 14.75, zFF, 7.0, mats, 'FF_Door_Guest_Entry', true, 1.15, 'start');
  addDoorPanel(ffOpenings, 'north_south_face', 17.25, 5.2, 8.2, zFF, 7.0, mats, 'FF_Door_1BHK_Entry', true, 1.05, 'start');
  addDoorPanel(ffOpenings, 'north_south_face', 10.5, 21.0, 23.5, zFF, 7.0, mats, 'FF_Door_Guest_Bath', false, 1.15, 'start');
  addDoorPanel(ffOpenings, 'east_west_face', 18.25, 18.2, 21.2, zFF, 7.0, mats, 'FF_Door_Store', true, 1.15, 'start');
  addDoorPanel(ffOpenings, 'north_south_face', 26.375, 7.5, 10.5, zFF, 7.0, mats, 'FF_Door_1BHK_Bed', true, 1.15, 'end');
  addDoorPanel(ffOpenings, 'north_south_face', 26.375, 12.0, 14.5, zFF, 7.0, mats, 'FF_Door_1BHK_Bath', false, -1.15, 'start');
  addDoorPanel(ffOpenings, 'east_west_face', 15.5, 34.2, 36.7, zFF, 7.0, mats, 'FF_Door_1BHK_OTS', false, 1.1, 'start');

  buildFloorRoomsGroup('ff', ffGroup, zFF);
  buildSkirtingAndDado('ff', ffWalls, zFF, {
    n: {
      f_guest: [[10.3, 16.7]],
      f_tliv: [[5.0, 18.5]],
      f_bed: [[7.5, 10.8]],
      f_bath: [[11.8, 14.6]],
      f_kit: [[15.5, 20.0]],
    },
    s: {
      f_guest: [[17.5, 18.5]],
      f_gbath: [[20.8, 23.8]],
      f_tliv: [[15.5, 25]],
    },
    w: {
      f_stair: [[11.5, 15]],
      f_guest: [[11.8, 14.9]],
      f_tliv: [[18.5, 25]],
      f_store: [[18.0, 21.5]],
      f_kit: [[34.0, 37.0]],
    },
    e: {
      f_stair: [[11.5, 15]],
      f_tliv: [[18.2, 26.4]],
    },
  });
  buildStairFlightSet(ffGroup, zFF, mats, 'FF_Stair_Flights');

  // FF Furniture
  const ffGuestBed = buildBedGroup(mats, true, 'f_guest_king');
  ffGuestBed.position.set(12.45, zFF + 0.05, 7.7);
  ffFurn.add(ffGuestBed);

  const almGuest = buildWardrobe(mats, 5.9, 'f_guest_wardrobe');
  almGuest.position.set(15.05, zFF + 0.05, 14.0);
  ffFurn.add(almGuest);
  const almTenant = buildWardrobe(mats, 6.0, 'f_tenant_wardrobe');
  almTenant.position.set(14.5, zFF + 0.05, 16.6);
  almTenant.rotation.y = Math.PI;
  ffFurn.add(almTenant);

  const ffTeaWardrobe = buildWardrobe(mats, 4.0, 'f_tea_wardrobe');
  ffTeaWardrobe.position.set(22.3, zFF + 0.05, 12.6);
  ffTeaWardrobe.rotation.y = Math.PI / 2;
  ffFurn.add(ffTeaWardrobe);

  const ffSofa = buildSofaGroup(mats, 'f_tliv_sofa', true);
  ffSofa.position.set(7.5, zFF + 0.05, 23.6);
  ffFurn.add(ffSofa);
  const ffTv = buildTvConsole(mats, 4.0, 'f_tliv_tv');
  ffTv.position.set(13.5, zFF + 0.05, 16.2);
  ffFurn.add(ffTv);

  const ffDining = buildDiningGroup(mats, 'f_tliv_dining');
  ffDining.position.set(14.2, zFF + 0.05, 21.0);
  ffFurn.add(ffDining);

  const ffBed = buildBedGroup(mats, true, 'f_bed_king');
  ffBed.position.set(5.6, zFF + 0.05, 33.4);
  ffBed.rotation.y = Math.PI;
  ffFurn.add(ffBed);
  const ffBedWardrobe = buildWardrobe(mats, 6.0, 'f_bed_wardrobe');
  ffBedWardrobe.position.set(4.0, zFF + 0.05, 27.6);
  ffFurn.add(ffBedWardrobe);

  const ffKitchen = buildKitchenCounter(mats, 7.25, 11.0, 'f_kit_counter', true);
  ffKitchen.position.set(15.5 + 3.625, zFF + 0.05, 26.375 + 5.5);
  ffFurn.add(ffKitchen);

  const ffGuestBath = buildBathFixtures(mats, 4.5, 7.0, 'f_gbath_fix', 'south');
  ffGuestBath.position.set(20.5 + 2.25, zFF + 0.05, 3.5 + 3.1);
  ffFurn.add(ffGuestBath);
  const ffBath = buildBathFixtures(mats, 4.25, 7.625, 'f_bath_fix', 'north');
  ffBath.position.set(11.25 + 2.125, zFF + 0.05, 26.375 + 4.1);
  ffFurn.add(ffBath);

  const ffWasher = buildWashingMachine(mats, 'f_ots_washer');
  ffWasher.position.set(13.3, zFF + 0.05, 35.5);
  ffFurn.add(ffWasher);

  const ffAc = buildAcUnit(mats);
  ffAc.position.set(20.5, zFF + 0.25, 1.8);
  ffFurn.add(ffAc);

  // North Balcony Lounge Pair & Planters + West Balcony Seating & Planters
  const nBalLounge = buildLoungePair(mats, 'f_nbal_lounge');
  nBalLounge.position.set(STAIR_WELL_FT + CAR_BAY_W_FT / 2, zFF + 0.05, 1.8);
  nBalLounge.rotation.y = Math.PI / 2;
  ffFurn.add(nBalLounge);
  for (const [bx, bz, tag] of [
    [STAIR_WELL_FT + 0.85, 1.7, 'FF_NBal_Planter_W'],
    [17.35, 1.7, 'FF_NBal_Planter_E'],
    [1.6, 18.4, 'FF_WBal_Planter_N'],
    [1.6, 25.1, 'FF_WBal_Planter_S'],
  ] as [number, number, string][]) {
    const bp = buildPlanter(mats, tag);
    bp.scale.set(0.75, 0.78, 0.75);
    bp.position.set(bx, zFF + 0.05, bz);
    ffFurn.add(bp);
  }
  const wBalLounge = buildLoungePair(mats, 'f_wbal_lounge');
  wBalLounge.scale.set(0.78, 0.85, 0.78);
  wBalLounge.position.set(1.3, zFF + 0.05, 21.8);
  ffFurn.add(wBalLounge);

  // =========================================================================
  // 4. TERRACE FLOOR
  // =========================================================================
  const zTF = GEOMETRY_REV_G.levels_ft.terrace_FFL;
  const tfSlabs = new THREE.Group();
  tfSlabs.name = 'Slabs';
  const tfWalls = new THREE.Group();
  tfWalls.name = 'Walls';
  const tfOpenings = new THREE.Group();
  tfOpenings.name = 'Openings';
  const tfFurn = new THREE.Group();
  tfFurn.name = 'Furniture';
  tfGroup.add(tfSlabs, tfWalls, tfOpenings, tfFurn);

  const sk = GEOMETRY_REV_G.skylight_tf;
  addSpecBox(tfSlabs, STAIR_WELL_FT, 0, 22.0, TERRACE_OPEN_W_FT, sk.y, 0.5, mats.coolRoofTile, 'TF_Slab_North');
  addSpecBox(tfSlabs, STAIR_WELL_FT, sk.y, 22.0, sk.x - STAIR_WELL_FT, sk.h, 0.5, mats.coolRoofTile, 'TF_Slab_SkylightW');
  addSpecBox(tfSlabs, sk.x + sk.w, sk.y, 22.0, 25 - (sk.x + sk.w), sk.h, 0.5, mats.coolRoofTile, 'TF_Slab_SkylightE');
  addSpecBox(tfSlabs, STAIR_WELL_FT, sk.y + sk.h, 22.0, TERRACE_OPEN_W_FT, 34.0 - (sk.y + sk.h), 0.5, mats.coolRoofTile, 'TF_Slab_Central');
  addSpecBox(tfSlabs, 0, 11.75, 22.0, STAIR_WELL_FT, 22.25, 0.5, mats.coolRoofTile, 'TF_Slab_West');
  addSpecBox(tfSlabs, 0, 34.0, 22.0, 11.25, 6.0, 0.5, mats.coolRoofTile, 'TF_Slab_SW');
  addSpecBox(tfSlabs, 15.5, 34.0, 22.0, 9.5, 6.0, 0.5, mats.coolRoofTile, 'TF_Slab_SE');
  addSpecBox(tfSlabs, 11.25, 37.0, 22.0, 4.25, 3.0, 0.5, mats.coolRoofTile, 'TF_Slab_OTS_South');

  const skGroup = new THREE.Group();
  skGroup.name = 'skylight_tf';
  const curbH = 0.75;
  const curbT = 0.35;
  addSpecBox(skGroup, sk.x - curbT, sk.y - curbT, zTF, sk.w + 2 * curbT, curbT, curbH, mats.extWall, 'Skylight_Curb_N');
  addSpecBox(skGroup, sk.x - curbT, sk.y + sk.h, zTF, sk.w + 2 * curbT, curbT, curbH, mats.extWall, 'Skylight_Curb_S');
  addSpecBox(skGroup, sk.x - curbT, sk.y, zTF, curbT, sk.h, curbH, mats.extWall, 'Skylight_Curb_W');
  addSpecBox(skGroup, sk.x + sk.w, sk.y, zTF, curbT, sk.h, curbH, mats.extWall, 'Skylight_Curb_E');
  addSpecBox(skGroup, sk.x - 0.1, sk.y - 0.1, zTF + curbH, sk.w + 0.2, sk.h + 0.2, 0.12, mats.skylightGlass, 'Skylight_Glazing', false, false);
  tfGroup.add(skGroup);

  // NW Stair Mumty Walls (8'-10" wide, y = 0..15'-3" for 3'-6" top landing)
  buildWallWithOpenings(tfWalls, 'north_south_face', tExt / 2, 0, STAIR_WELL_FT, zTF, 8.5, tExt, mats.extWall, [], 'TF_Mumty_North');
  buildWallWithOpenings(tfWalls, 'east_west_face', tExt / 2, 0, 15.25, zTF, 8.5, tExt, mats.extWall, [], 'TF_Mumty_West');
  buildWallWithOpenings(tfWalls, 'east_west_face', STAIR_WELL_FT - tExt / 2, 0, 15.25, zTF, 8.5, tExt, mats.extWall, [], 'TF_Mumty_East');
  buildWallWithOpenings(tfWalls, 'north_south_face', 15.25 - tExt / 2, 0, STAIR_WELL_FT, zTF, 8.5, tExt, mats.extWall, [
    { from: 2.9, to: 5.9, zMin: zTF, zMax: zTF + 7.0 },
  ], 'TF_Mumty_South');
  addDoorPanel(tfOpenings, 'north_south_face', 15.25 - tExt / 2, 2.9, 5.9, zTF, 7.0, mats, 'TF_Door_Terrace', true, -1.05, 'start');

  // Terrace Parapets
  addSpecBox(tfWalls, 25 - tExt, 0, zTF, tExt, 26.375, 3.5, mats.extWall, 'TF_Parapet_East');
  addSpecBox(tfWalls, 24.25, 0, 26.0, 0.75, 26.375, 0.15, mats.parapetCap, 'TF_Parapet_East_Cap');
  addSpecBox(tfWalls, STAIR_WELL_FT, 0, zTF, TERRACE_OPEN_W_FT, 0.5, 1.2, mats.extWall, 'TF_Parapet_North_Knee');
  addSpecBox(tfWalls, 0, 15.25, zTF, 0.5, 11.125, 1.2, mats.extWall, 'TF_Parapet_West_Knee');

  // South Terrace Studio / Hall + Bath + Bar
  buildWallWithOpenings(tfWalls, 'east_west_face', 25 - tExt / 2, 26.375, 40, zTF, 9.5, tExt, mats.extWall, [], 'TF_Studio_East_Blank');
  buildWallWithOpenings(tfWalls, 'north_south_face', 40 - tExt / 2, 0, 25, zTF, 9.5, tExt, mats.extWall, [], 'TF_Studio_South_Blank');
  buildWallWithOpenings(tfWalls, 'east_west_face', tExt / 2, 26.375, 40, zTF, 9.5, tExt, mats.extWall, [
    { from: 28.5, to: 32.5, zMin: zTF + 6.5, zMax: zTF + 9.0 },
  ], 'TF_Studio_West');
  buildWallWithOpenings(tfWalls, 'north_south_face', 26.375, 0, 15.5, zTF, 9.5, tExt, mats.extWall, [
    { from: 5.0, to: 10.6, zMin: zTF, zMax: zTF + 7.0 },
    { from: 12.0, to: 14.5, zMin: zTF, zMax: zTF + 7.0 },
  ], 'TF_Studio_North_SD1');
  addPartitionWallsFromRooms(tfWalls, GEOMETRY_REV_G.floors[2].rooms, zTF, {
    skipWallCheck: (r, edge) => {
      if (r.id === 't_mumty' || r.id === 't_mland') return true;
      if (r.id === 't_studio' && edge === 'N') return true;
      if (r.id === 't_bath' && edge === 'N') return true;
      if (r.id === 't_bar') return true;
      return false;
    },
  });
  addWindowAssembly(tfOpenings, 'north_south_face', 26.375, 5.0, 10.6, zTF, zTF + 7.0, mats, 'TF_SD1_Studio', true, true);
  addDoorPanel(tfOpenings, 'north_south_face', 26.375, 12.0, 14.5, zTF, 7.0, mats, 'TF_Door_Bath', false, -1.15, 'start');
  addWindowAssembly(tfOpenings, 'east_west_face', tExt / 2, 28.5, 32.5, zTF + 6.5, zTF + 9.0, mats, 'TF_W2_Studio', true);

  // SE Bar / Kitchenette Pergola (open timber rafters over t_bar x=15.5..24.25, y=26.375..38.0)
  const pergolaGrp = new THREE.Group();
  pergolaGrp.name = 'TF_Bar_Pergola';
  addSpecBox(pergolaGrp, 15.5, 26.375, zTF + 8.8, 0.45, 0.45, 0.7, mats.woodDark, 'Pergola_Beam_Front');
  addSpecBox(pergolaGrp, 15.5, 26.375, zTF, 0.45, 0.45, 9.2, mats.woodDark, 'Pergola_Post_NW');
  for (let py = 26.8; py <= 37.6; py += 0.9) {
    addSpecBox(pergolaGrp, 15.5, py, zTF + 9.0, 9.0, 0.22, 0.45, mats.woodTeak, 'Pergola_Rafter');
  }
  tfWalls.add(pergolaGrp);

  // Studio Hall Roof Slab (+32'-6") — tagged for cutaway hide
  const roofN = addSpecBox(tfSlabs, 0, 26.375, 32.0, 15.5, 7.625, 0.5, mats.coolRoofTile, 'TF_Hall_Roof_N');
  const roofSW = addSpecBox(tfSlabs, 0, 34.0, 32.0, 11.25, 6.0, 0.5, mats.coolRoofTile, 'TF_Hall_Roof_SW');
  const roofSE = addSpecBox(tfSlabs, 15.5, 34.0, 32.0, 9.5, 6.0, 0.5, mats.coolRoofTile, 'TF_Hall_Roof_SE');
  const roofOTSs = addSpecBox(tfSlabs, 11.25, 37.0, 32.0, 4.25, 3.0, 0.5, mats.coolRoofTile, 'TF_Hall_Roof_OTS_S');
  const hoodCurb = addSpecBox(tfSlabs, 11.0, 33.75, 32.5, 4.75, 3.5, 0.6, mats.ohtScreen, 'TF_OTS_Hood_Curb');
  const hoodCap = addSpecBox(tfSlabs, 10.8, 33.55, 33.6, 5.15, 3.9, 0.15, mats.parapetCap, 'TF_OTS_Hood_Cap');
  tfStudioRoofParts.push(roofN, roofSW, roofSE, roofOTSs, hoodCurb, hoodCap);

  buildFloorRoomsGroup('tf', tfGroup, zTF);
  buildSkirtingAndDado('tf', tfWalls, zTF, {
    n: {
      t_studio: [[4.9, 10.7]],
      t_bath: [[11.5, 14.5]],
      t_bar: [[15.5, 24.5]],
    },
    s: {
      t_mumty: [[2.8, 6.0]],
    },
    w: {
      t_bar: [[26.3, 38]],
    },
  });
  const tfBed = buildBedGroup(mats, false, 't_studio_queen');
  tfBed.position.set(5.6, zTF + 0.05, 33.4);
  tfBed.rotation.y = Math.PI;
  tfFurn.add(tfBed);
  const tfWardrobe = buildWardrobe(mats, 4.0, 't_studio_wardrobe');
  tfWardrobe.position.set(2.55, zTF + 0.05, 27.6);
  tfFurn.add(tfWardrobe);
  const tfBath = buildBathFixtures(mats, 4.25, 7.625, 't_bath_fix', 'north');
  tfBath.position.set(11.25 + 2.125, zTF + 0.05, 26.375 + 3.8125);
  tfFurn.add(tfBath);
  const tfBar = buildKitchenCounter(mats, 7.25, 11.0, 't_bar_counter', false);
  tfBar.position.set(15.5 + 3.625, zTF + 0.05, 26.375 + 5.5);
  tfFurn.add(tfBar);

  // NE Open Terrace Outdoor L-Sofa + West Terrace Lounge Chairs
  const tfLoungeSofa = buildSofaGroup(mats, 't_open_outdoor_sofa', true);
  tfLoungeSofa.position.set(18.5, zTF + 0.05, 4.2);
  tfFurn.add(tfLoungeSofa);
  const tfWestChairs = buildLoungePair(mats, 't_west_lounge');
  tfWestChairs.position.set(3.2, zTF + 0.05, 21.7);
  tfFurn.add(tfWestChairs);

  // =========================================================================
  // 5. ROOF_AND_TANKS (Read directly from GEOMETRY_REV_G.oht JSON truth)
  // =========================================================================
  const ohtBounds = GEOMETRY_REV_G.oht.mumty_roof_bounds_ft;
  addSpecBox(roofGroup, 0, 0, 30.5, STAIR_WELL_FT, 15.25, 0.5, mats.coolRoofTile, 'Mumty_Roof');

  const buildOHT = (name: string, cx: number, cy: number, diaFt: number, htFt: number) => {
    const oht = new THREE.Group();
    oht.name = name;
    const pedSide = Math.max(2.5, diaFt - 0.5);
    addSpecBox(oht, -pedSide / 2, -pedSide / 2, 31.0, pedSide, pedSide, 0.5, mats.parapetCap, `${name}_Pedestal`);
    const bodyH = Math.max(2.0, htFt - 0.3);
    const radius = diaFt / 2;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, bodyH, 24), mats.ohtTank);
    body.position.set(0, 31.5 + bodyH / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    oht.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.48, radius * 0.55, 0.3, 18), mats.gateMs);
    lid.position.set(0, 31.5 + bodyH + 0.15, 0);
    oht.add(lid);
    oht.position.set(cx, 0, cy);
    return oht;
  };
  GEOMETRY_REV_G.oht.tanks.forEach((tank) => {
    roofGroup.add(buildOHT(tank.id, tank.cx_ft, tank.cy_ft, tank.diameter_ft, tank.height_ft));
  });

  const ohtScreen = new THREE.Group();
  ohtScreen.name = 'OHT_Screen';
  const scrYMin = ohtBounds.y_min + 0.15;
  const scrYMax = ohtBounds.y_max - 0.15;
  const scrSpanY = scrYMax - scrYMin;
  for (const [px, py] of [[0.15, scrYMin], [STAIR_WELL_FT - 0.15, scrYMin], [0.15, scrYMax], [STAIR_WELL_FT - 0.15, scrYMax]]) {
    addSpecBox(ohtScreen, px - 0.12, py - 0.12, 31.0, 0.24, 0.24, 5.5, mats.ohtScreen, 'OHT_Post');
  }
  const ohtSpan = STAIR_WELL_FT - 0.3;
  for (let lz = 31.4; lz <= 36.2; lz += 0.65) {
    addSpecBox(ohtScreen, 0.15, scrYMin, lz, ohtSpan, 0.1, 0.2, mats.ohtScreen, 'OHT_Louver_N');
    addSpecBox(ohtScreen, 0.15, scrYMax - 0.1, lz, ohtSpan, 0.1, 0.2, mats.ohtScreen, 'OHT_Louver_S');
    addSpecBox(ohtScreen, 0.12, scrYMin, lz, 0.1, scrSpanY, 0.2, mats.ohtScreen, 'OHT_Louver_W');
    addSpecBox(ohtScreen, STAIR_WELL_FT - 0.22, scrYMin, lz, 0.1, scrSpanY, 0.2, mats.ohtScreen, 'OHT_Louver_E');
  }
  roofGroup.add(ohtScreen);

  // =========================================================================
  // 6. FACADE DETAILS (North + West Jaali, Louvers, Chajjas, Glass, Gates)
  // =========================================================================
  facadeGroup.add(buildTerracottaJaaliPanels(mats));

  const louversGroup = new THREE.Group();
  louversGroup.name = 'Louvers';
  for (let lx = 18.45; lx <= 22.55; lx += 0.34) {
    addSpecBox(louversGroup, lx, 0.15, zFF + 1.0, 0.12, 0.28, 8.2, mats.wpcLouvers, 'WPC_AC_Slat');
  }
  for (let ly = 17.35; ly <= 19.3; ly += 0.35) {
    addSpecBox(louversGroup, 0.15, ly, zFF, 0.28, 0.12, 9.5, mats.wpcLouvers, 'WPC_WBal_Slat_N');
  }
  for (let ly = 24.3; ly <= 26.15; ly += 0.35) {
    addSpecBox(louversGroup, 0.15, ly, zFF, 0.28, 0.12, 9.5, mats.wpcLouvers, 'WPC_WBal_Slat_S');
  }
  facadeGroup.add(louversGroup);

  const chajjasGroup = new THREE.Group();
  chajjasGroup.name = 'Chajjas';
  addSpecBox(chajjasGroup, STAIR_WELL_FT, -2.0, 8.6, 24.8 - STAIR_WELL_FT, 2.0, 0.5, mats.chajja, 'Chajja_North_CarGate');
  addSpecBox(chajjasGroup, STAIR_WELL_FT, -2.0, 21.5, 18.4 - STAIR_WELL_FT, 2.0, 0.5, mats.chajja, 'Chajja_North_GuestBalcony');
  facadeGroup.add(chajjasGroup);

  const glassGroup = new THREE.Group();
  glassGroup.name = 'Glass';
  addSpecBox(glassGroup, STAIR_WELL_FT + 0.05, 0.15, zFF, CAR_BAY_W_FT - 0.1, 0.08, 3.5, mats.glassRail, 'Glass_FF_NorthBal', false, false);
  addSpecBox(glassGroup, 0.15, 19.3, zFF, 0.08, 5.0, 3.5, mats.glassRail, 'Glass_FF_WestBal', false, false);
  const gTfN = addSpecBox(glassGroup, STAIR_WELL_FT, 0.18, zTF + 1.2, 24.3 - STAIR_WELL_FT, 0.08, 2.3, mats.glassRail, 'Glass_TF_North', false, false);
  const gTfW = addSpecBox(glassGroup, 0.18, 15.25, zTF + 1.2, 0.08, 11.125, 2.3, mats.glassRail, 'Glass_TF_West', false, false);
  tfOnlyFacadeParts.push(gTfN, gTfW);
  // Stair Tower subtle horizontal facade plaster reveal grooves (matching elevations)
  for (const rz of [9.0, 16.0, 26.0]) {
    const rn = addSpecBox(glassGroup, 0.0, -0.03, rz, STAIR_WELL_FT, 0.04, 0.06, mats.dadoTrim, `Reveal_N_${rz}`, false, false);
    const rw = addSpecBox(glassGroup, -0.03, 0.0, rz, 0.04, 15.25, 0.06, mats.dadoTrim, `Reveal_W_${rz}`, false, false);
    if (rz > 22.0) tfOnlyFacadeParts.push(rn, rw);
  }
  facadeGroup.add(glassGroup);

  const gatesGroup = new THREE.Group();
  gatesGroup.name = 'Gates';
  const buildSlattedGate = (
    name: string,
    orientation: 'north' | 'west',
    fixed: number,
    from: number,
    to: number,
    height: number,
    zBottom = 0.15,
  ) => {
    const gg = new THREE.Group();
    gg.name = name;
    const span = to - from;
    if (orientation === 'north') {
      addSpecBox(gg, from, fixed, zBottom, span, 0.15, 0.2, mats.gateFrame, `${name}_BotRail`);
      addSpecBox(gg, from, fixed, zBottom + height - 0.1, span, 0.15, 0.2, mats.gateFrame, `${name}_TopRail`);
      for (let gx = from + 0.15; gx < to - 0.1; gx += 0.42) {
        addSpecBox(gg, gx, fixed + 0.02, zBottom + 0.1, 0.12, 0.1, height - 0.2, mats.gateMs, `${name}_Slat`);
      }
    } else {
      addSpecBox(gg, fixed, from, zBottom, 0.15, span, 0.2, mats.gateFrame, `${name}_BotRail`);
      addSpecBox(gg, fixed, from, zBottom + height - 0.1, 0.15, span, 0.2, mats.gateFrame, `${name}_TopRail`);
      for (let gy = from + 0.15; gy < to - 0.1; gy += 0.42) {
        addSpecBox(gg, fixed + 0.02, gy, zBottom + 0.1, 0.1, 0.12, height - 0.2, mats.gateMs, `${name}_Slat`);
      }
    }
    gatesGroup.add(gg);
  };
  buildSlattedGate('Gate_Car_North', 'north', 0.2, 9.0, 18.0, 5.5);
  buildSlattedGate('Gate_2W_North', 'north', 0.2, 19.0, 24.5, 5.5);
  buildSlattedGate('Gate_West_Tenant', 'west', 0.2, 11.75, 14.75, 7.0, zGF);
  buildSlattedGate('Gate_West_Owner', 'west', -0.25, 16.5, 19.5, 5.5);
  facadeGroup.add(gatesGroup);

  // =========================================================================
  // 7. LANDSCAPE
  // =========================================================================
  const plantersGroup = new THREE.Group();
  plantersGroup.name = 'Planters';
  const planterCoords: [number, number, number][] = [
    [1.6, zTF + 0.04, 18.8],
    [1.6, zTF + 0.04, 21.5],
    [1.6, zTF + 0.04, 24.4],
    [11.2, zTF + 0.04, 1.8],
    [14.5, zTF + 0.04, 1.8],
    [22.5, zTF + 0.04, 10.5],
  ];
  planterCoords.forEach(([px, py, pz], idx) => {
    const p = buildPlanter(mats, `Terrace_Planter_${idx + 1}`);
    p.position.set(px, py, pz);
    plantersGroup.add(p);
  });
  landscapeGroup.add(plantersGroup);

  const treesGroup = new THREE.Group();
  treesGroup.name = 'Trees';
  const treeCoords: [number, number, number][] = [
    [-30.0, 10.0, 1.0], // Moved clear of View 1 NW camera line of sight (F10b)
    [29.5, -18.0, 0.9],
    [-14.0, 32.0, 1.1],
  ];
  treeCoords.forEach(([tx, tz, sc], idx) => {
    const t = buildRoadsideTree(mats, sc, `Street_Tree_${idx + 1}`);
    t.position.set(tx, 0, tz);
    treesGroup.add(t);
  });
  landscapeGroup.add(treesGroup);

  // =========================================================================
  // 8. TODO_STRUCTURE Markers (Zero invented columns — V14 = 0)
  // =========================================================================
  const todoStructureGroup = new THREE.Group();
  todoStructureGroup.name = 'TODO_STRUCTURE';
  todoStructureGroup.userData.columnsCount = 0;
  todoStructureGroup.userData.note = 'Column layout pending structural engineer.';
  const colMat = new THREE.LineBasicMaterial({ color: 0xd97706 });
  const todoBoxPts = [
    new THREE.Vector3(0.2, 0.25, 0.2),
    new THREE.Vector3(24.8, 0.25, 0.2),
    new THREE.Vector3(24.8, 0.25, 39.8),
    new THREE.Vector3(0.2, 0.25, 39.8),
    new THREE.Vector3(0.2, 0.25, 0.2),
  ];
  const todoFrame = new THREE.Line(new THREE.BufferGeometry().setFromPoints(todoBoxPts), colMat);
  todoFrame.name = 'TODO_STRUCTURE_Plot_Frame';
  todoStructureGroup.add(todoFrame);
  todoStructureGroup.visible = false;
  root.add(todoStructureGroup);

  const setExplodedFactor = (factor: number) => {
    ffGroup.position.y = factor * 11.0;
    tfGroup.position.y = factor * 22.0;
    roofGroup.position.y = factor * 31.0;
  };

  const buildWallCutCaps = (wallGrp: THREE.Group, targetParent: THREE.Group, zFloor: number, tag: string) => {
    const capGrp = new THREE.Group();
    capGrp.name = `${tag}_Wall_Cut_Caps`;
    wallGrp.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const size = new THREE.Vector3();
    for (const child of wallGrp.children) {
      if (child.name === 'Skirting_And_Dado' || child.name === 'TF_Bar_Pergola') continue;
      if (!(child as THREE.Mesh).isMesh) continue;
      box.setFromObject(child);
      box.getSize(size);
      if (box.max.y >= zFloor + 9.0 && (size.x <= 0.85 || size.z <= 0.85)) {
        addSpecBox(
          capGrp,
          box.min.x,
          box.min.z,
          box.max.y - 0.04,
          size.x,
          size.z,
          0.07,
          mats.wallCutCap,
          `${child.name}_cut_cap`,
          false,
          false,
        );
      }
    }
    capGrp.visible = false;
    targetParent.add(capGrp);
    return capGrp;
  };

  const cutCapsByFloor: Record<FloorKey, THREE.Group> = {
    gf: buildWallCutCaps(gfWalls, gfGroup, zGF, 'GF'),
    ff: buildWallCutCaps(ffWalls, ffGroup, zFF, 'FF'),
    tf: buildWallCutCaps(tfWalls, tfGroup, zTF, 'TF'),
  };

  const setCutawayMode = (mode: CutawayMode) => {
    cutCapsByFloor.gf.visible = mode === 'gf';
    cutCapsByFloor.ff.visible = mode === 'ff';
    cutCapsByFloor.tf.visible = mode === 'tf';

    if (mode === 'none') {
      gfGroup.visible = true;
      ffGroup.visible = true;
      tfGroup.visible = true;
      roofGroup.visible = true;
      facadeGroup.visible = true;
      facadeGroup.children.forEach((c) => (c.visible = true));
      tfOnlyFacadeParts.forEach((p) => (p.visible = true));
      siteGroup.visible = true;
      landscapeGroup.visible = true;
      tfStudioRoofParts.forEach((p) => (p.visible = true));
    } else if (mode === 'gf') {
      gfGroup.visible = true;
      ffGroup.visible = false;
      tfGroup.visible = false;
      roofGroup.visible = false;
      facadeGroup.visible = true;
      // Hide upper-level facade parts for crisp GF isometric cutaway
      facadeGroup.children.forEach((c) => {
        c.visible = c.name === 'Plinth' || c.name === 'Gates';
      });
      siteGroup.visible = false;
      landscapeGroup.visible = false;
    } else if (mode === 'ff') {
      gfGroup.visible = true;
      ffGroup.visible = true;
      tfGroup.visible = false;
      roofGroup.visible = false;
      facadeGroup.visible = true;
      facadeGroup.children.forEach((c) => {
        c.visible = c.name !== 'Jaali';
      });
      tfOnlyFacadeParts.forEach((p) => (p.visible = false));
      siteGroup.visible = false;
      landscapeGroup.visible = false;
    } else if (mode === 'tf') {
      gfGroup.visible = true;
      ffGroup.visible = true;
      tfGroup.visible = true;
      roofGroup.visible = true;
      facadeGroup.visible = true;
      facadeGroup.children.forEach((c) => (c.visible = true));
      tfOnlyFacadeParts.forEach((p) => (p.visible = true));
      siteGroup.visible = false;
      landscapeGroup.visible = true;
      tfStudioRoofParts.forEach((p) => (p.visible = false));
    }
  };

  // Walkthrough filter material pool (cached & cleanly disposed)
  const ghostWallMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    roughness: 0.72,
    metalness: 0.02,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const ghostSolidSepMat = new THREE.MeshStandardMaterial({
    color: '#F43F5E',
    roughness: 0.65,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const dimFloorMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.92,
    metalness: 0.0,
  });
  const tintMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getTintMaterial = (hex: string, highlighted: boolean): THREE.MeshStandardMaterial => {
    const key = `${hex}_${highlighted ? 'hi' : 'norm'}`;
    let m = tintMatCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.68,
        metalness: 0.02,
        emissive: highlighted ? new THREE.Color(hex) : new THREE.Color('#000000'),
        emissiveIntensity: highlighted ? 0.16 : 0,
      });
      tintMatCache.set(key, m);
    }
    return m;
  };

  const wallGroupsByFloor: Record<FloorKey, THREE.Group[]> = {
    gf: [gfWalls],
    ff: [ffWalls],
    tf: [tfWalls],
  };
  const furnByFloor: Record<FloorKey, THREE.Group> = {
    gf: gfFurn,
    ff: ffFurn,
    tf: tfFurn,
  };

  // Snapshot original materials on wall meshes once
  (['gf', 'ff', 'tf'] as FloorKey[]).forEach((fk) => {
    wallGroupsByFloor[fk].forEach((grp) => {
      grp.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (!mesh.userData.defaultMat) {
            mesh.userData.defaultMat = mesh.material;
          }
        }
      });
    });
  });

  const setWalkthroughFilters = (floor: FloorKey | null, filters: WalkthroughFilterState | null) => {
    const restoreAllMaterials = () => {
      (['gf', 'ff', 'tf'] as FloorKey[]).forEach((fk) => {
        furnByFloor[fk].visible = true;
        floorTileMeshes[fk].forEach((m) => {
          if (m.userData.defaultMat) m.material = m.userData.defaultMat;
        });
        wallGroupsByFloor[fk].forEach((grp) => {
          grp.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              if (mesh.userData.defaultMat) mesh.material = mesh.userData.defaultMat;
            }
          });
        });
      });
    };

    if (!floor || !filters) {
      restoreAllMaterials();
      setCutawayMode('none');
      return;
    }

    const active = filters.enabled;
    const openTop = active && filters.openCeiling;
    const ghost = active && filters.ghostWalls;
    const showFurn = active ? filters.showFurniture : true;
    const zoneTint = active && filters.vastuZoneTint;
    const focus = active ? filters.zoneFocus : 'all';

    // 1. Ceiling / upper-floor visibility
    if (openTop) {
      setCutawayMode(floor);
      siteGroup.visible = true;
      landscapeGroup.visible = true;
    } else {
      setCutawayMode('none');
      facadeGroup.children.forEach((c) => (c.visible = true));
    }

    // 2. Per-floor furniture & material filters
    (['gf', 'ff', 'tf'] as FloorKey[]).forEach((fk) => {
      furnByFloor[fk].visible = showFurn;

      // Walls: ghost X-ray only on active floor when enabled
      const applyGhost = ghost && fk === floor;
      wallGroupsByFloor[fk].forEach((grp) => {
        grp.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            if (applyGhost) {
              mesh.material = mesh.name === 'solid_wall_ff' ? ghostSolidSepMat : ghostWallMat;
            } else if (mesh.userData.defaultMat) {
              mesh.material = mesh.userData.defaultMat;
            }
          }
        });
      });

      // Floor tiles: zone color tint and/or focus mask on active floor
      floorTileMeshes[fk].forEach((mesh) => {
        const room = mesh.userData.roomSpec as RoomSpec | undefined;
        if (!room || fk !== floor) {
          if (mesh.userData.defaultMat) mesh.material = mesh.userData.defaultMat;
          return;
        }
        const matches = roomMatchesZoneFocus(room, focus);
        if (focus !== 'all' && !matches) {
          mesh.material = dimFloorMat;
        } else if (zoneTint || focus !== 'all') {
          const hex = ROOM_TINTS[room.kind] ?? '#F5F0E6';
          mesh.material = getTintMaterial(hex, focus !== 'all' && matches);
        } else if (mesh.userData.defaultMat) {
          mesh.material = mesh.userData.defaultMat;
        }
      });
    });
  };

  const setCarOption = (car: CarOption) => {
    brezzaMesh.visible = car === 'brezza';
    tharMesh.visible = car === 'thar';
    swiftMesh.visible = car === 'swift';
  };

  return {
    root,
    floors: {
      gf: gfGroup,
      ff: ffGroup,
      tf: tfGroup,
      roof: roofGroup,
    },
    roomProxies,
    todoStructureGroup,
    contextNeighboursGroup,
    setExplodedFactor,
    setCutawayMode,
    setWalkthroughFilters,
    setCarOption,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mm) => mm.dispose());
          }
        }
      });
      colMat.dispose();
      ghostWallMat.dispose();
      ghostSolidSepMat.dispose();
      dimFloorMat.dispose();
      tintMatCache.forEach((m) => m.dispose());
      tintMatCache.clear();
    },
  };
}
