import { GEOMETRY_REV_G, RoomKind, RoomSpec } from '../data/geometry_rev_g';

export type FloorKey = 'gf' | 'ff' | 'tf';

export type WalkthroughZoneFocus =
  | 'all'
  | 'living_bed'
  | 'wet_kitchen'
  | 'circ_stair'
  | 'north_wing'
  | 'south_wing';

export interface WalkthroughFilterState {
  enabled: boolean;
  openCeiling: boolean;
  ghostWalls: boolean;
  showFurniture: boolean;
  vastuZoneTint: boolean;
  zoneFocus: WalkthroughZoneFocus;
}

export const DEFAULT_UNFILTERED_STATE: WalkthroughFilterState = {
  enabled: false,
  openCeiling: false,
  ghostWalls: false,
  showFurniture: true,
  vastuZoneTint: false,
  zoneFocus: 'all',
};

export const DEFAULT_FILTERED_STATE: WalkthroughFilterState = {
  enabled: true,
  openCeiling: true,
  ghostWalls: true,
  showFurniture: true,
  vastuZoneTint: true,
  zoneFocus: 'all',
};

export interface WalkthroughWaypoint {
  id: string;
  label: string;
  specPosition: [number, number, number];
  specLookAt: [number, number, number];
  roomHintId?: string;
}

export interface FloorWalkthroughConfig {
  key: FloorKey;
  label: string;
  shortLabel: string;
  fflFt: number;
  eyeHeightFt: number;
  waypoints: WalkthroughWaypoint[];
}

export const WALKTHROUGH_FLOORS: Record<FloorKey, FloorWalkthroughConfig> = {
  gf: {
    key: 'gf',
    label: 'Ground Floor (Plinth +2′-6″)',
    shortLabel: 'Ground (+2′-6″)',
    fflFt: GEOMETRY_REV_G.levels_ft.plinth_top,
    eyeHeightFt: 5.2,
    waypoints: [
      {
        id: 'gf_road',
        label: 'North Road Approach',
        specPosition: [12.5, -8.5, 5.2],
        specLookAt: [11.5, 5.0, 7.6],
      },
      {
        id: 'gf_car',
        label: 'Car & 2W Porch',
        specPosition: [12.6, 6.0, 7.7],
        specLookAt: [11.8, 15.6, 7.2],
        roomHintId: 'g_car',
      },
      {
        id: 'gf_entry',
        label: 'Main Entry & Mandir',
        specPosition: [8.8, 15.6, 7.7],
        specLookAt: [11.6, 17.5, 6.8],
        roomHintId: 'g_mandir',
      },
      {
        id: 'gf_liv',
        label: 'Living + Dining',
        specPosition: [7.6, 20.8, 7.7],
        specLookAt: [4.2, 20.2, 6.1],
        roomHintId: 'g_liv',
      },
      {
        id: 'gf_pass',
        label: 'Passage & Bedroom 1',
        specPosition: [14.6, 24.4, 7.7],
        specLookAt: [20.4, 19.2, 6.2],
        roomHintId: 'g_bed1',
      },
      {
        id: 'gf_master',
        label: 'Master Bedroom (SW)',
        specPosition: [6.0, 29.2, 7.7],
        specLookAt: [5.6, 34.2, 5.5],
        roomHintId: 'g_master',
      },
      {
        id: 'gf_kit',
        label: 'SE Kitchen & OTS Shaft',
        specPosition: [17.4, 30.2, 7.7],
        specLookAt: [19.2, 34.5, 5.8],
        roomHintId: 'g_kit',
      },
    ],
  },
  ff: {
    key: 'ff',
    label: 'First Floor (FFL +12′-6″)',
    shortLabel: 'First (+12′-6″)',
    fflFt: GEOMETRY_REV_G.levels_ft.FFL_1,
    eyeHeightFt: 5.2,
    waypoints: [
      {
        id: 'ff_stair',
        label: 'NW Stair Landing',
        specPosition: [3.6, 15.4, 17.7],
        specLookAt: [9.8, 10.6, 16.4],
        roomHintId: 'f_land',
      },
      {
        id: 'ff_guest',
        label: 'Guest Suite & N. Balcony',
        specPosition: [12.4, 9.6, 17.7],
        specLookAt: [12.5, 1.8, 16.2],
        roomHintId: 'f_guest',
      },
      {
        id: 'ff_tea',
        label: 'Tea Niche & Guest Bath',
        specPosition: [19.8, 12.6, 17.7],
        specLookAt: [22.4, 6.8, 16.4],
        roomHintId: 'f_tea',
      },
      {
        id: 'ff_tentry',
        label: '1BHK Living + Dining',
        specPosition: [9.5, 19.6, 17.7],
        specLookAt: [6.8, 22.2, 16.1],
        roomHintId: 'f_tliv',
      },
      {
        id: 'ff_wbal',
        label: 'Recessed West Balcony',
        specPosition: [1.8, 21.5, 17.7],
        specLookAt: [1.2, 14.0, 17.0],
        roomHintId: 'f_wbal',
      },
      {
        id: 'ff_store',
        label: 'Owner Store Room',
        specPosition: [19.4, 19.0, 17.7],
        specLookAt: [22.8, 20.5, 16.2],
        roomHintId: 'f_store',
      },
      {
        id: 'ff_bed',
        label: '1BHK Bedroom (SW)',
        specPosition: [6.0, 29.2, 17.7],
        specLookAt: [5.6, 34.2, 15.5],
        roomHintId: 'f_bed',
      },
      {
        id: 'ff_kit',
        label: '1BHK Kitchen (SE) & OTS',
        specPosition: [17.4, 30.2, 17.7],
        specLookAt: [19.2, 34.5, 15.8],
        roomHintId: 'f_kit',
      },
    ],
  },
  tf: {
    key: 'tf',
    label: 'Terrace Floor (FFL +22′-6″)',
    shortLabel: 'Terrace (+22′-6″)',
    fflFt: GEOMETRY_REV_G.levels_ft.terrace_FFL,
    eyeHeightFt: 5.2,
    waypoints: [
      {
        id: 'tf_exit',
        label: 'Mumty Exit',
        specPosition: [3.6, 16.0, 27.7],
        specLookAt: [14.5, 8.2, 26.2],
        roomHintId: 't_entry',
      },
      {
        id: 'tf_lounge',
        label: 'Open North Terrace',
        specPosition: [13.5, 6.2, 27.7],
        specLookAt: [19.5, 4.8, 25.8],
        roomHintId: 't_open',
      },
      {
        id: 'tf_skylight',
        label: '3′×3′ Skylight Curb',
        specPosition: [11.6, 16.5, 27.7],
        specLookAt: [15.5, 24.5, 25.5],
        roomHintId: 't_open',
      },
      {
        id: 'tf_west',
        label: 'West Terrace Lounge',
        specPosition: [4.5, 21.5, 27.7],
        specLookAt: [5.4, 28.0, 26.4],
        roomHintId: 't_west',
      },
      {
        id: 'tf_studio',
        label: 'South Studio Hall (SW)',
        specPosition: [6.0, 29.2, 27.7],
        specLookAt: [5.6, 34.2, 25.5],
        roomHintId: 't_studio',
      },
      {
        id: 'tf_bar',
        label: 'SE Pergola Bar',
        specPosition: [18.2, 30.2, 27.7],
        specLookAt: [11.5, 17.5, 26.8],
        roomHintId: 't_bar',
      },
    ],
  },
};

export const ZONE_FOCUS_OPTIONS: { id: WalkthroughZoneFocus; label: string }[] = [
  { id: 'all', label: 'All Spaces' },
  { id: 'living_bed', label: 'Living & Beds' },
  { id: 'wet_kitchen', label: 'Kitchen & Baths' },
  { id: 'circ_stair', label: 'Stair, Entry & Balconies' },
  { id: 'north_wing', label: 'North / Guest Wing' },
  { id: 'south_wing', label: 'South / 1BHK Wing' },
];

export function specPositionToThree(p: [number, number, number]): [number, number, number] {
  return [p[0], p[2], p[1]];
}

export function lookYawPitchFromSpec(
  posSpec: [number, number, number],
  targetSpec: [number, number, number],
): { yaw: number; pitch: number } {
  const dx = targetSpec[0] - posSpec[0];
  const dy = targetSpec[1] - posSpec[1];
  const dz = targetSpec[2] - posSpec[2];
  const horiz = Math.max(0.001, Math.hypot(dx, dy));
  const yaw = Math.atan2(-dx, -dy);
  const pitch = Math.atan2(dz, horiz);
  return { yaw, pitch };
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function sampleWalkthroughPose(
  floorKey: FloorKey,
  progress01: number,
): {
  threePos: [number, number, number];
  specX: number;
  specY: number;
  yaw: number;
  pitch: number;
  nearestWaypointIndex: number;
  nearestWaypoint: WalkthroughWaypoint;
} {
  const cfg = WALKTHROUGH_FLOORS[floorKey];
  const wps = cfg.waypoints;
  const clamped = Math.max(0, Math.min(1, progress01));
  const maxSeg = wps.length - 1;
  const scaled = clamped * maxSeg;
  const i0 = Math.min(maxSeg - 1, Math.floor(scaled));
  const i1 = Math.min(maxSeg, i0 + 1);
  const localT = scaled - i0;
  // Smoothstep easing between stations
  const s = localT * localT * (3 - 2 * localT);

  const w0 = wps[i0];
  const w1 = wps[i1];
  const specX = w0.specPosition[0] + (w1.specPosition[0] - w0.specPosition[0]) * s;
  const specY = w0.specPosition[1] + (w1.specPosition[1] - w0.specPosition[1]) * s;
  const specZ = w0.specPosition[2] + (w1.specPosition[2] - w0.specPosition[2]) * s;

  const a0 = lookYawPitchFromSpec(w0.specPosition, w0.specLookAt);
  const a1 = lookYawPitchFromSpec(w1.specPosition, w1.specLookAt);

  const nearestIdx = Math.round(scaled);
  return {
    threePos: [specX, specZ, specY],
    specX,
    specY,
    yaw: lerpAngle(a0.yaw, a1.yaw, s),
    pitch: a0.pitch + (a1.pitch - a0.pitch) * s,
    nearestWaypointIndex: nearestIdx,
    nearestWaypoint: wps[nearestIdx],
  };
}

export function findRoomAtPoint(floorKey: FloorKey, specX: number, specY: number): RoomSpec | null {
  const floor = GEOMETRY_REV_G.floors.find((f) => f.key === floorKey);
  if (!floor) return null;
  for (const room of floor.rooms) {
    if (room.kind === 'residual') continue;
    if (
      specX >= room.x_ft &&
      specX <= room.x_ft + room.w_ft &&
      specY >= room.y_ft &&
      specY <= room.y_ft + room.h_ft
    ) {
      return room;
    }
  }
  return null;
}

export function roomMatchesZoneFocus(room: RoomSpec, focus: WalkthroughZoneFocus): boolean {
  if (focus === 'all') return true;
  if (room.kind === 'residual') return false;
  if (focus === 'living_bed') {
    return room.kind === 'living' || room.kind === 'bed' || room.kind === 'pooja';
  }
  if (focus === 'wet_kitchen') {
    return room.kind === 'wet' || room.kind === 'vent' || room.kind === 'util';
  }
  if (focus === 'circ_stair') {
    const circKinds: RoomKind[] = ['stair', 'circ', 'bal', 'car', 'open', 'store'];
    return circKinds.includes(room.kind);
  }
  if (focus === 'north_wing') {
    return room.y_ft < 15.3;
  }
  if (focus === 'south_wing') {
    return room.y_ft >= 15.3;
  }
  return true;
}
