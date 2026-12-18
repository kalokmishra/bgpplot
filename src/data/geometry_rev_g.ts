export type RoomKind =
  | 'stair'
  | 'car'
  | 'wet'
  | 'circ'
  | 'pooja'
  | 'living'
  | 'bed'
  | 'vent'
  | 'residual'
  | 'bal'
  | 'util'
  | 'store'
  | 'open';

export interface RoomSpec {
  id: string;
  name: string;
  x_ft: number;
  y_ft: number;
  w_ft: number;
  h_ft: number;
  kind: RoomKind;
  source: string;
  wall_height_ft: number;
}

export interface FloorSpec {
  key: 'gf' | 'ff' | 'tf';
  label: string;
  level: string;
  total_sqft: number;
  residual_sqft: number;
  rooms: RoomSpec[];
}

export interface GateSpec {
  name: string;
  edge: 'north' | 'west';
  x_from?: number;
  x_to?: number;
  y_from?: number;
  y_to?: number;
  note: string;
}

export interface GeometryRevG {
  project: string;
  units: string;
  plot: {
    width_ft: number;
    depth_ft: number;
    north_road: string;
    west_lane_ft: number;
    east_side: string;
    south_side: string;
  };
  levels_ft: {
    NGL: number;
    plinth_top: number;
    FFL_1: number;
    terrace_FFL: number;
    parapet_top: number;
    mumty_top: number;
    hall_roof: number;
    OHT_top: number;
  };
  wall_thickness_ft: {
    external: number;
    internal: number;
    guest_tenant_solid: number;
  };
  floors: FloorSpec[];
  gates: GateSpec[];
  solid_wall_ff: {
    y: number;
    x_from: number;
    x_to: number;
    note: string;
  };
  skylight_tf: {
    x: number;
    y: number;
    w: number;
    h: number;
    note: string;
  };
  stair: {
    risers_per_flight: number;
    riser_ft: number;
    tread_ft: number;
    flight_clear_ft: number;
    rise_per_floor_ft: number;
    note: string;
  };
  oht: {
    count: number;
    volume_l_each: number;
    location: string;
  };
  version: string;
  image_conflicts: string[];
}

export const GEOMETRY_REV_G: GeometryRevG = {
  project: '25 x 40 ft NW corner residence, Bhagalpur, Bihar (Rev G, based on Rev E layout)',
  units: 'feet, origin at NW plot corner; x = east, y = south, z = up from NGL (0 ft)',
  plot: {
    width_ft: 25,
    depth_ft: 40,
    north_road: 'north edge, width to confirm (3.7 m claimed)',
    west_lane_ft: 10,
    east_side: 'blank neighbour wall',
    south_side: 'blank neighbour wall',
  },
  levels_ft: {
    NGL: 0,
    plinth_top: 2.5,
    FFL_1: 12.5,
    terrace_FFL: 22.5,
    parapet_top: 26.0,
    mumty_top: 31.0,
    hall_roof: 32.5,
    OHT_top: 36.5,
  },
  wall_thickness_ft: {
    external: 0.75,
    internal: 0.375,
    guest_tenant_solid: 0.75,
  },
  floors: [
    {
      key: 'gf',
      label: 'Ground floor',
      level: 'Plinth +2′-6″, FFL ±0′-0″ NGL',
      total_sqft: 998.3,
      residual_sqft: 118.4,
      rooms: [
        { id: 'g_stair', name: 'Staircase (NW)', x_ft: 0, y_ft: 0, w_ft: 7, h_ft: 14.75, kind: 'stair', source: '7′-0″ × 14′-9″ on image', wall_height_ft: 9.5 },
        { id: 'g_car', name: 'Brezza car bay', x_ft: 7, y_ft: 0, w_ft: 11.25, h_ft: 14.75, kind: 'car', source: '11′-3″ × 14′-9″ on image', wall_height_ft: 9.5 },
        { id: 'g_bike', name: 'Bullet + Activa bay', x_ft: 19.125, y_ft: 0, w_ft: 5.875, h_ft: 7.625, kind: 'car', source: '5′-10.5″ × 7′-7.5″ on image', wall_height_ft: 9.5 },
        { id: 'g_bath1', name: 'Attached bath 1', x_ft: 20.5, y_ft: 7.625, w_ft: 4.5, h_ft: 6.75, kind: 'wet', source: '4′-6″ × 6′-9″ on image', wall_height_ft: 9.5 },
        { id: 'g_entry', name: 'North main entry hall', x_ft: 0, y_ft: 14.75, w_ft: 10.25, h_ft: 2, kind: 'circ', source: 'North main entry 3′-0″', wall_height_ft: 9.5 },
        { id: 'g_mandir', name: 'Mandir (NE)', x_ft: 10.25, y_ft: 14.75, w_ft: 3, h_ft: 2, kind: 'pooja', source: '3′-0″ × 2′-0″ on image', wall_height_ft: 9.5 },
        { id: 'g_liv', name: 'Living + dining', x_ft: 0, y_ft: 16.75, w_ft: 13.25, h_ft: 9.625, kind: 'living', source: '13′-3″ wide; image says 12′-0″ deep, only 9′-7.5″ fits', wall_height_ft: 9.5 },
        { id: 'g_ext', name: 'Living extension', x_ft: 13.25, y_ft: 16.75, w_ft: 1.875, h_ft: 6.625, kind: 'living', source: 'Gap between living and bedroom 1', wall_height_ft: 9.5 },
        { id: 'g_bed1', name: 'Bedroom 1 (queen)', x_ft: 15.125, y_ft: 14.75, w_ft: 9.875, h_ft: 8.625, kind: 'bed', source: '9′-10.5″ × 8′-7.5″ on image', wall_height_ft: 9.5 },
        { id: 'g_pass', name: 'Passage', x_ft: 13.25, y_ft: 23.375, w_ft: 11.75, h_ft: 3, kind: 'circ', source: '3′-0″ passage on image', wall_height_ft: 9.5 },
        { id: 'g_master', name: 'Master bedroom SW (king)', x_ft: 0, y_ft: 26.375, w_ft: 11.25, h_ft: 11, kind: 'bed', source: '11′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 'g_bath2', name: 'Common bath 2', x_ft: 11.25, y_ft: 26.375, w_ft: 4.25, h_ft: 7.625, kind: 'wet', source: '4′-3″ × 7′-7.5″ on image', wall_height_ft: 9.5 },
        { id: 'g_ots', name: 'OTS wash shaft', x_ft: 11.25, y_ft: 34, w_ft: 4.25, h_ft: 3, kind: 'vent', source: '4′-3″ × 3′-0″ on image', wall_height_ft: 9.5 },
        { id: 'g_kit', name: 'Kitchen (SE)', x_ft: 15.5, y_ft: 26.375, w_ft: 7.25, h_ft: 11, kind: 'wet', source: '7′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 'g_res_s', name: 'Unassigned (south of master)', x_ft: 0, y_ft: 37.375, w_ft: 11.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_k', name: 'Unassigned (south of kitchen)', x_ft: 15.5, y_ft: 37.375, w_ft: 7.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_e', name: 'Unassigned (kitchen east)', x_ft: 22.75, y_ft: 26.375, w_ft: 2.25, h_ft: 13.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_o', name: 'Unassigned (south of OTS)', x_ft: 11.25, y_ft: 37, w_ft: 4.25, h_ft: 3, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_c', name: 'Unassigned (north gap)', x_ft: 13.25, y_ft: 14.75, w_ft: 1.875, h_ft: 2, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_w', name: 'Unassigned (car/bike wall)', x_ft: 18.25, y_ft: 0, w_ft: 0.875, h_ft: 7.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_b', name: 'Unassigned (bath 1 west)', x_ft: 18.25, y_ft: 7.625, w_ft: 2.25, h_ft: 7.125, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
      ],
    },
    {
      key: 'ff',
      label: 'First floor',
      level: 'FFL +12′-6″',
      total_sqft: 994.0,
      residual_sqft: 129.8,
      rooms: [
        { id: 'f_stair', name: 'Staircase (NW)', x_ft: 0, y_ft: 0, w_ft: 7, h_ft: 14.75, kind: 'stair', source: 'Top of GF→FF flights', wall_height_ft: 9.5 },
        { id: 'f_land', name: 'Shared landing', x_ft: 0, y_ft: 14.75, w_ft: 7, h_ft: 2, kind: 'circ', source: 'Guest and 1BHK entries', wall_height_ft: 9.5 },
        { id: 'f_nbal', name: 'North balcony', x_ft: 7, y_ft: 0, w_ft: 11.25, h_ft: 3.5, kind: 'bal', source: '11′-3″ × 3′-6″ on image', wall_height_ft: 3.5 },
        { id: 'f_ac', name: 'AC / utility nook', x_ft: 18.25, y_ft: 0, w_ft: 4.5, h_ft: 3.5, kind: 'util', source: '4′-6″ × 3′-6″ on image', wall_height_ft: 9.5 },
        { id: 'f_guest', name: 'Guest bedroom (king)', x_ft: 7, y_ft: 3.5, w_ft: 11.25, h_ft: 11.75, kind: 'bed', source: '11′-3″ × 11′-10.5″ on image', wall_height_ft: 9.5 },
        { id: 'f_gbath', name: 'Attached guest bath', x_ft: 20.5, y_ft: 3.5, w_ft: 4.5, h_ft: 7, kind: 'wet', source: '4′-6″ × 7′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_tea', name: 'Tea / wardrobe', x_ft: 18.25, y_ft: 10.5, w_ft: 4.5, h_ft: 4.5, kind: 'store', source: '4′-6″ × 4′-6″ on image', wall_height_ft: 9.5 },
        { id: 'f_tentry', name: '1BHK entry', x_ft: 7, y_ft: 15.5, w_ft: 11.25, h_ft: 1.75, kind: 'circ', source: 'Tenant entry from landing', wall_height_ft: 9.5 },
        { id: 'f_store', name: 'Owner store room', x_ft: 18.25, y_ft: 15.5, w_ft: 6.75, h_ft: 7.625, kind: 'store', source: 'Image says 8′-0″ × 7′-7.5″; only 6′-9″ fits', wall_height_ft: 9.5 },
        { id: 'f_wbal', name: 'Recessed west balcony', x_ft: 0, y_ft: 17.25, w_ft: 3.25, h_ft: 9, kind: 'bal', source: 'Image says 3′-3″ × 12′-0″; only 9′-0″ fits', wall_height_ft: 3.5 },
        { id: 'f_tliv', name: '1BHK living + dining', x_ft: 3.25, y_ft: 17.25, w_ft: 15, h_ft: 9.125, kind: 'living', source: 'Image says 11′-6″ × 11′-0″ (154 sq ft incl. throat); dimensions as fitted', wall_height_ft: 9.5 },
        { id: 'f_throat', name: 'Kitchen throat (3′-0″)', x_ft: 18.25, y_ft: 23.125, w_ft: 6.75, h_ft: 3.25, kind: 'circ', source: '3′-0″ throat on image', wall_height_ft: 9.5 },
        { id: 'f_bed', name: '1BHK bedroom SW (king)', x_ft: 0, y_ft: 26.375, w_ft: 11.25, h_ft: 11, kind: 'bed', source: '11′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_bath', name: '1BHK bath', x_ft: 11.25, y_ft: 26.375, w_ft: 4.25, h_ft: 7.625, kind: 'wet', source: '4′-3″ × 7′-7.5″ on image', wall_height_ft: 9.5 },
        { id: 'f_ots', name: 'OTS wash shaft', x_ft: 11.25, y_ft: 34, w_ft: 4.25, h_ft: 3, kind: 'vent', source: '4′-3″ × 3′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_kit', name: '1BHK kitchen (SE)', x_ft: 15.5, y_ft: 26.375, w_ft: 7.25, h_ft: 11, kind: 'wet', source: '7′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_res_s', name: 'Unassigned (south of bedroom)', x_ft: 0, y_ft: 37.375, w_ft: 11.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_k', name: 'Unassigned (south of kitchen)', x_ft: 15.5, y_ft: 37.375, w_ft: 7.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_e', name: 'Unassigned (kitchen east)', x_ft: 22.75, y_ft: 26.375, w_ft: 2.25, h_ft: 13.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_o', name: 'Unassigned (south of OTS)', x_ft: 11.25, y_ft: 37, w_ft: 4.25, h_ft: 3, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_a', name: 'Unassigned (AC nook east)', x_ft: 22.75, y_ft: 0, w_ft: 2.25, h_ft: 3.5, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_g', name: 'Unassigned (guest bath west)', x_ft: 18.25, y_ft: 3.5, w_ft: 2.25, h_ft: 7, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_t', name: 'Unassigned (tea east)', x_ft: 22.75, y_ft: 10.5, w_ft: 2.25, h_ft: 4.75, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_l', name: 'Unassigned (landing gap)', x_ft: 0, y_ft: 16.75, w_ft: 7, h_ft: 0.5, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
      ],
    },
    {
      key: 'tf',
      label: 'Terrace floor',
      level: 'FFL +22′-6″',
      total_sqft: 1000.0,
      residual_sqft: 92.0,
      rooms: [
        { id: 't_mumty', name: 'Stair mumty (NW) + OHT', x_ft: 0, y_ft: 0, w_ft: 7, h_ft: 14.75, kind: 'stair', source: 'Two 1,000 L tanks on roof, top +36′-6″', wall_height_ft: 9.5 },
        { id: 't_entry', name: 'Terrace entry', x_ft: 0, y_ft: 14.75, w_ft: 7, h_ft: 2.5, kind: 'open', source: 'Open landing', wall_height_ft: 3.5 },
        { id: 't_open', name: 'Open north & central terrace', x_ft: 7, y_ft: 0, w_ft: 18, h_ft: 26.375, kind: 'open', source: 'Image: ~511 sq ft; geometry gives ~475 sq ft here', wall_height_ft: 3.5 },
        { id: 't_west', name: 'Open west terrace', x_ft: 0, y_ft: 17.25, w_ft: 7, h_ft: 9.125, kind: 'open', source: 'Planters, open to sky', wall_height_ft: 3.5 },
        { id: 't_studio', name: 'Terrace hall / studio SW (queen)', x_ft: 0, y_ft: 26.375, w_ft: 11.25, h_ft: 11, kind: 'bed', source: '11′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 't_bath', name: 'Terrace bath', x_ft: 11.25, y_ft: 26.375, w_ft: 4.25, h_ft: 7.625, kind: 'wet', source: '4′-3″ × 7′-7.5″ on image', wall_height_ft: 9.5 },
        { id: 't_ots', name: 'OTS shaft hood', x_ft: 11.25, y_ft: 34, w_ft: 4.25, h_ft: 3, kind: 'vent', source: '4′-3″ × 3′-0″ on image', wall_height_ft: 9.5 },
        { id: 't_bar', name: 'Bar / future kitchenette SE', x_ft: 15.5, y_ft: 26.375, w_ft: 7.25, h_ft: 11, kind: 'wet', source: '7′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 't_res_s', name: 'Unassigned (south of studio)', x_ft: 0, y_ft: 37.375, w_ft: 11.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 't_res_k', name: 'Unassigned (south of bar)', x_ft: 15.5, y_ft: 37.375, w_ft: 7.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 't_res_e', name: 'Unassigned (bar east)', x_ft: 22.75, y_ft: 26.375, w_ft: 2.25, h_ft: 13.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 't_res_o', name: 'Unassigned (south of OTS)', x_ft: 11.25, y_ft: 37, w_ft: 4.25, h_ft: 3, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
      ],
    },
  ],
  gates: [
    { name: 'Car gate', edge: 'north', x_from: 7.4, x_to: 17.6, note: "10'-4.5\" sliding MS, 5.5 ft high" },
    { name: '2W gate', edge: 'north', x_from: 19.0, x_to: 24.5, note: "5'-0\" swing/sliding" },
    { name: 'Owner west entry', edge: 'west', y_from: 16.75, y_to: 19.5, note: "3'-0\" door" },
  ],
  solid_wall_ff: {
    y: 15.25,
    x_from: 7,
    x_to: 25,
    note: '9-inch solid, no door',
  },
  skylight_tf: {
    x: 12.25,
    y: 19.5,
    w: 3,
    h: 3,
    note: 'Raised ~9 in curb over 1BHK dining; position approximate on image',
  },
  stair: {
    risers_per_flight: 9,
    riser_ft: 0.5555555555555556,
    tread_ft: 0.8333333333333334,
    flight_clear_ft: 3.5,
    rise_per_floor_ft: 10,
    note: 'dog-leg, open well, rails both sides',
  },
  oht: {
    count: 2,
    volume_l_each: 1000,
    location: 'NW stair mumty roof, top +36.5 ft (Vastu deviation; see spec)',
  },
  version: "Rev G, dimensions matched to the Rev E images (see 'source' fields)",
  image_conflicts: [
    'Owner store room printed 8′-0″ × 7′-7.5″; only 6′-9″ fits east of the 1BHK. Used 6′-9″ × 7′-7.5″.',
    'West balcony printed 3′-3″ × 12′-0″; only 9′-0″ fits before the SW bedroom. Used 3′-3″ × 9′-0″.',
    'Ground living printed 13′-3″ × 12′-0″; only 9′-7.5″ deep fits. Used 13′-3″ × 9′-7.5″ and a 1′-10.5″ living extension.',
    '1BHK living printed 11′-6″ × 11′-0″ (154 sq ft incl. throat and foyer); fits as 15′-0″ × 9′-1″ including dining.',
    'Open north terrace printed ~511 sq ft; geometry gives about 539 sq ft including west terrace.',
    'North elevation printed with NW stair tower on the LEFT (east side). Plan has the stair NW, which appears on the RIGHT when viewed from the road. Plan order kept; decision needed.',
    "Residual areas are unlabelled on the images and are kept as 'residual' so totals close to 1,000 sq ft.",
  ],
};

export interface CameraViewPreset {
  id: string;
  index: number;
  name: string;
  shortName: string;
  /** Spec coordinates: +x east, +y south, +z up */
  specPosition: [number, number, number];
  specTarget: [number, number, number];
  lensMm: number;
  notes: string;
}

/** Section 8.1 camera views */
export const CAMERA_VIEWS: CameraViewPreset[] = [
  {
    id: 'view_1',
    index: 1,
    name: 'NW street eye-level',
    shortName: '1 · NW Street',
    specPosition: [-40, -60, 5.5],
    specTarget: [12, 20, 12],
    lensMm: 35,
    notes: 'Shows north front and west lane',
  },
  {
    id: 'view_2',
    index: 2,
    name: 'North front',
    shortName: '2 · North Front',
    specPosition: [12.5, -70, 6],
    specTarget: [12.5, 20, 14],
    lensMm: 50,
    notes: 'Frontal, orthographic-like; NW tower on right when looking south',
  },
  {
    id: 'view_3',
    index: 3,
    name: 'West lane',
    shortName: '3 · West Lane',
    specPosition: [-60, 20, 6],
    specTarget: [0, 20, 14],
    lensMm: 35,
    notes: 'Shows west façade and recessed balcony',
  },
  {
    id: 'view_4',
    index: 4,
    name: 'Aerial corner',
    shortName: '4 · Aerial NW',
    specPosition: [-45, -45, 110],
    specTarget: [12, 20, 14],
    lensMm: 35,
    notes: 'Roof and terrace layout (~45° tilt)',
  },
  {
    id: 'view_5',
    index: 5,
    name: 'Rear SE check',
    shortName: '5 · Rear SE',
    specPosition: [80, 60, 45],
    specTarget: [12, 20, 14],
    lensMm: 35,
    notes: 'Blank east and south party walls, OHT',
  },
  {
    id: 'view_6',
    index: 6,
    name: 'Terrace interior',
    shortName: '6 · Terrace',
    // Spec notes z = 6 relative to terrace FFL (22.5 ft -> 28.5 ft) looking SW
    specPosition: [15, 5, 28.5],
    specTarget: [5, 26, 24.5],
    lensMm: 35,
    notes: 'Open terrace, skylight curb (3′×3′), planters, and south studio',
  },
];

export interface CutawayPreset {
  id: 'iso_gf' | 'iso_ff' | 'iso_tf';
  cutaway: 'gf' | 'ff' | 'tf';
  name: string;
  shortName: string;
  specPosition: [number, number, number];
  specTarget: [number, number, number];
  lensMm: number;
}

export const CUTAWAY_VIEWS: CutawayPreset[] = [
  {
    id: 'iso_gf',
    cutaway: 'gf',
    name: 'Ground Floor 3D Cutaway',
    shortName: 'Iso · GF Cutaway',
    specPosition: [-26, -24, 40],
    specTarget: [12.5, 20.5, 5.5],
    lensMm: 42,
  },
  {
    id: 'iso_ff',
    cutaway: 'ff',
    name: 'First Floor 3D Cutaway',
    shortName: 'Iso · FF Cutaway',
    specPosition: [-26, -24, 50],
    specTarget: [12.5, 20.5, 15.5],
    lensMm: 42,
  },
  {
    id: 'iso_tf',
    cutaway: 'tf',
    name: 'Terrace Floor 3D Cutaway',
    shortName: 'Iso · Terrace Cutaway',
    specPosition: [-26, -24, 60],
    specTarget: [12.5, 20.5, 25.5],
    lensMm: 42,
  },
];

export const ROOM_TINTS: Record<RoomKind, string> = {
  living: '#FBEFD2',
  bed: '#DDEFD9',
  wet: '#CFE6F0',
  store: '#E9E3F3',
  bal: '#F3E2C7',
  stair: '#E7E2D6',
  car: '#E5E7EB',
  open: '#FFFFFF',
  vent: '#BFE3F2',
  pooja: '#FCD9A8',
  util: '#E2E8F0',
  circ: '#F3F4F6',
  residual: '#F8FAFC',
};

export const MATERIAL_PALETTE = {
  externalWall: '#F7F1E6',
  internalWall: '#FFFFFF',
  plinthStone: '#44403C',
  terracottaBase: '#9A3412',
  terracottaAccent: '#FED7AA',
  wpcLouvers: '#B7791F',
  gateMsDark: '#334155',
  gateMsSlate: '#475569',
  glassRail: '#BAE6FD',
  windowFrame: '#1E293B',
  chajjaConcrete: '#1F2937',
  coolRoofTile: '#D6D3D1',
  parapetCap: '#CBD5E1',
  ohtScreen: '#1E293B',
  livingBedTile: '#F5F0E6',
  bathKitchenTile: '#E0E7EE',
  terraceTile: '#E7E5E4',
  sofaFabric: '#E7E5E4',
  sofaFrame: '#57534E',
  woodDark: '#78350F',
  woodTeak: '#B45309',
  bedLinen: '#DDEFD9',
  headboardGreen: '#166534',
  graniteCounter: '#E5E7EB',
  sanitaryCeramic: '#FFFFFF',
  greeneryDark: '#166534',
  greeneryLight: '#86EFAC',
} as const;

export function formatFeetInches(feet: number): string {
  const sign = feet < 0 ? '−' : '';
  const abs = Math.abs(feet);
  const wholeFeet = Math.floor(abs + 1e-6);
  const inchesRaw = (abs - wholeFeet) * 12;
  const roundedInches = Math.round(inchesRaw * 2) / 2;
  if (roundedInches >= 12) {
    return `${sign}${wholeFeet + 1}′-0″`;
  }
  const inchStr = Number.isInteger(roundedInches)
    ? `${roundedInches}`
    : roundedInches.toFixed(1).replace(/\.0$/, '');
  return `${sign}${wholeFeet}′-` + `${inchStr}″`;
}

/** Formats dimensions strictly in L × B (longer dimension × shorter dimension) */
export function formatLxB(wFt: number, hFt: number): string {
  const l = Math.max(wFt, hFt);
  const b = Math.min(wFt, hFt);
  return `${formatFeetInches(l)} × ${formatFeetInches(b)}`;
}
