import * as THREE from 'three';
import { MATERIAL_PALETTE } from '../data/geometry_rev_g';

export interface ResidenceMaterials {
  extWall: THREE.MeshStandardMaterial;
  intWall: THREE.MeshStandardMaterial;
  solidWall: THREE.MeshStandardMaterial;
  wallCutCap: THREE.MeshStandardMaterial;
  slabConcrete: THREE.MeshStandardMaterial;
  skirtingRoom: THREE.MeshStandardMaterial;
  washroomDado: THREE.MeshStandardMaterial;
  dadoTrim: THREE.MeshStandardMaterial;
  plinthStone: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  wpcLouvers: THREE.MeshStandardMaterial;
  gateMs: THREE.MeshStandardMaterial;
  gateFrame: THREE.MeshStandardMaterial;
  glassRail: THREE.MeshPhysicalMaterial;
  skylightGlass: THREE.MeshPhysicalMaterial;
  windowGlass: THREE.MeshPhysicalMaterial;
  windowFrame: THREE.MeshStandardMaterial;
  chajja: THREE.MeshStandardMaterial;
  coolRoofTile: THREE.MeshStandardMaterial;
  parapetCap: THREE.MeshStandardMaterial;
  ohtScreen: THREE.MeshStandardMaterial;
  ohtTank: THREE.MeshStandardMaterial;
  floorLiving: THREE.MeshStandardMaterial;
  floorWet: THREE.MeshStandardMaterial;
  floorKitchen: THREE.MeshStandardMaterial;
  floorTerrace: THREE.MeshStandardMaterial;
  floorCar: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodTeak: THREE.MeshStandardMaterial;
  sofaFabric: THREE.MeshStandardMaterial;
  sofaFrame: THREE.MeshStandardMaterial;
  bedLinen: THREE.MeshStandardMaterial;
  headboardGreen: THREE.MeshStandardMaterial;
  granite: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  greeneryDark: THREE.MeshStandardMaterial;
  greeneryLight: THREE.MeshStandardMaterial;
  planterPot: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  westLanePaver: THREE.MeshStandardMaterial;
  groundEarth: THREE.MeshStandardMaterial;
  neighbourWall: THREE.MeshStandardMaterial;
  neighbourContext: THREE.MeshStandardMaterial;
  carBody: THREE.MeshPhysicalMaterial;
  tharBody: THREE.MeshPhysicalMaterial;
  swiftBody: THREE.MeshPhysicalMaterial;
  carTrim: THREE.MeshStandardMaterial;
  carGlass: THREE.MeshPhysicalMaterial;
  bikePaint: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random for crisp repeatable procedural textures
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createResidenceMaterials(maxAnisotropy = 4): ResidenceMaterials {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Weathered Warm Off-White Plaster (#F7F1E6, 4 ft repeat)
  const [plasterCanvas, pCtx] = createCanvas(256, 256);
  pCtx.fillStyle = MATERIAL_PALETTE.externalWall;
  pCtx.fillRect(0, 0, 256, 256);
  const randPlaster = mulberry32(101);
  for (let i = 0; i < 4000; i++) {
    const x = randPlaster() * 256;
    const y = randPlaster() * 256;
    const v = randPlaster();
    pCtx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(130,115,95,0.05)';
    pCtx.fillRect(x, y, 2 + randPlaster() * 3, 2 + randPlaster() * 3);
  }
  const plasterMap = trackTex(makeTexture(plasterCanvas, 1, 1, true, maxAnisotropy));

  // Plaster bump
  const [plasterBumpC, pbCtx] = createCanvas(256, 256);
  pbCtx.fillStyle = '#808080';
  pbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3500; i++) {
    const x = randPlaster() * 256;
    const y = randPlaster() * 256;
    const shade = Math.floor(110 + randPlaster() * 35);
    pbCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    pbCtx.fillRect(x, y, 3, 3);
  }
  const plasterBump = trackTex(makeTexture(plasterBumpC, 1, 1, false, maxAnisotropy));

  // 1b. Interior Matte Warm-Greige Wall Plaster (#D9CFC0 — clearly distinct from bright floor tiles)
  const [intPlasterCanvas, ipCtx] = createCanvas(256, 256);
  ipCtx.fillStyle = '#D9CFC0';
  ipCtx.fillRect(0, 0, 256, 256);
  const randIntPlaster = mulberry32(151);
  for (let i = 0; i < 4500; i++) {
    const x = randIntPlaster() * 256;
    const y = randIntPlaster() * 256;
    const v = randIntPlaster();
    ipCtx.fillStyle = v > 0.5 ? 'rgba(255,252,245,0.08)' : 'rgba(95,82,68,0.07)';
    ipCtx.fillRect(x, y, 2 + randIntPlaster() * 4, 2 + randIntPlaster() * 4);
  }
  const intPlasterMap = trackTex(makeTexture(intPlasterCanvas, 1, 1, true, maxAnisotropy));

  // 2. Plinth Dark Stone Cladding (#44403C)
  const [stoneCanvas, sCtx] = createCanvas(512, 256);
  const [stoneBumpC, sbCtx] = createCanvas(512, 256);
  sCtx.fillStyle = '#292524';
  sCtx.fillRect(0, 0, 512, 256);
  sbCtx.fillStyle = '#303030';
  sbCtx.fillRect(0, 0, 512, 256);
  const randStone = mulberry32(202);
  const rows = 5;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -35;
    while (x < 512) {
      const w = 64 + randStone() * 82;
      const shadeDelta = Math.floor((randStone() - 0.5) * 24);
      const cr = Math.min(255, Math.max(0, 68 + shadeDelta));
      const cg = Math.min(255, Math.max(0, 64 + shadeDelta));
      const cb = Math.min(255, Math.max(0, 60 + shadeDelta));
      sCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
      sCtx.fillRect(x + 3, r * rowH + 3, w - 5, rowH - 5);

      const bumpShade = Math.floor(165 + randStone() * 55);
      sbCtx.fillStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
      sbCtx.fillRect(x + 3, r * rowH + 3, w - 5, rowH - 5);
      x += w;
    }
  }
  const stoneMap = trackTex(makeTexture(stoneCanvas, 1, 1, true, maxAnisotropy));
  const stoneBump = trackTex(makeTexture(stoneBumpC, 1, 1, false, maxAnisotropy));

  // 3. Place-specific 4x4 Tile Grids (512x512 crisp 4x4 tiles with subtle variation + surface finish)
  const make4x4TileTexture = (
    palette: string[],
    groutHex: string,
    seed: number,
    style: 'vitrified' | 'antiskid' | 'paver' | 'kitchen' | 'terrace' | 'dado',
  ) => {
    const size = 512;
    const grid = 4;
    const step = size / grid;
    const [c, ctx] = createCanvas(size, size);
    const rng = mulberry32(seed);

    ctx.fillStyle = groutHex;
    ctx.fillRect(0, 0, size, size);

    const groutPx = style === 'paver' ? 5 : style === 'antiskid' ? 4 : 3;

    for (let r = 0; r < grid; r++) {
      for (let col = 0; col < grid; col++) {
        const tx = col * step + groutPx / 2;
        const ty = r * step + groutPx / 2;
        const tw = step - groutPx;
        const th = step - groutPx;

        const baseColor = palette[(r * 3 + col) % palette.length];
        ctx.fillStyle = baseColor;
        ctx.fillRect(tx, ty, tw, th);

        if (style === 'vitrified') {
          // Subtle diagonal marble vein on light room tiles
          ctx.strokeStyle = 'rgba(180, 168, 150, 0.16)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tx + rng() * tw * 0.4, ty + rng() * th * 0.2);
          ctx.bezierCurveTo(
            tx + tw * 0.45,
            ty + th * 0.35,
            tx + tw * 0.65,
            ty + th * 0.65,
            tx + tw * (0.6 + rng() * 0.35),
            ty + th * (0.7 + rng() * 0.25),
          );
          ctx.stroke();
        } else if (style === 'antiskid') {
          // Fine tactile anti-skid speckle pattern inside each washroom floor tile
          for (let s = 0; s < 95; s++) {
            const sx = tx + 3 + rng() * (tw - 6);
            const sy = ty + 3 + rng() * (th - 6);
            ctx.fillStyle = rng() > 0.45 ? 'rgba(51, 65, 85, 0.28)' : 'rgba(255, 255, 255, 0.35)';
            ctx.fillRect(sx, sy, 2.5, 2.5);
          }
        } else if (style === 'paver') {
          // Matte grit & beveled rim for exterior brown/grey parking pavers
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 2, ty + 2, tw - 4, th - 4);
          for (let s = 0; s < 85; s++) {
            const sx = tx + 4 + rng() * (tw - 8);
            const sy = ty + 4 + rng() * (th - 8);
            ctx.fillStyle = rng() > 0.5 ? 'rgba(41, 37, 36, 0.22)' : 'rgba(231, 229, 228, 0.16)';
            ctx.fillRect(sx, sy, 3, 3);
          }
        } else if (style === 'kitchen' || style === 'terrace') {
          for (let s = 0; s < 45; s++) {
            const sx = tx + 3 + rng() * (tw - 6);
            const sy = ty + 3 + rng() * (th - 6);
            ctx.fillStyle = 'rgba(120, 113, 108, 0.14)';
            ctx.fillRect(sx, sy, 2, 2);
          }
        } else if (style === 'dado') {
          // Soft horizontal gloss highlight on 7 ft washroom dado wall tiles
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fillRect(tx + 4, ty + 4, tw - 8, th * 0.35);
        }
      }
    }

    return trackTex(makeTexture(c, 1, 1, true, maxAnisotropy));
  };

  // Room light-ivory/cream 4x4 glazed tiles
  const livingTileMap = make4x4TileTexture(
    ['#FAF6EE', '#F4EEE2', '#F7F3EA', '#F1EAD9'],
    '#B5AA99',
    301,
    'vitrified',
  );
  // Washroom matte anti-skid slate/stone 4x4 tiles
  const wetTileMap = make4x4TileTexture(
    ['#C8D3E0', '#B8C5D4', '#C0CCD9', '#B0BECD'],
    '#475569',
    302,
    'antiskid',
  );
  // Kitchen warm beige-stone 4x4 matte tiles
  const kitchenTileMap = make4x4TileTexture(
    ['#EDE4D3', '#E3D7C3', '#E9DEC8', '#DECFA5'],
    '#9B8E7B',
    303,
    'kitchen',
  );
  // Parking exterior brownish-grey 4x4 heavy-duty paver tiles
  const parkingTileMap = make4x4TileTexture(
    ['#8A7E73', '#7A7068', '#91857A', '#736A62'],
    '#3B3632',
    304,
    'paver',
  );
  // Terrace & balconies warm sandstone exterior 4x4 tiles
  const terraceTileMap = make4x4TileTexture(
    ['#E8DCCA', '#DFD0BC', '#E4D6C3', '#D9C9B4'],
    '#A89984',
    305,
    'terrace',
  );
  // Cool roof 4x4 reflective tiles
  const coolRoofMap = make4x4TileTexture(
    ['#D8D5D0', '#D1CEC9', '#DCDBD6', '#CBC8C3'],
    '#9E9A94',
    306,
    'terrace',
  );
  // Washroom 7 ft wall dado tiles (rich slate-blue clearly contrasting with wall and floor)
  const dadoWallMap = make4x4TileTexture(
    ['#7B8FA6', '#6F849C', '#8295AB', '#687C94'],
    '#334155',
    307,
    'dado',
  );

  // 4. Teak Wood Texture
  const [woodCanvas, wCtx] = createCanvas(256, 256);
  wCtx.fillStyle = MATERIAL_PALETTE.woodTeak;
  wCtx.fillRect(0, 0, 256, 256);
  const randWood = mulberry32(404);
  for (let y = 0; y < 256; y += 2) {
    wCtx.fillStyle = randWood() > 0.5 ? 'rgba(92,40,12,0.18)' : 'rgba(217,119,6,0.1)';
    wCtx.fillRect(0, y, 256, 2);
  }
  const woodMap = trackTex(makeTexture(woodCanvas, 1, 1, true, maxAnisotropy));

  // 5. Terracotta Clay Texture
  const [terraCanvas, tCtx] = createCanvas(256, 256);
  tCtx.fillStyle = MATERIAL_PALETTE.terracottaBase;
  tCtx.fillRect(0, 0, 256, 256);
  const randTerra = mulberry32(505);
  for (let i = 0; i < 2000; i++) {
    tCtx.fillStyle = randTerra() > 0.5 ? 'rgba(254,215,170,0.08)' : 'rgba(67,20,7,0.1)';
    tCtx.fillRect(randTerra() * 256, randTerra() * 256, 3, 3);
  }
  const terraMap = trackTex(makeTexture(terraCanvas, 1, 1, true, maxAnisotropy));

  // 6. Asphalt Road Texture
  const [roadCanvas, rCtx] = createCanvas(256, 256);
  rCtx.fillStyle = '#334155';
  rCtx.fillRect(0, 0, 256, 256);
  const randRoad = mulberry32(606);
  for (let i = 0; i < 5000; i++) {
    const shade = Math.floor(42 + randRoad() * 30);
    rCtx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
    rCtx.fillRect(randRoad() * 256, randRoad() * 256, 2, 2);
  }
  const roadMap = trackTex(makeTexture(roadCanvas, 8, 3, true, maxAnisotropy));

  return {
    extWall: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: plasterMap,
        bumpMap: plasterBump,
        bumpScale: 0.015,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    intWall: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: intPlasterMap,
        bumpMap: plasterBump,
        bumpScale: 0.012,
        roughness: 0.9,
        metalness: 0.0,
      }),
    ),
    solidWall: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#C7BCB0',
        bumpMap: plasterBump,
        bumpScale: 0.015,
        roughness: 0.9,
        metalness: 0.0,
      }),
    ),
    wallCutCap: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#333A45',
        roughness: 0.65,
        metalness: 0.08,
      }),
    ),
    slabConcrete: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E2E6EC',
        roughness: 0.85,
        metalness: 0.0,
      }),
    ),
    skirtingRoom: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#3E322B',
        roughness: 0.44,
        metalness: 0.06,
      }),
    ),
    washroomDado: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: dadoWallMap,
        roughness: 0.36,
        metalness: 0.05,
      }),
    ),
    dadoTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.38,
        metalness: 0.12,
      }),
    ),
    plinthStone: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: stoneMap,
        bumpMap: stoneBump,
        bumpScale: 0.035,
        roughness: 0.82,
        metalness: 0.05,
      }),
    ),
    terracotta: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: terraMap,
        roughness: 0.8,
        metalness: 0.02,
      }),
    ),
    wpcLouvers: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.wpcLouvers,
        map: woodMap,
        roughness: 0.58,
        metalness: 0.05,
      }),
    ),
    gateMs: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.gateMsSlate,
        roughness: 0.42,
        metalness: 0.72,
      }),
    ),
    gateFrame: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.gateMsDark,
        roughness: 0.38,
        metalness: 0.78,
      }),
    ),
    glassRail: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: MATERIAL_PALETTE.glassRail,
        transparent: true,
        opacity: 0.55,
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    skylightGlass: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: MATERIAL_PALETTE.glassRail,
        transparent: true,
        opacity: 0.5,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    windowGlass: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#93C5FD',
        transparent: true,
        opacity: 0.45,
        roughness: 0.05,
        metalness: 0.1,
        clearcoat: 1.0,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
    windowFrame: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.windowFrame,
        roughness: 0.35,
        metalness: 0.65,
      }),
    ),
    chajja: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.chajjaConcrete,
        roughness: 0.78,
        metalness: 0.05,
      }),
    ),
    coolRoofTile: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: coolRoofMap,
        roughness: 0.74,
        metalness: 0.02,
      }),
    ),
    parapetCap: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.parapetCap,
        roughness: 0.7,
        metalness: 0.05,
      }),
    ),
    ohtScreen: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.ohtScreen,
        roughness: 0.4,
        metalness: 0.75,
      }),
    ),
    ohtTank: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.42,
        metalness: 0.1,
      }),
    ),
    floorLiving: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: livingTileMap,
        roughness: 0.42,
        metalness: 0.03,
      }),
    ),
    floorWet: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: wetTileMap,
        roughness: 0.78,
        metalness: 0.01,
      }),
    ),
    floorKitchen: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: kitchenTileMap,
        roughness: 0.62,
        metalness: 0.02,
      }),
    ),
    floorTerrace: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: terraceTileMap,
        roughness: 0.74,
        metalness: 0.02,
      }),
    ),
    floorCar: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: parkingTileMap,
        roughness: 0.85,
        metalness: 0.02,
      }),
    ),
    woodDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.woodDark,
        map: woodMap,
        roughness: 0.52,
        metalness: 0.04,
      }),
    ),
    woodTeak: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: woodMap,
        roughness: 0.48,
        metalness: 0.04,
      }),
    ),
    sofaFabric: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.sofaFabric,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    sofaFrame: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.sofaFrame,
        roughness: 0.65,
        metalness: 0.1,
      }),
    ),
    bedLinen: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.bedLinen,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    headboardGreen: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.headboardGreen,
        roughness: 0.78,
        metalness: 0.0,
      }),
    ),
    granite: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.graniteCounter,
        roughness: 0.25,
        metalness: 0.12,
      }),
    ),
    ceramic: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.sanitaryCeramic,
        roughness: 0.18,
        metalness: 0.05,
      }),
    ),
    brass: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#D97706',
        roughness: 0.22,
        metalness: 0.88,
      }),
    ),
    greeneryDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.greeneryDark,
        roughness: 0.78,
        metalness: 0.0,
      }),
    ),
    greeneryLight: trackMat(
      new THREE.MeshStandardMaterial({
        color: MATERIAL_PALETTE.greeneryLight,
        roughness: 0.72,
        metalness: 0.0,
      }),
    ),
    planterPot: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#B45309',
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    roadAsphalt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: roadMap,
        roughness: 0.9,
        metalness: 0.02,
      }),
    ),
    westLanePaver: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#94A3B8',
        roughness: 0.88,
        metalness: 0.02,
      }),
    ),
    groundEarth: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#D6D3CE',
        roughness: 0.95,
        metalness: 0.0,
      }),
    ),
    neighbourWall: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E2DDD4',
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    neighbourContext: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E7E5E4',
        transparent: true,
        opacity: 0.55,
        roughness: 0.9,
        metalness: 0.0,
      }),
    ),
    carBody: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#E2E8F0',
        roughness: 0.22,
        metalness: 0.48,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
    ),
    tharBody: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#292524',
        roughness: 0.34,
        metalness: 0.35,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
      }),
    ),
    swiftBody: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#DC2626',
        roughness: 0.2,
        metalness: 0.45,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
    ),
    carTrim: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.55,
        metalness: 0.2,
      }),
    ),
    carGlass: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#1E293B',
        transparent: true,
        opacity: 0.65,
        roughness: 0.05,
        metalness: 0.2,
        clearcoat: 1.0,
      }),
    ),
    bikePaint: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#0F172A',
        roughness: 0.25,
        metalness: 0.65,
        clearcoat: 0.9,
      }),
    ),
    chrome: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        roughness: 0.14,
        metalness: 0.94,
      }),
    ),
    rubber: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#18181B',
        roughness: 0.85,
        metalness: 0.05,
      }),
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
