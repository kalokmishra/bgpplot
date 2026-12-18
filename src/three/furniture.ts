import * as THREE from 'three';
import { ResidenceMaterials } from './materials';

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export type CarOption = 'brezza' | 'thar' | 'swift' | 'none';

export const CAR_OPTIONS: {
  id: CarOption;
  label: string;
  shortLabel: string;
  dimensions: string;
  lengthFt: number;
  widthFt: number;
}[] = [
  {
    id: 'brezza',
    label: 'Maruti Brezza (Compact SUV)',
    shortLabel: 'Brezza',
    dimensions: '13′-1″ × 5′-11″',
    lengthFt: 13.08,
    widthFt: 5.92,
  },
  {
    id: 'thar',
    label: 'Mahindra Thar (4×4 SUV)',
    shortLabel: 'Thar',
    dimensions: '13′-1″ × 6′-0″',
    lengthFt: 13.08,
    widthFt: 6.0,
  },
  {
    id: 'swift',
    label: 'Maruti Swift (Hatchback)',
    shortLabel: 'Swift',
    dimensions: '12′-8″ × 5′-8″',
    lengthFt: 12.66,
    widthFt: 5.68,
  },
  {
    id: 'none',
    label: 'Empty Parking Bay',
    shortLabel: 'No Car',
    dimensions: '14′-9″ × 11′-3″',
    lengthFt: 0,
    widthFt: 0,
  },
];

/**
 * Maruti Brezza (13'-1" x 5'-11" -> 13.08 ft x 5.92 ft, ~5.4 ft high), facing North (-Z)
 */
export function buildBrezzaCar(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Car_Maruti_Brezza';
  const length = 13.08;
  const width = 5.92;

  addBox(g, width, 2.2, length, 0, 2.0, 0, mats.carBody);
  addBox(g, width + 0.08, 0.55, length + 0.1, 0, 1.0, 0, mats.carTrim);
  addBox(g, width - 0.55, 1.75, 6.8, 0, 3.85, 0.9, mats.carGlass);
  addBox(g, width - 0.65, 0.18, 6.4, 0, 4.78, 1.0, mats.carBody);
  addBox(g, 0.14, 0.18, 5.6, -2.1, 4.95, 1.0, mats.chrome);
  addBox(g, 0.14, 0.18, 5.6, 2.1, 4.95, 1.0, mats.chrome);
  // Side mirrors + grille + front & rear lamps
  addBox(g, 0.45, 0.28, 0.35, -width / 2 - 0.18, 3.2, -1.65, mats.carTrim);
  addBox(g, 0.45, 0.28, 0.35, width / 2 + 0.18, 3.2, -1.65, mats.carTrim);
  addBox(g, 3.6, 0.85, 0.14, 0, 2.15, -length / 2 - 0.03, mats.carTrim);
  addBox(g, 0.95, 0.42, 0.14, -2.15, 2.35, -length / 2 - 0.03, mats.ceramic, false);
  addBox(g, 0.95, 0.42, 0.14, 2.15, 2.35, -length / 2 - 0.03, mats.ceramic, false);
  addBox(g, 1.0, 0.36, 0.12, -2.05, 2.45, length / 2 + 0.03, mats.bikePaint, false);
  addBox(g, 1.0, 0.36, 0.12, 2.05, 2.45, length / 2 + 0.03, mats.bikePaint, false);

  const wheelGeo = new THREE.CylinderGeometry(1.12, 1.12, 0.72, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.76, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelCoords: [number, number][] = [
    [-width / 2 + 0.2, -3.9],
    [width / 2 - 0.2, -3.9],
    [-width / 2 + 0.2, 3.9],
    [width / 2 - 0.2, 3.9],
  ];
  for (const [wx, wz] of wheelCoords) {
    const tire = new THREE.Mesh(wheelGeo, mats.rubber);
    tire.position.set(wx, 1.12, wz);
    tire.castShadow = true;
    g.add(tire);
    const rim = new THREE.Mesh(rimGeo, mats.chrome);
    rim.position.set(wx, 1.12, wz);
    g.add(rim);
  }
  return g;
}

/**
 * Mahindra Thar 4x4 (13'-1" x 6'-0", ~6.0 ft tall), boxy off-roader with rear spare wheel facing North (-Z)
 */
export function buildTharSuv(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Car_Mahindra_Thar';
  const length = 12.2;
  const width = 5.95;

  // High ground-clearance chassis & bumpers
  addBox(g, width + 0.15, 0.6, length + 0.4, 0, 1.25, 0, mats.carTrim);
  // Boxy hood + lower tub body
  addBox(g, width - 0.35, 2.25, length, 0, 2.6, 0, mats.tharBody);
  // Flared matte wheel arches (front & rear, left & right)
  for (const sx of [-width / 2 + 0.05, width / 2 - 0.05]) {
    addBox(g, 0.55, 0.45, 2.9, sx, 2.25, -3.6, mats.carTrim);
    addBox(g, 0.55, 0.45, 2.9, sx, 2.25, 3.5, mats.carTrim);
  }
  // Upright cabin glass + boxy matte hardtop roof
  addBox(g, width - 0.6, 2.15, 6.7, 0, 4.65, 1.85, mats.carGlass);
  addBox(g, width - 0.45, 0.28, 6.9, 0, 5.82, 1.9, mats.carTrim);
  // Pillar ribs & side mirrors
  addBox(g, width - 0.45, 2.2, 0.32, 0, 4.65, -1.35, mats.tharBody);
  addBox(g, width - 0.45, 2.2, 0.38, 0, 4.65, 1.6, mats.tharBody);
  addBox(g, width - 0.45, 2.2, 0.35, 0, 4.65, 5.15, mats.tharBody);
  addBox(g, 0.42, 0.45, 0.35, -width / 2 - 0.1, 3.85, -1.1, mats.carTrim);
  addBox(g, 0.42, 0.45, 0.35, width / 2 + 0.1, 3.85, -1.1, mats.carTrim);

  // Signature vertical 7-slot grille + twin round headlamps
  addBox(g, 3.2, 1.45, 0.18, 0, 2.8, -length / 2 - 0.05, mats.carTrim);
  for (let gx = -1.2; gx <= 1.21; gx += 0.4) {
    addBox(g, 0.16, 1.1, 0.22, gx, 2.8, -length / 2 - 0.08, mats.chrome, false);
  }
  const lampGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.16, 16);
  lampGeo.rotateX(Math.PI / 2);
  for (const lx of [-2.15, 2.15]) {
    const hl = new THREE.Mesh(lampGeo, mats.ceramic);
    hl.position.set(lx, 2.85, -length / 2 - 0.06);
    g.add(hl);
  }

  // Tailgate-mounted spare off-road wheel
  const wheelGeo = new THREE.CylinderGeometry(1.28, 1.28, 0.85, 20);
  const rimGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.89, 12);
  const spareTire = new THREE.Mesh(wheelGeo, mats.rubber);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0, 3.1, length / 2 + 0.48);
  spareTire.castShadow = true;
  g.add(spareTire);
  const spareRim = new THREE.Mesh(rimGeo, mats.chrome);
  spareRim.rotation.x = Math.PI / 2;
  spareRim.position.set(0, 3.1, length / 2 + 0.48);
  g.add(spareRim);

  // 4 All-terrain wheels
  wheelGeo.rotateZ(Math.PI / 2);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelCoords: [number, number][] = [
    [-width / 2 + 0.18, -3.6],
    [width / 2 - 0.18, -3.6],
    [-width / 2 + 0.18, 3.5],
    [width / 2 - 0.18, 3.5],
  ];
  for (const [wx, wz] of wheelCoords) {
    const tire = new THREE.Mesh(wheelGeo, mats.rubber);
    tire.position.set(wx, 1.28, wz);
    tire.castShadow = true;
    g.add(tire);
    const rim = new THREE.Mesh(rimGeo, mats.chrome);
    rim.position.set(wx, 1.28, wz);
    g.add(rim);
  }
  return g;
}

/**
 * Maruti Swift (12'-8" x 5'-8", ~5.0 ft tall), compact sporty hatchback facing North (-Z)
 */
export function buildSwiftHatch(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Car_Maruti_Swift';
  const length = 12.66;
  const width = 5.68;

  // Lower sporty body & trim
  addBox(g, width, 1.85, length, 0, 1.75, 0, mats.swiftBody);
  addBox(g, width + 0.06, 0.42, length + 0.08, 0, 0.82, 0, mats.carTrim);
  // Sloped hatchback cabin glass & roof + side mirrors
  addBox(g, width - 0.65, 1.55, 6.2, 0, 3.4, 0.85, mats.carGlass);
  addBox(g, width - 0.72, 0.18, 5.2, 0, 4.24, 0.65, mats.swiftBody);
  addBox(g, 0.42, 0.25, 0.32, -width / 2 - 0.14, 2.85, -1.65, mats.swiftBody);
  addBox(g, 0.42, 0.25, 0.32, width / 2 + 0.14, 2.85, -1.65, mats.swiftBody);
  // Rear hatch spoiler lip
  addBox(g, width - 0.9, 0.16, 0.6, 0, 4.18, 3.55, mats.carTrim);
  // Honeycomb grille & swept headlights
  addBox(g, 3.3, 0.75, 0.14, 0, 1.75, -length / 2 - 0.03, mats.carTrim);
  addBox(g, 0.95, 0.45, 0.14, -2.05, 2.05, -length / 2 - 0.03, mats.ceramic, false);
  addBox(g, 0.95, 0.45, 0.14, 2.05, 2.05, -length / 2 - 0.03, mats.ceramic, false);

  const wheelGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.65, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.64, 0.64, 0.69, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const wheelCoords: [number, number][] = [
    [-width / 2 + 0.2, -3.7],
    [width / 2 - 0.2, -3.7],
    [-width / 2 + 0.2, 3.7],
    [width / 2 - 0.2, 3.7],
  ];
  for (const [wx, wz] of wheelCoords) {
    const tire = new THREE.Mesh(wheelGeo, mats.rubber);
    tire.position.set(wx, 1.0, wz);
    tire.castShadow = true;
    g.add(tire);
    const rim = new THREE.Mesh(rimGeo, mats.chrome);
    rim.position.set(wx, 1.0, wz);
    g.add(rim);
  }
  return g;
}

/**
 * Royal Enfield Bullet (6'-11" x 2'-7" -> 6.92 ft x 2.58 ft), facing North (-Z)
 */
export function buildBulletMotorcycle(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Motorcycle_Bullet';
  const wheelGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.35, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [-2.2, 2.2]) {
    const w = new THREE.Mesh(wheelGeo, mats.rubber);
    w.position.set(0, 0.95, wz);
    w.castShadow = true;
    g.add(w);
  }
  addBox(g, 1.0, 1.25, 1.8, 0, 1.45, 0.1, mats.chrome);
  addBox(g, 0.22, 0.24, 3.6, 0.62, 0.85, 1.0, mats.chrome);
  addBox(g, 1.1, 0.72, 1.9, 0, 2.6, -0.7, mats.bikePaint);
  addBox(g, 0.95, 0.42, 2.3, 0, 2.45, 1.1, mats.sofaFrame);
  addBox(g, 2.4, 0.15, 0.18, 0, 3.25, -1.65, mats.chrome);
  addBox(g, 0.55, 0.55, 0.55, 0, 2.85, -2.15, mats.chrome);
  return g;
}

/**
 * Honda Activa (6'-0" x 2'-3" -> 6.0 ft x 2.25 ft), facing North (-Z)
 */
export function buildActivaScooter(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Scooter_Activa';
  const wheelGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.32, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wz of [-1.85, 1.85]) {
    const w = new THREE.Mesh(wheelGeo, mats.rubber);
    w.position.set(0, 0.65, wz);
    w.castShadow = true;
    g.add(w);
  }
  addBox(g, 1.35, 0.25, 1.8, 0, 0.85, -0.2, mats.carTrim);
  addBox(g, 1.55, 1.35, 2.4, 0, 1.55, 1.2, mats.carBody);
  addBox(g, 1.15, 0.35, 2.1, 0, 2.35, 1.2, mats.sofaFrame);
  addBox(g, 1.3, 1.95, 0.65, 0, 1.85, -1.55, mats.carBody);
  addBox(g, 2.0, 0.25, 0.45, 0, 3.05, -1.55, mats.carTrim);
  return g;
}

/**
 * Bed (King 6'-6" x 6'-0", Queen 6'-6" x 5'-0") + Headboard + Comforter Blanket + 2 Pillows + Bedside Lamps
 */
export function buildBedGroup(
  mats: ResidenceMaterials,
  isKing: boolean,
  name: string,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  const w = isKing ? 6.0 : 5.0;
  const l = 6.5;

  // Soft woven area rug beneath bed
  addBox(g, w + 2.6, 0.04, l + 1.8, 0, 0.02, 0.35, mats.parapetCap, false);
  // Upholstered wooden base plinth
  addBox(g, w, 0.82, l, 0, 0.41, 0, mats.woodDark);
  // Crisp white sheeted mattress + folded sage duvet blanket
  addBox(g, w - 0.18, 0.52, l - 0.18, 0, 1.08, 0.04, mats.ceramic);
  addBox(g, w - 0.12, 0.28, l * 0.62, 0, 1.44, l * 0.17, mats.bedLinen);
  // Runner throw at foot of bed
  addBox(g, w - 0.06, 0.09, 1.45, 0, 1.59, l * 0.34, mats.sofaFrame);
  // Twin pillows + lumbar bolster cushions
  addBox(g, (w - 0.85) / 2, 0.3, 1.15, -w / 4, 1.56, -l / 2 + 0.85, mats.ceramic);
  addBox(g, (w - 0.85) / 2, 0.3, 1.15, w / 4, 1.56, -l / 2 + 0.85, mats.ceramic);
  addBox(g, (w - 1.5) / 2, 0.24, 0.65, -w / 4, 1.72, -l / 2 + 1.38, mats.bedLinen);
  addBox(g, (w - 1.5) / 2, 0.24, 0.65, w / 4, 1.72, -l / 2 + 1.38, mats.bedLinen);
  // Warm timber-framed headboard with sage upholstered panel
  addBox(g, w + 0.28, 3.35, 0.18, 0, 1.675, -l / 2 - 0.18, mats.woodTeak);
  addBox(g, w - 0.1, 2.75, 0.16, 0, 1.75, -l / 2 - 0.04, mats.headboardGreen);

  // 18" (1.5 ft) nightstands + warm table lamps on each side
  for (const side of [-1, 1]) {
    const nx = side * (w / 2 + 0.88);
    const nz = -l / 2 + 0.72;
    addBox(g, 1.38, 1.62, 1.38, nx, 0.81, nz, mats.woodTeak);
    addBox(g, 1.24, 0.08, 0.08, nx, 1.25, nz + 0.7, mats.woodDark, false);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.65, 12), mats.brass);
    lampBase.position.set(nx, 1.94, nz);
    g.add(lampBase);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.58, 16), mats.ceramic);
    lampShade.position.set(nx, 2.45, nz);
    lampShade.castShadow = true;
    g.add(lampShade);
  }
  return g;
}

/**
 * L-Shape / 3-Seat Sofa + Cushioned Sections + Throw Pillows + Coffee Table
 */
export function buildSofaGroup(mats: ResidenceMaterials, name: string, isLShape = false): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  // Soft woven living rug
  addBox(g, 7.8, 0.04, 6.2, 0, 0.02, 1.25, mats.parapetCap, false);
  // Base plinth
  addBox(g, 6.0, 0.48, 2.5, 0, 0.36, 0, mats.sofaFrame);
  // 3 Distinct seat cushions + 3 back cushions for realistic segmented look
  for (let i = -1; i <= 1; i++) {
    addBox(g, 1.74, 0.48, 2.05, i * 1.8, 0.84, 0.12, mats.sofaFabric);
    addBox(g, 1.72, 1.15, 0.42, i * 1.8, 1.48, -0.78, mats.sofaFabric);
  }
  addBox(g, 6.0, 1.68, 0.38, 0, 1.38, -1.06, mats.sofaFrame);
  addBox(g, 0.4, 1.28, 2.5, -2.8, 1.0, 0, mats.sofaFrame);
  addBox(g, 0.4, 1.28, 2.5, 2.8, 1.0, 0, mats.sofaFrame);
  // Decorative throw pillows
  addBox(g, 0.65, 0.65, 0.25, -2.1, 1.38, -0.45, mats.bedLinen);
  addBox(g, 0.65, 0.65, 0.25, 2.1, 1.38, -0.45, mats.headboardGreen);

  if (isLShape) {
    addBox(g, 2.5, 0.48, 3.6, -1.75, 0.36, 2.8, mats.sofaFrame);
    addBox(g, 2.15, 0.48, 1.65, -1.75, 0.84, 2.05, mats.sofaFabric);
    addBox(g, 2.15, 0.48, 1.65, -1.75, 0.84, 3.78, mats.sofaFabric);
    addBox(g, 0.45, 1.42, 3.6, -2.8, 1.25, 2.8, mats.sofaFabric);
  }
  // Airy coffee table with slender legs + tray decor
  addBox(g, 3.2, 0.14, 1.8, 0.45, 1.15, 2.9, mats.woodTeak);
  for (const [lx, lz] of [[-0.95, 2.15], [1.85, 2.15], [-0.95, 3.65], [1.85, 3.65]]) {
    addBox(g, 0.14, 1.08, 0.14, lx, 0.54, lz, mats.woodDark);
  }
  addBox(g, 1.1, 0.08, 0.8, 0.45, 1.26, 2.9, mats.ceramic, false);
  return g;
}

/**
 * TV Console + Flat-Screen Television
 */
export function buildTvConsole(mats: ResidenceMaterials, width = 4.2, name = 'TV_Console'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  addBox(g, width, 1.3, 1.2, 0, 0.65, 0, mats.woodTeak);
  addBox(g, width - 0.3, 0.1, 1.15, 0, 1.35, 0, mats.ceramic);
  addBox(g, width - 0.5, 2.1, 0.12, 0, 3.2, -0.35, mats.windowFrame);
  addBox(g, width - 0.7, 1.85, 0.04, 0, 3.2, -0.28, mats.carTrim, false);
  return g;
}

/**
 * Dining Table (4'-0" x 2'-9") + 4 Chairs with Slender Legs
 */
export function buildDiningGroup(mats: ResidenceMaterials, name: string): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  addBox(g, 4.0, 0.16, 2.75, 0, 2.46, 0, mats.woodTeak);
  for (const [lx, lz] of [[-1.7, -1.1], [1.7, -1.1], [-1.7, 1.1], [1.7, 1.1]]) {
    addBox(g, 0.22, 2.38, 0.22, lx, 1.19, lz, mats.woodDark);
  }
  // Center table runner & plates
  addBox(g, 2.8, 0.04, 0.8, 0, 2.56, 0, mats.ceramic, false);

  const chairOffsets: [number, number, number][] = [
    [-0.95, -1.85, 0],
    [0.95, -1.85, 0],
    [-0.95, 1.85, Math.PI],
    [0.95, 1.85, Math.PI],
  ];
  for (const [cx, cz, rot] of chairOffsets) {
    const ch = new THREE.Group();
    addBox(ch, 1.32, 0.16, 1.32, 0, 1.48, 0, mats.sofaFabric);
    addBox(ch, 1.32, 1.35, 0.14, 0, 2.22, -0.58, mats.woodTeak);
    for (const [clx, clz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
      addBox(ch, 0.12, 1.4, 0.12, clx, 0.7, clz, mats.woodDark);
    }
    ch.position.set(cx, 0, cz);
    ch.rotation.y = rot;
    g.add(ch);
  }
  return g;
}

/**
 * L-Shape Granite Kitchen Counter (2'-0" deep) + 4-Burner Hob + Sink + Refrigerator
 */
export function buildKitchenCounter(
  mats: ResidenceMaterials,
  wRoom: number,
  hRoom: number,
  name: string,
  includeFridge = true,
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  const depth = 2.0;
  const counterH = 2.85;

  const eastX = wRoom / 2 - depth / 2;
  addBox(g, depth, counterH - 0.18, hRoom - 2.0, eastX, (counterH - 0.18) / 2, 0.5, mats.woodDark);
  addBox(g, depth + 0.08, 0.18, hRoom - 1.9, eastX, counterH, 0.5, mats.granite);

  const southLen = includeFridge ? Math.max(2.1, wRoom - depth - 2.65) : wRoom - depth - 0.6;
  const southCenterX = includeFridge ? wRoom / 2 - depth - southLen / 2 + 0.1 : -depth / 2 - 0.1;
  const southZ = hRoom / 2 - depth / 2;
  addBox(g, southLen, counterH - 0.18, depth, southCenterX, (counterH - 0.18) / 2, southZ, mats.woodDark);
  addBox(g, southLen + 0.08, 0.18, depth + 0.08, southCenterX, counterH, southZ, mats.granite);

  // Glass 4-burner hob + 4 brass/iron burner rings
  addBox(g, 1.6, 0.12, 2.1, eastX, counterH + 0.14, -0.8, mats.windowFrame);
  for (const [bx, bz] of [[-0.38, -0.48], [0.38, -0.48], [-0.38, 0.48], [0.38, 0.48]]) {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 12), mats.chrome);
    burner.position.set(eastX + bx, counterH + 0.22, -0.8 + bz);
    g.add(burner);
  }
  // Steel Sink & Faucet centered inside South counter
  const sinkX = includeFridge ? southCenterX + 0.15 : -depth / 2 - 0.2;
  addBox(g, 1.8, 0.1, 1.4, sinkX, counterH + 0.12, southZ, mats.chrome);
  addBox(g, 0.12, 0.6, 0.12, sinkX, counterH + 0.45, southZ + 0.65, mats.chrome);

  if (includeFridge) {
    // Double-door Refrigerator along mid-West wall, clear of North throat and SW OTS door
    addBox(g, 2.0, 5.6, 2.1, -wRoom / 2 + 1.15, 2.8, -0.65, mats.chrome);
    addBox(g, 0.08, 0.08, 2.14, -wRoom / 2 + 2.16, 3.85, -0.65, mats.windowFrame, false);
  }
  return g;
}

/**
 * Bath Fixtures (Sculpted WC + Vanity Basin & Mirror + Shower tray) positioned strictly clear of door swing
 */
export function buildBathFixtures(
  mats: ResidenceMaterials,
  w: number,
  h: number,
  name: string,
  entrySide: 'north' | 'south' = 'north',
): THREE.Group {
  const g = new THREE.Group();
  g.name = name;

  if (entrySide === 'south') {
    // South-entry baths (door at bottom West swings North): keep South 2.7 ft clear
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 1.32, 16), mats.ceramic);
    bowl.position.set(-w / 2 + 0.95, 0.66, -h / 2 + 1.35);
    bowl.castShadow = true;
    g.add(bowl);
    addBox(g, 1.25, 1.15, 0.52, -w / 2 + 0.95, 1.9, -h / 2 + 0.46, mats.ceramic);

    // Vanity along East wall below shower, East of door swing
    addBox(g, 1.25, 1.6, 1.55, w / 2 - 0.72, 0.8, -h / 2 + 3.55, mats.woodTeak);
    addBox(g, 1.3, 0.42, 1.6, w / 2 - 0.72, 2.52, -h / 2 + 3.55, mats.ceramic);
    addBox(g, 0.08, 2.1, 1.4, w / 2 - 0.14, 4.3, -h / 2 + 3.55, mats.windowGlass, false);

    // Recessed shower wet tray in NE corner
    addBox(g, Math.min(2.4, w * 0.54), 0.14, 2.35, w / 2 - 1.32, 0.07, -h / 2 + 1.35, mats.ceramic);
  } else {
    // North-entry baths (door at top swings South 2.5 ft): keep North 2.7 ft clear
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 1.32, 16), mats.ceramic);
    bowl.position.set(-w / 2 + 1.25, 0.66, -h / 2 + 3.65);
    bowl.castShadow = true;
    g.add(bowl);
    addBox(g, 0.52, 1.15, 1.25, -w / 2 + 0.42, 1.9, -h / 2 + 3.65, mats.ceramic);

    // Vanity on East wall below door arc
    addBox(g, 1.25, 1.6, 1.55, w / 2 - 0.72, 0.8, -h / 2 + 3.65, mats.woodTeak);
    addBox(g, 1.3, 0.42, 1.6, w / 2 - 0.72, 2.52, -h / 2 + 3.65, mats.ceramic);
    addBox(g, 0.08, 2.1, 1.4, w / 2 - 0.14, 4.3, -h / 2 + 3.65, mats.windowGlass, false);

    // Recessed shower wet tray across South end
    addBox(g, Math.min(2.9, w - 0.7), 0.14, 2.15, 0, 0.07, h / 2 - 1.28, mats.ceramic);
  }
  return g;
}

/**
 * Washing Machine inside OTS shaft
 */
export function buildWashingMachine(mats: ResidenceMaterials, name = 'OTS_Washer'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  addBox(g, 2.0, 2.8, 2.0, 0, 1.4, 0, mats.ceramic);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.15, 16), mats.windowFrame);
  drum.rotation.x = Math.PI / 2;
  drum.position.set(0, 1.45, -1.02);
  g.add(drum);
  return g;
}

/**
 * AC Outdoor Condenser Unit (for AC / Utility Nook)
 */
export function buildAcUnit(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'AC_Condenser';
  addBox(g, 2.8, 2.1, 1.1, 0, 1.05, 0, mats.ceramic);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 18), mats.windowFrame);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(-0.4, 1.05, -0.58);
  g.add(fan);
  return g;
}

/**
 * Mandir Unit (fits 2'-0" N-S alcove; open front faces local +Z -> rotated -Math.PI/2 to face WEST)
 */
export function buildMandirUnit(mats: ResidenceMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Mandir_Cabinet';
  addBox(g, 1.82, 2.2, 1.4, 0, 1.1, 0, mats.woodTeak);
  addBox(g, 1.78, 2.6, 0.2, 0, 3.5, -0.58, mats.woodDark);
  addBox(g, 0.14, 2.6, 0.14, -0.78, 3.5, 0.56, mats.woodTeak);
  addBox(g, 0.14, 2.6, 0.14, 0.78, 3.5, 0.56, mats.woodTeak);
  addBox(g, 1.86, 0.35, 1.5, 0, 4.95, 0, mats.woodTeak);
  addBox(g, 0.45, 0.75, 0.45, 0, 2.58, 0.08, mats.brass);
  return g;
}

/**
 * Wardrobe / Almirah (depth 2'-0")
 */
export function buildWardrobe(mats: ResidenceMaterials, width: number, name: string): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  addBox(g, width, 7.0, 2.0, 0, 3.5, 0, mats.woodTeak);
  addBox(g, 0.05, 6.8, 0.06, 0, 3.5, 1.02, mats.woodDark);
  return g;
}

/**
 * Circular Terracotta Planter (2'-0" diameter) + Shrub
 */
export function buildPlanter(mats: ResidenceMaterials, name: string): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  const potGeo = new THREE.CylinderGeometry(1.0, 0.78, 1.6, 16);
  const pot = new THREE.Mesh(potGeo, mats.planterPot);
  pot.position.y = 0.8;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const leafOffsets: [number, number, number, number][] = [
    [0, 2.15, 0, 0.85],
    [-0.45, 1.9, 0.35, 0.55],
    [0.45, 1.95, -0.3, 0.58],
    [0.1, 2.5, 0.2, 0.5],
  ];
  for (let i = 0; i < leafOffsets.length; i++) {
    const [lx, ly, lz, rad] = leafOffsets[i];
    const fGeo = new THREE.DodecahedronGeometry(rad, 1);
    const fMesh = new THREE.Mesh(fGeo, i % 2 === 0 ? mats.greeneryDark : mats.greeneryLight);
    fMesh.position.set(lx, ly, lz);
    fMesh.castShadow = true;
    g.add(fMesh);
  }
  return g;
}

/**
 * Outdoor Balcony / Terrace Lounge Chairs + Side Table
 */
export function buildLoungePair(mats: ResidenceMaterials, name: string): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  for (const offset of [-1.4, 1.4]) {
    const ch = new THREE.Group();
    addBox(ch, 2.1, 0.45, 2.1, 0, 0.85, 0, mats.sofaFabric);
    addBox(ch, 2.1, 1.4, 0.35, 0, 1.5, -0.9, mats.woodTeak);
    addBox(ch, 2.0, 0.7, 2.0, 0, 0.35, 0, mats.woodDark);
    ch.position.set(0, 0, offset);
    ch.rotation.y = offset < 0 ? 0.25 : -0.25;
    g.add(ch);
  }
  const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 16), mats.woodTeak);
  tbl.position.set(1.6, 0.6, 0);
  tbl.castShadow = true;
  g.add(tbl);
  return g;
}

/**
 * Multi-part Roadside Tree (placed strictly OUTSIDE plot footprint)
 */
export function buildRoadsideTree(mats: ResidenceMaterials, scale = 1, name = 'Tree'): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  const trunkGeo = new THREE.CylinderGeometry(0.45 * scale, 0.72 * scale, 8.5 * scale, 10);
  const trunk = new THREE.Mesh(trunkGeo, mats.woodDark);
  trunk.position.y = 4.25 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const canopySpecs: [number, number, number, number, boolean][] = [
    [0, 10.2 * scale, 0, 4.2 * scale, true],
    [-2.4 * scale, 8.8 * scale, 1.6 * scale, 3.1 * scale, false],
    [2.5 * scale, 9.0 * scale, -1.4 * scale, 3.2 * scale, true],
    [0.4 * scale, 12.2 * scale, 0.5 * scale, 2.8 * scale, false],
  ];
  for (const [cx, cy, cz, r, dark] of canopySpecs) {
    const geo = new THREE.IcosahedronGeometry(r, 1);
    const m = new THREE.Mesh(geo, dark ? mats.greeneryDark : mats.greeneryLight);
    m.position.set(cx, cy, cz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}
