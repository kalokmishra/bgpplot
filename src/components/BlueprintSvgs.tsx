import React from 'react';
import {
  FLOOR_DOORS_SCHEDULE,
  FLOOR_GATES_SCHEDULE,
  FLOOR_SLIDING_DOORS_SCHEDULE,
  FLOOR_WINDOWS_SCHEDULE,
  FloorSpec,
  GEOMETRY_REV_G,
  ROOM_TINTS,
  RoomSpec,
  STAIR_WELL_FT,
  computeNetClearAreaBreakdown,
  formatFeetInches,
  formatLxB,
} from '../data/geometry_rev_g';
import { SolarState, getCompassDirectionLabel, getFriendlySunHeightLabel } from '../engine/solarSimulation';
import { CarOption } from '../three/furniture';

export function getRoomFill(room: RoomSpec): string {
  if (room.id.includes('kit') || room.id.includes('bar')) return '#FBE4D2';
  return ROOM_TINTS[room.kind] ?? '#FFFFFF';
}

const FLOOR_OPEN_THRESHOLDS_2D: Record<
  'gf' | 'ff' | 'tf',
  { x1: number; y1: number; x2: number; y2: number; fill: string }[]
> = {
  gf: [
    { x1: 0.75, y1: 11.75, x2: STAIR_WELL_FT - 0.75, y2: 11.75, fill: '#E7E2D6' }, // Stair shaft <-> Bottom foyer
    { x1: 0.5, y1: 18.25, x2: 12.1, y2: 18.25, fill: '#FBEFD2' }, // Entry <-> Living
    { x1: 12.2, y1: 18.25, x2: 14.95, y2: 18.25, fill: '#FBEFD2' }, // Mandir <-> Living
    { x1: 15.125, y1: 23.45, x2: 15.125, y2: 26.25, fill: '#FBEFD2' }, // Living <-> Passage
    { x1: 15.8, y1: 26.375, x2: 19.6, y2: 26.375, fill: '#FBE4D2' }, // Passage <-> Kitchen
  ],
  ff: [
    { x1: 0.85, y1: 11.75, x2: STAIR_WELL_FT - 0.85, y2: 11.75, fill: '#E7E2D6' }, // Stair <-> Shared Landing
    { x1: STAIR_WELL_FT + 0.1, y1: 17.25, x2: 18.1, y2: 17.25, fill: '#FBEFD2' }, // 1BHK Foyer <-> Living
    { x1: 18.25, y1: 11.0, x2: 18.25, y2: 14.2, fill: '#DDEFD9' }, // Guest <-> Tea/Wardrobe
    { x1: 18.25, y1: 23.3, x2: 18.25, y2: 26.2, fill: '#FBEFD2' }, // 1BHK Living <-> Throat
    { x1: 15.8, y1: 26.375, x2: 19.6, y2: 26.375, fill: '#FBE4D2' }, // Throat <-> Kitchen
  ],
  tf: [
    { x1: 0.75, y1: 11.75, x2: STAIR_WELL_FT - 0.75, y2: 11.75, fill: '#E7E2D6' }, // Mumty shaft <-> Top landing
    { x1: 0.5, y1: 17.25, x2: STAIR_WELL_FT - 0.15, y2: 17.25, fill: '#FFFFFF' }, // Entry <-> West Terrace
    { x1: STAIR_WELL_FT, y1: 15.25, x2: STAIR_WELL_FT, y2: 26.2, fill: '#FFFFFF' }, // West <-> Open Terrace
    { x1: 15.5, y1: 26.6, x2: 15.5, y2: 37.2, fill: '#FBE4D2' }, // Pergola Bar open W
    { x1: 15.6, y1: 26.375, x2: 22.6, y2: 26.375, fill: '#FBE4D2' }, // Pergola Bar open N
  ],
};

function PottedPlant2D({ cx, cy, r = 6.5 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#15803D" fillOpacity="0.24" stroke="#166534" strokeWidth="0.9" />
      <circle cx={cx - r * 0.35} cy={cy - r * 0.25} r={r * 0.48} fill="#22C55E" fillOpacity="0.7" />
      <circle cx={cx + r * 0.35} cy={cy - r * 0.15} r={r * 0.44} fill="#16A34A" fillOpacity="0.75" />
      <circle cx={cx} cy={cy + r * 0.32} r={r * 0.46} fill="#15803D" fillOpacity="0.78" />
      <circle cx={cx} cy={cy} r={r * 0.26} fill="#9A3412" />
    </g>
  );
}

export interface FloorPlanSvgProps {
  floor: FloorSpec;
  showResidual?: boolean;
  showColumns?: boolean;
  showSectionLines?: boolean;
  carOption?: CarOption;
  svgRef?: React.Ref<SVGSVGElement>;
}

function splitRoomLabelLines(rawName: string, rwPx: number): string[] {
  const clean = rawName.replace(/ \(.*\)/, '').trim();
  const maxChars = rwPx < 60 ? 8 : rwPx < 84 ? 12 : 24;
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  if (words.length === 1) return [clean];
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if ((cur + ' ' + w).length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

/**
 * To-Scale 2D Architectural Floor Plan (1/8" = 1'-0" schematic vector)
 * - Every room, gate, door, and clearance strictly in L × B format
 * - All room/gate/opening dimensions strictly INSIDE the 25'-0" × 40'-0" outer boundary
 */
export function FloorPlanSvg({
  floor,
  showResidual = true,
  showColumns = true,
  showSectionLines = true,
  carOption = 'brezza',
  svgRef,
}: FloorPlanSvgProps) {
  const S = 16; // 1 ft = 16 px (25 ft = 400 px, 40 ft = 640 px)
  const ox = 160;
  const oy = 136;
  const plotW = 25 * S;
  const plotH = 40 * S;
  const areaBreakdown = computeNetClearAreaBreakdown(floor.key, floor.rooms, floor.walls);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 980 876"
      className="w-full max-w-[980px] mx-auto block font-sans"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="hatchWall" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#334155" strokeWidth="1.5" />
        </pattern>
        <pattern id="hatchResidual" width="8" height="8" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#CBD5E1" strokeWidth="1" />
        </pattern>
        <pattern id="tileGrid4x4" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="none" stroke="#94A3B8" strokeWidth="0.4" strokeOpacity="0.24" />
        </pattern>
        <pattern id="terraceTileGrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#F5EFE6" />
          <rect width="24" height="24" fill="none" stroke="#C2B5A3" strokeWidth="0.7" strokeOpacity="0.55" />
        </pattern>
        <pattern id="pergolaHatch" width="10" height="10" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="10" y2="0" stroke="#B45309" strokeWidth="2.2" strokeOpacity="0.35" />
        </pattern>
        <filter id="softFurnShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="1.4" floodColor="#0F172A" floodOpacity="0.12" />
        </filter>
      </defs>

      {/* Header */}
      <text x={32} y={30} fontSize="18" fontWeight="700" fill="#0F172A">
        {floor.label.toUpperCase()} PLAN — {floor.level}
      </text>
      <text x={32} y={49} fontSize="9.6" fill="#475569">
        Plot: 1,000.0 sq ft · Computed (walls+rooms): Net Clear {areaBreakdown.netClearLabelledSqft.toFixed(1)} + Walls {areaBreakdown.wallAreaSqft.toFixed(1)} + Net Res {areaBreakdown.netResidualSqft.toFixed(1)} = {areaBreakdown.exactSumSqft.toFixed(2)} exact (gross boxes: {areaBreakdown.grossLabelledSqft.toFixed(1)})
      </text>

      {/* North Arrow (-Y = UP) */}
      <g transform="translate(885, 56)">
        <circle cx="0" cy="0" r="22" fill="#FFF7ED" stroke="#991B1B" strokeWidth="1.4" />
        <polygon points="0,-16 -6,5 0,1 6,5" fill="#DC2626" />
        <text x="0" y="-27" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991B1B">
          N
        </text>
      </g>

      {/* West Lane & North Road Labels */}
      <rect x={ox - 10 * S} y={oy} width={10 * S} height={plotH} fill="#F1F5F9" stroke="#CBD5E1" strokeDasharray="4 4" />
      <text
        x={ox - 5 * S}
        y={oy + plotH / 2}
        textAnchor="middle"
        fontSize="10.5"
        fill="#64748B"
        transform={`rotate(-90 ${ox - 5 * S} ${oy + plotH / 2})`}
      >
        WEST LANE (10′-0″ WIDE)
      </text>
      <rect x={ox - 10 * S} y={oy - 48} width={plotW + 10 * S + 40} height={48} fill="#E2E8F0" opacity="0.55" />
      <text x={ox + 17.5 * S} y={oy - 26} textAnchor="middle" fontSize="10.2" fontWeight="600" fill="#475569">
        NORTH ROAD (3.7 m claimed — unverified)
      </text>

      <text
        x={ox + plotW + 22}
        y={oy + plotH / 2}
        textAnchor="middle"
        fontSize="10.5"
        fill="#64748B"
        transform={`rotate(90 ${ox + plotW + 22} ${oy + plotH / 2})`}
      >
        BLANK NEIGHBOUR PARTY WALL (EAST)
      </text>
      <text x={ox + plotW / 2} y={oy + plotH + 22} textAnchor="middle" fontSize="10.5" fill="#64748B">
        BLANK NEIGHBOUR PARTY WALL (SOUTH)
      </text>

      {/* Rooms + To-Scale Furniture */}
      {floor.rooms.map((r) => {
        if (r.kind === 'residual' && !showResidual) return null;
        const rx = ox + r.x_ft * S;
        const ry = oy + r.y_ft * S;
        const rw = r.w_ft * S;
        const rh = r.h_ft * S;
        const fill =
          r.kind === 'residual'
            ? 'url(#hatchResidual)'
            : r.kind === 'open'
              ? 'url(#terraceTileGrid)'
              : getRoomFill(r);
        const isSmall = rw < 72 || rh < 44;

        return (
          <g key={r.id}>
            <rect
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              fill={fill}
              stroke="#1E293B"
              strokeWidth={r.kind === 'residual' ? 0.65 : 2.1}
            />
            {r.kind !== 'residual' && r.kind !== 'open' && (
              <rect x={rx} y={ry} width={rw} height={rh} fill="url(#tileGrid4x4)" pointerEvents="none" />
            )}

            {/* Stair treads (2×3'-6" clear flights + 4" center gap + 2×9" walls = 8'-10" well) & OHT circles */}
            {r.kind === 'stair' && (
              <g stroke="#64748B" strokeWidth="0.9">
                {/* 9" West & East masonry stair well side walls */}
                <rect x={rx} y={ry} width={0.75 * S} height={rh} fill="#CBD5E1" fillOpacity="0.55" stroke="#334155" strokeWidth="0.8" />
                <rect x={rx + rw - 0.75 * S} y={ry} width={0.75 * S} height={rh} fill="#CBD5E1" fillOpacity="0.55" stroke="#334155" strokeWidth="0.8" />
                {/* Mid-landing (y = 0.75..4.25, 3'-6" clear) */}
                <rect x={rx + 0.75 * S} y={ry + 0.75 * S} width={rw - 1.5 * S} height={3.5 * S} fill="#F8FAFC" fillOpacity="0.7" stroke="none" />
                {Array.from({ length: 9 }).map((_, idx) => {
                  const ty = ry + 4.25 * S + idx * (0.8333 * S);
                  return (
                    <g key={idx}>
                      <line x1={rx + 0.75 * S} y1={ty} x2={rx + 4.25 * S} y2={ty} />
                      <line x1={rx + 4.5833 * S} y1={ty} x2={rx + 8.0833 * S} y2={ty} />
                    </g>
                  );
                })}
                {/* 4" Central open gap + handrail divider */}
                <rect x={rx + 4.25 * S} y={ry + 4.25 * S} width={0.3333 * S} height={7.5 * S} fill="#E2E8F0" stroke="#334155" strokeWidth="0.9" />
                <line x1={rx + 2.5 * S} y1={ry + 11.1 * S} x2={rx + 2.5 * S} y2={ry + 2.3 * S} stroke="#0369A1" strokeWidth="1.2" />
                <polyline points={`${rx + 2.5 * S - 3},${ry + 2.7 * S} ${rx + 2.5 * S},${ry + 2.1 * S} ${rx + 2.5 * S + 3},${ry + 2.7 * S}`} fill="none" stroke="#0369A1" strokeWidth="1.2" />
                <line x1={rx + 6.333 * S} y1={ry + 2.3 * S} x2={rx + 6.333 * S} y2={ry + 11.1 * S} stroke="#0369A1" strokeWidth="1.2" />
                <polyline points={`${rx + 6.333 * S - 3},${ry + 10.7 * S} ${rx + 6.333 * S},${ry + 11.3 * S} ${rx + 6.333 * S + 3},${ry + 10.7 * S}`} fill="none" stroke="#0369A1" strokeWidth="1.2" />
              </g>
            )}

            {/* Selectable Detailed Top-Down Car Silhouette + Dedicated West Pedestrian Walkway (driven by JSON vehicles) */}
            {r.id === 'g_car' && (() => {
              const carFoot =
                carOption === 'thar'
                  ? GEOMETRY_REV_G.vehicles.alternate_cars.find((c) => c.id === 'thar') ?? GEOMETRY_REV_G.vehicles.parked_car
                  : carOption === 'swift'
                    ? GEOMETRY_REV_G.vehicles.alternate_cars.find((c) => c.id === 'swift') ?? GEOMETRY_REV_G.vehicles.parked_car
                    : GEOMETRY_REV_G.vehicles.parked_car;
              const walk = GEOMETRY_REV_G.vehicles.pedestrian_walkway_ft;
              const carCenterX = ox + carFoot.cx_ft * S;
              const carCenterY = oy + carFoot.cy_ft * S;
              return (
                <g filter="url(#softFurnShadow)">
                  {/* West driver/aisle corridor from G1 Car Gate to Twin-Leaf gf_d_main */}
                  <rect
                    x={ox + walk.x_min * S + 1}
                    y={oy + 1.0 * S}
                    width={(carFoot.x_min - walk.x_min) * S - 2}
                    height={14.0 * S}
                    rx="3"
                    fill="#F8FAFC"
                    fillOpacity="0.65"
                    stroke="#0284C7"
                    strokeWidth="0.9"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={ox + ((walk.x_min + carFoot.x_min) / 2) * S}
                    y={oy + 8.0 * S}
                    textAnchor="middle"
                    fontSize="6.4"
                    fontWeight="700"
                    fill="#0369A1"
                    transform={`rotate(-90 ${ox + ((walk.x_min + carFoot.x_min) / 2) * S} ${oy + 8.0 * S})`}
                  >
                    {formatFeetInches(carFoot.x_min - walk.x_min)} W. AISLE
                  </text>
                  {/* East passenger door clearance strip (18.0" for Brezza) */}
                  <rect
                    x={ox + carFoot.x_max * S + 1}
                    y={oy + 1.5 * S}
                    width={Math.max(6, (18.25 - carFoot.x_max) * S - 2)}
                    height={12.6 * S}
                    rx="3"
                    fill="#ECFDF5"
                    fillOpacity="0.7"
                    stroke="#059669"
                    strokeWidth="0.8"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={ox + ((carFoot.x_max + 18.25) / 2) * S}
                    y={oy + 7.4 * S}
                    textAnchor="middle"
                    fontSize="5.8"
                    fontWeight="700"
                    fill="#047857"
                    transform={`rotate(-90 ${ox + ((carFoot.x_max + 18.25) / 2) * S} ${oy + 7.4 * S})`}
                  >
                    {formatFeetInches(18.25 - carFoot.x_max)} PASS. CLEAR
                  </text>
                  {carOption === 'brezza' && (
                    <g transform={`translate(${carCenterX}, ${carCenterY})`}>
                      {/* Body shell */}
                      <path d="M -44 -82 Q -44 -96 -28 -98 L 28 -98 Q 44 -96 44 -82 L 45 78 Q 44 96 28 97 L -28 97 Q -44 96 -45 78 Z" fill="#E2E8F0" stroke="#334155" strokeWidth="1.3" />
                      {/* Side mirrors */}
                      <rect x="-51" y="-44" width="6" height="11" rx="2" fill="#94A3B8" stroke="#334155" strokeWidth="0.8" />
                      <rect x="45" y="-44" width="6" height="11" rx="2" fill="#94A3B8" stroke="#334155" strokeWidth="0.8" />
                      {/* Hood creases */}
                      <line x1="-22" y1="-88" x2="-26" y2="-45" stroke="#94A3B8" strokeWidth="1" />
                      <line x1="22" y1="-88" x2="26" y2="-45" stroke="#94A3B8" strokeWidth="1" />
                      {/* Front & rear glass */}
                      <path d="M -34 -44 L 34 -44 L 31 -14 L -31 -14 Z" fill="#64748B" />
                      <path d="M -32 52 L 32 52 L 34 78 L -34 78 Z" fill="#64748B" />
                      {/* Cabin roof + rails */}
                      <rect x="-31" y="-14" width="62" height="66" rx="5" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
                      <line x1="-26" y1="-10" x2="-26" y2="56" stroke="#475569" strokeWidth="1.8" />
                      <line x1="26" y1="-10" x2="26" y2="56" stroke="#475569" strokeWidth="1.8" />
                      <text x="0" y="109" textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#1E293B">
                        BREZZA (13′-1″ × 5′-11″)
                      </text>
                    </g>
                  )}
                  {carOption === 'thar' && (
                    <g transform={`translate(${carCenterX}, ${carCenterY})`}>
                      {/* Boxy 4x4 wheel arches & bumpers */}
                      <rect x="-48" y="-75" width="96" height="28" rx="4" fill="#1C1917" fillOpacity="0.85" />
                      <rect x="-48" y="34" width="96" height="30" rx="4" fill="#1C1917" fillOpacity="0.85" />
                      {/* Main boxy body */}
                      <rect x="-44" y="-92" width="88" height="178" rx="8" fill="#57534E" stroke="#1C1917" strokeWidth="1.4" />
                      {/* Side mirrors */}
                      <rect x="-52" y="-38" width="7" height="12" rx="2" fill="#292524" />
                      <rect x="45" y="-38" width="7" height="12" rx="2" fill="#292524" />
                      {/* Upright windshield & hardtop cabin */}
                      <rect x="-36" y="-38" width="72" height="20" rx="2" fill="#475569" />
                      <rect x="-38" y="-16" width="76" height="92" rx="4" fill="#292524" stroke="#1C1917" strokeWidth="1" />
                      {/* Tailgate spare tire */}
                      <rect x="-16" y="86" width="32" height="12" rx="3" fill="#1C1917" stroke="#E7E5E4" strokeWidth="0.7" />
                      <text x="0" y="110" textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#1C1917">
                        THAR (13′-1″ × 6′-0″)
                      </text>
                    </g>
                  )}
                  {carOption === 'swift' && (
                    <g transform={`translate(${carCenterX}, ${carCenterY})`}>
                      <path d="M -42 -78 Q -42 -94 -24 -95 L 24 -95 Q 42 -94 42 -78 L 43 72 Q 42 91 22 92 L -22 92 Q -42 91 -43 72 Z" fill="#FCA5A5" stroke="#991B1B" strokeWidth="1.3" />
                      <rect x="-49" y="-42" width="6" height="10" rx="2" fill="#EF4444" stroke="#991B1B" strokeWidth="0.8" />
                      <rect x="43" y="-42" width="6" height="10" rx="2" fill="#EF4444" stroke="#991B1B" strokeWidth="0.8" />
                      <path d="M -32 -42 L 32 -42 L 29 -12 L -29 -12 Z" fill="#475569" />
                      <path d="M -29 48 L 29 48 L 32 74 L -32 74 Z" fill="#475569" />
                      <rect x="-29" y="-12" width="58" height="60" rx="8" fill="#F87171" stroke="#991B1B" strokeWidth="0.8" />
                      <text x="0" y="106" textAnchor="middle" fontSize="6.8" fontWeight="700" fill="#991B1B">
                        SWIFT (12′-8″ × 5′-8″)
                      </text>
                    </g>
                  )}
                  {carOption === 'none' && (
                    <>
                      <rect
                        x={rx + 12}
                        y={ry + 18}
                        width={rw - 24}
                        height={rh - 28}
                        rx="6"
                        fill="none"
                        stroke="#64748B"
                        strokeWidth="1.2"
                        strokeDasharray="5 4"
                      />
                      <text x={rx + rw / 2} y={ry + 14.0 * S} textAnchor="middle" fontSize="7" fontWeight="600" fill="#475569">
                        OPEN PARKING BAY
                      </text>
                    </>
                  )}
                  <text x={rx + rw / 2} y={ry + 14} textAnchor="middle" fontSize="8" fontWeight="700" fill="#0369A1">
                    CAR GATE 9′-0″
                  </text>
                </g>
              );
            })()}

            {/* Bullet + Activa Top-Down Silhouettes */}
            {r.id === 'g_bike' && (
              <g filter="url(#softFurnShadow)">
                {/* Royal Enfield Bullet */}
                <g transform={`translate(${rx + 26}, ${ry + 4.4 * S})`}>
                  <rect x="-4" y="-40" width="8" height="80" rx="4" fill="#1E293B" />
                  <line x1="-18" y1="-22" x2="18" y2="-22" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
                  <rect x="-8" y="-18" width="16" height="22" rx="6" fill="#0F172A" stroke="#94A3B8" strokeWidth="0.9" />
                  <rect x="-7" y="4" width="14" height="26" rx="5" fill="#57534E" stroke="#334155" strokeWidth="0.8" />
                </g>
                {/* Honda Activa */}
                <g transform={`translate(${rx + rw - 24}, ${ry + 4.5 * S})`}>
                  <rect x="-4" y="-34" width="8" height="68" rx="4" fill="#475569" />
                  <line x1="-15" y1="-20" x2="15" y2="-20" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
                  <rect x="-10" y="-14" width="20" height="44" rx="8" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
                  <rect x="-8" y="-2" width="16" height="28" rx="5" fill="#475569" />
                </g>
                <text x={rx + rw / 2} y={ry + 14} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0369A1">
                  2W GATE 5′-0″
                </text>
              </g>
            )}

            {/* Beds (King / Queen) + Folded Blanket + Pillows + Nightstands + Area Rug + Wardrobes */}
            {(r.id === 'g_master' || r.id === 'f_bed' || r.id === 't_studio') && (
              <g filter="url(#softFurnShadow)">
                {/* Wardrobe along north edge (narrower on t_studio so SD1 sliding door x=5.0..10.6 stays 100% clear) */}
                {(() => {
                  const wardW = r.id === 't_studio' ? 4.0 * S : 6.2 * S;
                  return (
                    <>
                      <rect x={rx + 6} y={ry + 5} width={wardW} height={1.9 * S} rx="2" fill="#D97706" fillOpacity="0.22" stroke="#78350F" strokeWidth="1.2" />
                      <line x1={rx + 6 + wardW / 2} y1={ry + 5} x2={rx + 6 + wardW / 2} y2={ry + 5 + 1.9 * S} stroke="#78350F" strokeWidth="0.9" />
                      <text x={rx + 6 + wardW / 2} y={ry + 5 + 1.15 * S} textAnchor="middle" fontSize="6.2" fontWeight="700" fill="#78350F">
                        {r.id === 't_studio' ? 'WARDROBE' : 'WARDROBE (2′-0″)'}
                      </text>
                    </>
                  );
                })()}
                {/* Woven rug */}
                <rect x={rx + rw / 2 - 4.0 * S} y={ry + rh - 7.3 * S} width={8.0 * S} height={7.0 * S} rx="4" fill="#F8FAFC" fillOpacity="0.6" stroke="#CBD5E1" strokeWidth="0.8" />
                {/* 18" nightstands */}
                <rect x={rx + rw / 2 - 4.4 * S} y={ry + rh - 1.75 * S} width={1.4 * S} height={1.4 * S} rx="2" fill="#B45309" fillOpacity="0.32" stroke="#78350F" strokeWidth="1" />
                <circle cx={rx + rw / 2 - 3.7 * S} cy={ry + rh - 1.05 * S} r={4} fill="#FDE68A" stroke="#92400E" strokeWidth="0.7" />
                <rect x={rx + rw / 2 + 3.0 * S} y={ry + rh - 1.75 * S} width={1.4 * S} height={1.4 * S} rx="2" fill="#B45309" fillOpacity="0.32" stroke="#78350F" strokeWidth="1" />
                <circle cx={rx + rw / 2 + 3.7 * S} cy={ry + rh - 1.05 * S} r={4} fill="#FDE68A" stroke="#92400E" strokeWidth="0.7" />
                {/* Bed frame + mattress + folded duvet + 2 pillows */}
                {(() => {
                  const bw = r.id === 't_studio' ? 5.0 * S : 5.8 * S;
                  const bx = rx + rw / 2 - bw / 2;
                  const by = ry + rh - 6.7 * S;
                  const bh = 6.3 * S;
                  return (
                    <g>
                      <rect x={bx} y={by} width={bw} height={bh} rx="4" fill="#FFFFFF" stroke="#166534" strokeWidth="1.4" />
                      <rect x={bx + 2} y={by + 2} width={bw - 4} height={bh * 0.56} rx="3" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="0.9" />
                      <line x1={bx + 2} y1={by + bh * 0.58} x2={bx + bw - 2} y2={by + bh * 0.58} stroke="#166534" strokeWidth="1.1" />
                      <rect x={bx + 6} y={by + bh - 20} width={bw / 2 - 9} height={14} rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
                      <rect x={bx + bw / 2 + 3} y={by + bh - 20} width={bw / 2 - 9} height={14} rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.9" />
                      <rect x={bx - 1} y={by + bh - 4} width={bw + 2} height={4} rx="1.5" fill="#166534" />
                    </g>
                  );
                })()}
              </g>
            )}

            {r.id === 'f_guest' && (
              <g filter="url(#softFurnShadow)">
                <rect x={rx + 6} y={ry + 2.5 * S} width={6.3 * S} height={5.7 * S} rx="4" fill="#FFFFFF" stroke="#166534" strokeWidth="1.3" />
                <rect x={rx + 6 + 2.4 * S} y={ry + 2.5 * S + 2} width={3.7 * S} height={5.7 * S - 4} rx="3" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="0.8" />
                <rect x={rx + 10} y={ry + 2.8 * S} width={14} height={2.3 * S} rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.8" />
                <rect x={rx + 10} y={ry + 5.5 * S} width={14} height={2.3 * S} rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.8" />
                <rect x={rx + 6} y={ry + 2.5 * S} width={4} height={5.7 * S} rx="1.5" fill="#166534" />
                {/* Guest Almirah along south solid wall (fits inside 9'-5" guest bedroom east of door swing) */}
                <rect x={rx + 3.27 * S} y={ry + rh - 2.0 * S - 4} width={5.9 * S} height={2.0 * S} rx="2" fill="#D97706" fillOpacity="0.24" stroke="#78350F" strokeWidth="1.1" />
                <text x={rx + 6.22 * S} y={ry + rh - 0.85 * S} textAnchor="middle" fontSize="6.2" fontWeight="700" fill="#78350F">
                  GUEST ALMIRAH (5′-11″ × 2′-0″)
                </text>
              </g>
            )}

            {r.id === 'g_bed1' && (
              <g filter="url(#softFurnShadow)">
                {/* Queen bed positioned North-East, clear of both entry door (x=15.5..18.5) & Bath 1 door (x=21..23.5) */}
                <rect x={rx + rw - 6.3 * S - 4} y={ry + 0.65 * S} width={6.3 * S} height={4.9 * S} rx="4" fill="#FFFFFF" stroke="#166534" strokeWidth="1.3" />
                <rect x={rx + rw - 6.3 * S - 2} y={ry + 0.65 * S + 2} width={3.9 * S} height={4.9 * S - 4} rx="3" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="0.8" />
                <rect x={rx + rw - 20} y={ry + 0.95 * S} width={13} height={1.9 * S} rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.8" />
                <rect x={rx + rw - 20} y={ry + 3.3 * S} width={13} height={1.9 * S} rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="0.8" />
                <rect x={rx + rw - 8} y={ry + 0.65 * S} width={4} height={4.9 * S} rx="1.5" fill="#166534" />
                {/* Sliding Wardrobe strictly East of Bed 1 Entry Door */}
                <rect x={rx + 3.85 * S} y={ry + rh - 1.9 * S - 3} width={5.5 * S} height={1.8 * S} rx="2" fill="#D97706" fillOpacity="0.24" stroke="#78350F" strokeWidth="1.1" />
                <text x={rx + 6.6 * S} y={ry + rh - 0.85 * S} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#78350F">
                  WARDROBE
                </text>
              </g>
            )}

            {/* Living / Dining Rounded Sofa, Cushions, Coffee Table, TV & Dining Chairs */}
            {(r.id === 'g_liv' || r.id === 'f_tliv') && (
              <g filter="url(#softFurnShadow)">
                {/* Area rug */}
                <rect x={rx + 12} y={ry + rh - 5.2 * S} width={6.8 * S} height={4.6 * S} rx="4" fill="#FFFBEB" stroke="#D6D3D1" strokeWidth="0.8" />
                {/* L-Sofa frame & cushions */}
                <rect x={rx + 14} y={ry + rh - 2.4 * S} width={5.8 * S} height={2.1 * S} rx="5" fill="#E7E5E4" stroke="#57534E" strokeWidth="1.2" />
                <rect x={rx + 14} y={ry + rh - 4.8 * S} width={2.1 * S} height={4.4 * S} rx="5" fill="#E7E5E4" stroke="#57534E" strokeWidth="1.2" />
                <line x1={rx + 14 + 2.1 * S} y1={ry + rh - 2.4 * S} x2={rx + 14 + 2.1 * S} y2={ry + rh - 0.3 * S} stroke="#78716C" strokeWidth="0.8" />
                <line x1={rx + 14 + 4.0 * S} y1={ry + rh - 2.4 * S} x2={rx + 14 + 4.0 * S} y2={ry + rh - 0.3 * S} stroke="#78716C" strokeWidth="0.8" />
                {/* Coffee table */}
                <rect x={rx + 3.6 * S} y={ry + rh - 4.4 * S} width={2.4 * S} height={1.4 * S} rx="3" fill="#D97706" fillOpacity="0.35" stroke="#78350F" strokeWidth="1" />
                {/* Dining table + 4 chairs */}
                <g transform={`translate(${rx + rw - 2.6 * S}, ${ry + rh * 0.48})`}>
                  <rect x="-24" y="-22" width="16" height="10" rx="3" fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
                  <rect x="8" y="-22" width="16" height="10" rx="3" fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
                  <rect x="-24" y="12" width="16" height="10" rx="3" fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
                  <rect x="8" y="12" width="16" height="10" rx="3" fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
                  <rect x="-28" y="-14" width="56" height="28" rx="4" fill="#B45309" fillOpacity="0.32" stroke="#78350F" strokeWidth="1.2" />
                </g>
              </g>
            )}

            {/* Mandir unit icon — East-backed cabinet facing WEST per Vastu (prayer faces East) */}
            {r.id === 'g_mandir' && (
              <g>
                <rect x={rx + rw - 1.45 * S - 2} y={ry + 3} width={1.45 * S} height={rh - 6} rx="2" fill="#D97706" fillOpacity="0.34" stroke="#92400E" strokeWidth="1.2" />
                <rect x={rx + rw - 6} y={ry + 4} width={4} height={rh - 8} fill="#78350F" />
                <circle cx={rx + rw - 0.9 * S - 2} cy={ry + rh / 2} r={3.5} fill="#F59E0B" stroke="#78350F" strokeWidth="0.8" />
                <path
                  d={`M ${rx + rw - 1.6 * S} ${ry + rh / 2} L ${rx + 4} ${ry + rh / 2} M ${rx + 8} ${ry + rh / 2 - 3} L ${rx + 4} ${ry + rh / 2} L ${rx + 8} ${ry + rh / 2 + 3}`}
                  fill="none"
                  stroke="#9A3412"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Tea corner & Store shelves */}
            {r.id === 'f_tea' && (
              <rect x={rx + rw - 1.8 * S - 3} y={ry + 4} width={1.8 * S} height={rh - 8} rx="2" fill="#D97706" fillOpacity="0.25" stroke="#78350F" strokeWidth="1" />
            )}
            {r.id === 'f_store' && (
              <g>
                <rect x={rx + rw - 1.6 * S - 3} y={ry + 6} width={1.6 * S} height={rh - 12} rx="2" fill="#D97706" fillOpacity="0.22" stroke="#78350F" strokeWidth="1" />
                <rect x={rx + 6} y={ry + rh - 1.5 * S - 3} width={rw - 2.2 * S} height={1.5 * S} rx="2" fill="#D97706" fillOpacity="0.22" stroke="#78350F" strokeWidth="1" />
              </g>
            )}

            {/* Kitchens & Pergola Bar with Hob Burners, Sink & Refrigerator */}
            {(r.id === 'g_kit' || r.id === 'f_kit' || r.id === 't_bar') && (
              <g filter="url(#softFurnShadow)">
                {r.id === 't_bar' && (
                  <rect x={rx} y={ry} width={rw} height={rh} fill="url(#pergolaHatch)" />
                )}
                {/* L-Shape Granite Counter (South counter stops clear of 2'-6" OTS Wash door on West wall) */}
                <path
                  d={`M ${rx + rw - 2 * S} ${ry + 4} L ${rx + rw - 3} ${ry + 4} L ${rx + rw - 3} ${ry + rh - 3} L ${rx + 2.85 * S} ${ry + rh - 3} L ${rx + 2.85 * S} ${ry + rh - 2 * S} L ${rx + rw - 2 * S} ${ry + rh - 2 * S} Z`}
                  fill="#E2E8F0"
                  stroke="#334155"
                  strokeWidth="1.1"
                />
                {/* 4-Burner Cooktop on East counter */}
                <rect x={rx + rw - 1.75 * S} y={ry + rh * 0.34} width={1.45 * S} height={2.1 * S} rx="2" fill="#1E293B" />
                {[0.45, 1.0].map((bxOff) =>
                  [0.55, 1.45].map((byOff) => (
                    <circle
                      key={`${bxOff}_${byOff}`}
                      cx={rx + rw - 1.75 * S + bxOff * S}
                      cy={ry + rh * 0.34 + byOff * S}
                      r={3.2}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                  )),
                )}
                {/* Stainless Sink on shortened South counter */}
                <rect x={rx + 3.1 * S} y={ry + rh - 1.65 * S} width={1.9 * S} height={1.25 * S} rx="2" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
                <circle cx={rx + 4.05 * S} cy={ry + rh - 1.05 * S} r={2.2} fill="#334155" />
                {/* Fridge placed along West wall clear of both North throat & South-West OTS door */}
                {r.id !== 't_bar' && (
                  <g>
                    <rect x={rx + 4} y={ry + 3.9 * S} width={1.95 * S} height={2.1 * S} rx="2" fill="#CBD5E1" stroke="#334155" strokeWidth="1.1" />
                    <text x={rx + 4 + 0.975 * S} y={ry + 3 + 4.95 * S} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#1E293B">
                      FRIDGE
                    </text>
                  </g>
                )}
              </g>
            )}

            {/* Bathrooms: Orientation-aware Shower zone + WC + Vanity Basin strictly clear of door swing */}
            {r.kind === 'wet' && !r.id.includes('kit') && !r.id.includes('bar') && (
              <g filter="url(#softFurnShadow)">
                {r.id === 'g_bath1' || r.id === 'f_gbath' ? (
                  /* South-entry Baths (door at bottom West x=21..23.5 swings UP into bottom 2.5 ft): place fixtures in North/East zones */
                  <>
                    <rect x={rx + rw * 0.42} y={ry + 4} width={rw * 0.58 - 4} height={2.4 * S} fill="#BAE6FD" fillOpacity="0.38" stroke="#0284C7" strokeWidth="0.7" strokeDasharray="3 2" />
                    {/* WC at NW corner facing South */}
                    <rect x={rx + 5} y={ry + 4} width={1.3 * S} height={0.5 * S} rx="1" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
                    <ellipse cx={rx + 5 + 0.65 * S} cy={ry + 4 + 1.25 * S} rx={0.55 * S} ry={0.75 * S} fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
                    {/* Vanity along East wall below shower, completely East of door swing */}
                    <rect x={rx + rw - 1.3 * S - 3} y={ry + 2.8 * S} width={1.25 * S} height={1.65 * S} rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
                    <ellipse cx={rx + rw - 0.67 * S - 3} cy={ry + 3.62 * S} rx={0.42 * S} ry={0.55 * S} fill="#E0F2FE" stroke="#475569" strokeWidth="0.8" />
                  </>
                ) : (
                  /* North-entry Baths (door at top swings DOWN 2.5 ft): keep top 2.7 ft clear, WC West & Vanity East below arc, Shower South */
                  <>
                    <rect x={rx + 4} y={ry + rh - 2.35 * S} width={rw - 8} height={2.15 * S} fill="#BAE6FD" fillOpacity="0.38" stroke="#0284C7" strokeWidth="0.7" strokeDasharray="3 2" />
                    {/* WC mounted on West wall facing East, below door arc */}
                    <rect x={rx + 4} y={ry + 2.95 * S} width={0.52 * S} height={1.35 * S} rx="1" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
                    <ellipse cx={rx + 4 + 1.25 * S} cy={ry + 2.95 * S + 0.675 * S} rx={0.75 * S} ry={0.55 * S} fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
                    {/* Vanity mounted on East wall facing West, below door arc */}
                    <rect x={rx + rw - 1.3 * S - 3} y={ry + 2.9 * S} width={1.25 * S} height={1.65 * S} rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
                    <ellipse cx={rx + rw - 0.67 * S - 3} cy={ry + 3.72 * S} rx={0.42 * S} ry={0.55 * S} fill="#E0F2FE" stroke="#475569" strokeWidth="0.8" />
                  </>
                )}
              </g>
            )}

            {/* Balconies & Open Terrace Seating + Potted Greenery */}
            {r.id === 'f_nbal' && (
              <g>
                <PottedPlant2D cx={rx + 14} cy={ry + rh / 2} r={7} />
                <PottedPlant2D cx={rx + rw - 14} cy={ry + rh / 2} r={7} />
                <circle cx={rx + rw * 0.42} cy={ry + rh / 2} r={10} fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
                <circle cx={rx + rw * 0.58} cy={ry + rh / 2} r={10} fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
              </g>
            )}
            {r.id === 'f_wbal' && (
              <g>
                <PottedPlant2D cx={rx + rw / 2} cy={ry + 14} r={7} />
                <PottedPlant2D cx={rx + rw / 2} cy={ry + rh - 14} r={7} />
                <rect x={rx + 8} y={ry + rh * 0.35} width={1.7 * S} height={1.6 * S} rx="4" fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
              </g>
            )}
            {r.id === 't_open' && (
              <g>
                {/* Outdoor terrace planters along North & West edges */}
                <PottedPlant2D cx={rx + 18} cy={ry + 16} r={8} />
                <PottedPlant2D cx={rx + 46} cy={ry + 16} r={8} />
                <PottedPlant2D cx={rx + 74} cy={ry + 16} r={8} />
                {/* NE Corner Outdoor L-Sofa */}
                <g filter="url(#softFurnShadow)">
                  <rect x={rx + rw - 6.6 * S} y={ry + 10} width={6.0 * S} height={2.2 * S} rx="4" fill="#E7E5E4" stroke="#57534E" strokeWidth="1" />
                  <rect x={rx + rw - 2.6 * S} y={ry + 10} width={2.0 * S} height={5.2 * S} rx="4" fill="#E7E5E4" stroke="#57534E" strokeWidth="1" />
                  <rect x={rx + rw - 5.2 * S} y={ry + 3.6 * S} width={2.0 * S} height={1.3 * S} rx="2" fill="#B45309" fillOpacity="0.3" stroke="#78350F" strokeWidth="0.9" />
                </g>
              </g>
            )}
            {r.id === 't_west' && (
              <g>
                <PottedPlant2D cx={rx + 14} cy={ry + 18} r={7.5} />
                <PottedPlant2D cx={rx + 14} cy={ry + rh / 2} r={7.5} />
                <PottedPlant2D cx={rx + 14} cy={ry + rh - 18} r={7.5} />
                <circle cx={rx + rw * 0.62} cy={ry + rh * 0.35} r={11} fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
                <circle cx={rx + rw * 0.62} cy={ry + rh * 0.65} r={11} fill="#E7E5E4" stroke="#57534E" strokeWidth="0.9" />
              </g>
            )}

            {/* OTS Shaft Cross */}
            {r.kind === 'vent' && (
              <g stroke="#0369A1" strokeWidth="1" strokeDasharray="3 3">
                <line x1={rx} y1={ry} x2={rx + rw} y2={ry + rh} />
                <line x1={rx + rw} y1={ry} x2={rx} y2={ry + rh} />
              </g>
            )}

            {/* Room Labels strictly in L × B format inside the room, positioned clear of doors & fixtures */}
            {r.kind !== 'residual' ? (() => {
              if (r.id === 'g_mandir') {
                return (
                  <g textAnchor="middle">
                    <rect x={rx + 2} y={ry + 3} width={22} height={11} rx="2" fill="#FFFFFF" fillOpacity="0.86" />
                    <text x={rx + 13} y={ry + 11} fontSize="6.2" fontWeight="700" fill="#0F172A">
                      Mandir
                    </text>
                    <rect x={rx + 2} y={ry + rh - 13} width={22} height={10} rx="2" fill="#FFFFFF" fillOpacity="0.86" />
                    <text x={rx + 13} y={ry + rh - 5.5} fontSize="5.8" fill="#1E293B" fontFamily="IBM Plex Mono, monospace">
                      3′×3′
                    </text>
                  </g>
                );
              }
              if (r.id === 't_entry') {
                return (
                  <g textAnchor="middle">
                    <rect x={rx + 3} y={ry + 2} width={40} height={rh - 4} rx="3" fill="#FFFFFF" fillOpacity="0.84" />
                    <text x={rx + 23} y={ry + rh / 2 - 4} fontSize="6.2" fontWeight="700" fill="#0F172A">
                      Terrace entry
                    </text>
                    <text x={rx + 23} y={ry + rh / 2 + 6} fontSize="5.8" fill="#1E293B" fontFamily="IBM Plex Mono, monospace">
                      {formatLxB(r.w_ft, r.h_ft)}
                    </text>
                  </g>
                );
              }

              let labelCx = rx + rw / 2;
              let labelCy = ry + rh / 2;
              let overrideW: number | null = null;
              if (r.id === 'g_sland') {
                labelCx = rx + rw * 0.58;
                overrideW = 92;
              } else if (r.id === 'g_entry') {
                labelCx = rx + 6.0 * S;
                overrideW = 86;
              } else if (r.id === 'f_store') {
                labelCx = rx + rw * 0.48;
                labelCy = ry + 1.45 * S;
                overrideW = 86;
              } else if (r.id === 'g_kit' || r.id === 'f_kit' || r.id === 't_bar') {
                labelCx = rx + 2.75 * S;
                labelCy = ry + 2.0 * S;
                overrideW = 76;
              }

              const nameLines = splitRoomLabelLines(r.name, overrideW ?? rw);
              const boxW = overrideW ?? Math.min(rw - 6, isSmall ? Math.max(44, rw - 6) : 116);
              const isCompact = isSmall || (overrideW !== null && overrideW <= 86);
              const lineStep = isCompact ? 10 : 12;
              const boxH = (nameLines.length > 1 ? lineStep : 0) + (isCompact ? 28 : 42);
              const nameSize = isCompact ? '6.8' : '9.2';
              const dimSize = isCompact ? '6.4' : '8.3';
              const topNameY = labelCy - (nameLines.length > 1 ? (isCompact ? 7 : 12) : isCompact ? 3 : 8);

              return (
                <g textAnchor="middle">
                  <rect
                    x={labelCx - boxW / 2}
                    y={labelCy - boxH / 2}
                    width={boxW}
                    height={boxH}
                    rx="4"
                    fill="#FFFFFF"
                    fillOpacity="0.82"
                  />
                  {nameLines.map((ln, li) => (
                    <text
                      key={li}
                      x={labelCx}
                      y={topNameY + li * lineStep}
                      fontSize={nameSize}
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      {ln}
                    </text>
                  ))}
                  <text
                    x={labelCx}
                    y={topNameY + nameLines.length * lineStep + (isCompact ? 1.5 : 2)}
                    fontSize={dimSize}
                    fill="#1E293B"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {formatLxB(r.w_ft, r.h_ft)}
                  </text>
                  {!isCompact && (
                    <text
                      x={labelCx}
                      y={topNameY + nameLines.length * lineStep + 14}
                      fontSize="7.4"
                      fill="#475569"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {(areaBreakdown.roomNetById[r.id] ?? r.net_clear_sqft ?? 0).toFixed(1)} sf net
                    </text>
                  )}
                </g>
              );
            })() : null}
          </g>
        );
      })}

      {/* Open Interior Threshold Breaks (erase heavy wall lines between continuous open areas while keeping faint dashed zone line) */}
      {(FLOOR_OPEN_THRESHOLDS_2D[floor.key] ?? []).map((seg, i) => (
        <g key={`open_${i}`}>
          <line
            x1={ox + seg.x1 * S}
            y1={oy + seg.y1 * S}
            x2={ox + seg.x2 * S}
            y2={oy + seg.y2 * S}
            stroke={seg.fill}
            strokeWidth="4.5"
          />
          <line
            x1={ox + seg.x1 * S}
            y1={oy + seg.y1 * S}
            x2={ox + seg.x2 * S}
            y2={oy + seg.y2 * S}
            stroke="#94A3B8"
            strokeWidth="0.9"
            strokeDasharray="4 4"
          />
        </g>
      ))}

      {/* Terrace Mumty Roof OHT Projection (driven directly by GEOMETRY_REV_G.oht JSON truth) */}
      {floor.key === 'tf' && (
        <g fill="#E0F2FE" fillOpacity="0.45" stroke="#0369A1" strokeWidth="1.2" strokeDasharray="3 2" pointerEvents="none">
          {GEOMETRY_REV_G.oht.tanks.map((tank) => (
            <g key={tank.id}>
              <circle
                cx={ox + tank.cx_ft * S}
                cy={oy + tank.cy_ft * S}
                r={(tank.diameter_ft / 2) * S}
              />
              <text
                x={ox + tank.cx_ft * S}
                y={oy + tank.cy_ft * S + 2.5}
                textAnchor="middle"
                fontSize="7"
                fill="#0369A1"
                fontWeight="700"
                stroke="none"
              >
                {tank.id} (1,000 L)
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Outer 9" Boundary Wall */}
      <rect x={ox} y={oy} width={plotW} height={plotH} fill="none" stroke="#0F172A" strokeWidth="5" />

      {/* Exterior Windows (Crisp Dual-Line Architectural Glazing Symbols + Exterior Tags) */}
      {(FLOOR_WINDOWS_SCHEDULE[floor.key] ?? []).map((w, i) =>
        w.orientation === 'h' ? (
          <g key={`win_${i}`}>
            <rect x={ox + w.x * S} y={oy + w.y * S - 3} width={w.lenFt * S} height={6} fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.8" />
            <rect x={ox + w.x * S} y={oy + w.y * S - 1.5} width={w.lenFt * S} height={3} fill="#BAE6FD" stroke="#0284C7" strokeWidth="1" />
            <text x={ox + (w.x + w.lenFt / 2) * S} y={oy + w.y * S - 6} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#0369A1">
              {w.tag}
            </text>
          </g>
        ) : (
          <g key={`win_${i}`}>
            <rect x={ox + w.x * S - 3} y={oy + w.y * S} width={6} height={w.lenFt * S} fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.8" />
            <rect x={ox + w.x * S - 1.5} y={oy + w.y * S} width={3} height={w.lenFt * S} fill="#BAE6FD" stroke="#0284C7" strokeWidth="1" />
            <text x={ox + w.x * S - 9} y={oy + (w.y + w.lenFt / 2) * S + 2} textAnchor="end" fontSize="6.5" fontWeight="700" fill="#0369A1">
              {w.tag}
            </text>
          </g>
        ),
      )}

      {/* Ground Floor Gate Indicators & Exterior West Entry Callouts (clear of rooms/swings) */}
      {floor.key === 'gf' && (
        <g>
          <line x1={ox + 9.0 * S} y1={oy + 2} x2={ox + 18.0 * S} y2={oy + 2} stroke="#0284C7" strokeWidth="5" />
          <line x1={ox + 19.0 * S} y1={oy + 2} x2={ox + 24.5 * S} y2={oy + 2} stroke="#0284C7" strokeWidth="5" />
          <line x1={ox - 7} y1={oy + 13.25 * S} x2={ox} y2={oy + 13.25 * S} stroke="#0369A1" strokeWidth="1.1" />
          <text x={ox - 10} y={oy + 13.0 * S} textAnchor="end" fontSize="6.6" fontWeight="700" fill="#0369A1">
            STAIR GATE
          </text>
          <text x={ox - 10} y={oy + 13.65 * S} textAnchor="end" fontSize="6.3" fontWeight="700" fill="#0369A1">
            3′-0″
          </text>
          <line x1={ox - 7} y1={oy + 18.0 * S} x2={ox} y2={oy + 18.0 * S} stroke="#0369A1" strokeWidth="1.1" />
          <text x={ox - 10} y={oy + 17.75 * S} textAnchor="end" fontSize="6.6" fontWeight="700" fill="#0369A1">
            OWNER ENTRY
          </text>
          <text x={ox - 10} y={oy + 18.4 * S} textAnchor="end" fontSize="6.3" fontWeight="700" fill="#0369A1">
            3′-0″
          </text>
        </g>
      )}

      {/* First Floor Solid Separation Wall (starts east of 8'-10" stair well) */}
      {floor.key === 'ff' && (
        <g>
          <rect
            x={ox + STAIR_WELL_FT * S}
            y={oy + 15.25 * S - 6}
            width={(25 - STAIR_WELL_FT) * S}
            height={12}
            fill="url(#hatchWall)"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <rect x={ox + 11.4 * S} y={oy + 15.25 * S - 8} width={160} height={16} fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.8" />
          <text x={ox + 16.4 * S} y={oy + 15.25 * S + 3.5} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#991B1B">
            9″ SOLID WALL — NO DOOR
          </text>
        </g>
      )}

      {/* Sliding Glass Balcony / Studio Doors + Tags */}
      {(FLOOR_SLIDING_DOORS_SCHEDULE[floor.key] ?? []).map((sd, i) =>
        sd.orientation === 'h' ? (
          <g key={`sd_${i}`}>
            <rect x={ox + sd.x * S} y={oy + sd.y * S - 3.5} width={sd.lenFt * S} height={7} fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.8" />
            <line x1={ox + sd.x * S + 2} y1={oy + sd.y * S - 1.2} x2={ox + (sd.x + sd.lenFt * 0.55) * S} y2={oy + sd.y * S - 1.2} stroke="#0284C7" strokeWidth="2.2" />
            <line x1={ox + (sd.x + sd.lenFt * 0.45) * S} y1={oy + sd.y * S + 1.2} x2={ox + (sd.x + sd.lenFt) * S - 2} y2={oy + sd.y * S + 1.2} stroke="#0284C7" strokeWidth="2.2" />
            <text
              x={ox + (sd.x + sd.lenFt / 2) * S}
              y={sd.id === 'ff_sd_north' ? oy + sd.y * S + 11 : oy + sd.y * S - 6}
              textAnchor="middle"
              fontSize="6.5"
              fontWeight="700"
              fill="#0369A1"
            >
              {sd.tag}
            </text>
          </g>
        ) : (
          <g key={`sd_${i}`}>
            <rect x={ox + sd.x * S - 3.5} y={oy + sd.y * S} width={7} height={sd.lenFt * S} fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.8" />
            <line x1={ox + sd.x * S - 1.2} y1={oy + sd.y * S + 2} x2={ox + sd.x * S - 1.2} y2={oy + (sd.y + sd.lenFt * 0.55) * S} stroke="#0284C7" strokeWidth="2.2" />
            <line x1={ox + sd.x * S + 1.2} y1={oy + (sd.y + sd.lenFt * 0.45) * S} x2={ox + sd.x * S + 1.2} y2={oy + (sd.y + sd.lenFt) * S - 2} stroke="#0284C7" strokeWidth="2.2" />
            <text x={ox + sd.x * S + 9} y={oy + (sd.y + sd.lenFt / 2) * S + 2} fontSize="6.5" fontWeight="700" fill="#0369A1">
              {sd.tag}
            </text>
          </g>
        ),
      )}

      {/* Hinged Doors with Single or Twin-Leaf Architectural Leaves, 90° Swing Arc & Tags */}
      {(FLOOR_DOORS_SCHEDULE[floor.key] ?? []).map((d, i) => {
        const hx = ox + d.hingeX * S;
        const hy = oy + d.hingeY * S;
        const cx = ox + d.closedX * S;
        const cy = oy + d.closedY * S;
        const tx = ox + d.openX * S;
        const ty = oy + d.openY * S;
        const r = Math.hypot(cx - hx, cy - hy);

        if (d.doubleLeaf) {
          const hx2 = ox + (d.x1 + d.x2 - d.hingeX) * S;
          const hy2 = oy + (d.y1 + d.y2 - d.hingeY) * S;
          const tx2 = ox + (d.x1 + d.x2 - d.openX) * S;
          const ty2 = oy + (d.y1 + d.y2 - d.hingeY + (d.openY - d.hingeY)) * S;
          return (
            <g key={`door_${i}`}>
              <line
                x1={ox + d.x1 * S}
                y1={oy + d.y1 * S}
                x2={ox + d.x2 * S}
                y2={oy + d.y2 * S}
                stroke={d.fillUnder ?? '#FFFFFF'}
                strokeWidth="6.5"
              />
              <circle cx={hx} cy={hy} r="2" fill="#78350F" />
              <circle cx={hx2} cy={hy2} r="2" fill="#78350F" />
              <circle cx={cx} cy={cy} r="1.4" fill="#334155" />
              {/* Left leaf arc & panel */}
              <path
                d={`M ${cx} ${cy} A ${r} ${r} 0 0 ${d.sweepFlag} ${tx} ${ty}`}
                fill="#FFFFFF"
                fillOpacity="0.22"
                stroke="#475569"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <line x1={hx} y1={hy} x2={tx} y2={ty} stroke="#92400E" strokeWidth="2.6" strokeLinecap="round" />
              {/* Right leaf arc & panel */}
              <path
                d={`M ${cx} ${cy} A ${r} ${r} 0 0 ${1 - d.sweepFlag} ${tx2} ${ty2}`}
                fill="#FFFFFF"
                fillOpacity="0.22"
                stroke="#475569"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <line x1={hx2} y1={hy2} x2={tx2} y2={ty2} stroke="#92400E" strokeWidth="2.6" strokeLinecap="round" />
              <text x={cx} y={ty - 4} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#78350F">
                {d.tag}
              </text>
            </g>
          );
        }

        const midX = d.id === 'gf_d_wtenant' ? ox + 1.55 * S : (hx + cx + tx) / 3;
        const midY = d.id === 'gf_d_wtenant' ? oy + 13.25 * S : (hy + cy + ty) / 3;
        return (
          <g key={`door_${i}`}>
            {/* Break wall cleanly */}
            <line
              x1={ox + d.x1 * S}
              y1={oy + d.y1 * S}
              x2={ox + d.x2 * S}
              y2={oy + d.y2 * S}
              stroke={d.fillUnder ?? '#FFFFFF'}
              strokeWidth="6.5"
            />
            {/* Jamb ticks */}
            <circle cx={hx} cy={hy} r="2" fill="#78350F" />
            <circle cx={cx} cy={cy} r="1.6" fill="#334155" />
            {/* 90° dashed architectural swing arc */}
            <path
              d={`M ${cx} ${cy} A ${r} ${r} 0 0 ${d.sweepFlag} ${tx} ${ty}`}
              fill="#FFFFFF"
              fillOpacity="0.22"
              stroke="#475569"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
            {/* Wood door leaf */}
            <line
              x1={hx}
              y1={hy}
              x2={tx}
              y2={ty}
              stroke="#92400E"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <text x={midX} y={midY + 2} textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#78350F">
              {d.tag}
            </text>
          </g>
        );
      })}

      {/* Terrace Skylight Curb */}
      {floor.key === 'tf' && (
        <g>
          <rect
            x={ox + GEOMETRY_REV_G.skylight_tf.x * S}
            y={oy + GEOMETRY_REV_G.skylight_tf.y * S}
            width={GEOMETRY_REV_G.skylight_tf.w * S}
            height={GEOMETRY_REV_G.skylight_tf.h * S}
            fill="#BAE6FD"
            fillOpacity="0.65"
            stroke="#0284C7"
            strokeWidth="2.2"
          />
          <rect
            x={ox + GEOMETRY_REV_G.skylight_tf.x * S + 5}
            y={oy + GEOMETRY_REV_G.skylight_tf.y * S + 5}
            width={GEOMETRY_REV_G.skylight_tf.w * S - 10}
            height={GEOMETRY_REV_G.skylight_tf.h * S - 10}
            fill="#E0F2FE"
            fillOpacity="0.7"
            stroke="#0369A1"
            strokeWidth="0.9"
          />
          <text
            x={ox + (GEOMETRY_REV_G.skylight_tf.x + 1.5) * S}
            y={oy + (GEOMETRY_REV_G.skylight_tf.y + 1.5) * S + 3}
            textAnchor="middle"
            fontSize="8"
            fontWeight="700"
            fill="#0369A1"
          >
            3′-0″ × 3′-0″
          </text>
        </g>
      )}

      {/* TODO_STRUCTURE Marker (0 invented structural pillars — F2 / Batch A) */}
      {showColumns && (
        <g pointerEvents="none">
          <rect
            x={ox + 4}
            y={oy + 4}
            width={plotW - 8}
            height={plotH - 8}
            fill="none"
            stroke="#D97706"
            strokeWidth="1.2"
            strokeDasharray="6 6"
            opacity="0.55"
          />
          <rect x={ox + plotW / 2 - 140} y={oy + plotH - 22} width={280} height={16} rx="3" fill="#FFFBEB" stroke="#D97706" strokeWidth="0.9" />
          <text x={ox + plotW / 2} y={oy + plotH - 11} textAnchor="middle" fontSize="8" fontWeight="700" fill="#B45309">
            TODO_STRUCTURE — Column layout pending structural engineer
          </text>
        </g>
      )}

      {/* Section Cut Lines */}
      {showSectionLines && (
        <g>
          <line x1={ox + 6.33 * S} y1={oy - 14} x2={ox + 6.33 * S} y2={oy + plotH + 34} stroke="#DC2626" strokeWidth="1.4" strokeDasharray="10 4 2 4" />
          <circle cx={ox + 6.33 * S} cy={oy - 14} r="9" fill="#DC2626" />
          <text x={ox + 6.33 * S} y={oy - 10.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">A</text>
          <circle cx={ox + 6.33 * S} cy={oy + plotH + 34} r="9" fill="#DC2626" />
          <text x={ox + 6.33 * S} y={oy + plotH + 37.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">A</text>

          <line x1={ox - 34} y1={oy + 7.375 * S} x2={ox + plotW + 34} y2={oy + 7.375 * S} stroke="#2563EB" strokeWidth="1.4" strokeDasharray="10 4 2 4" />
          <circle cx={ox - 34} cy={oy + 7.375 * S} r="9" fill="#2563EB" />
          <text x={ox - 34} y={oy + 7.375 * S + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">B</text>
          <circle cx={ox + plotW + 34} cy={oy + 7.375 * S} r="9" fill="#2563EB" />
          <text x={ox + plotW + 34} y={oy + 7.375 * S + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">B</text>
        </g>
      )}

      {/* Overall Outer Plot Dimension Lines (25'-0" & 40'-0") */}
      <line x1={ox} y1={oy - 64} x2={ox + plotW} y2={oy - 64} stroke="#0F172A" strokeWidth="1" />
      <line x1={ox} y1={oy - 70} x2={ox} y2={oy - 58} stroke="#0F172A" strokeWidth="1" />
      <line x1={ox + plotW} y1={oy - 70} x2={ox + plotW} y2={oy - 58} stroke="#0F172A" strokeWidth="1" />
      <rect x={ox + plotW / 2 - 58} y={oy - 73} width={116} height={18} fill="#FFFFFF" />
      <text x={ox + plotW / 2} y={oy - 60} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
        25′-0″ (7.62 m)
      </text>

      <line x1={ox + plotW + 56} y1={oy} x2={ox + plotW + 56} y2={oy + plotH} stroke="#0F172A" strokeWidth="1" />
      <line x1={ox + plotW + 50} y1={oy} x2={ox + plotW + 62} y2={oy} stroke="#0F172A" strokeWidth="1" />
      <line x1={ox + plotW + 50} y1={oy + plotH} x2={ox + plotW + 62} y2={oy + plotH} stroke="#0F172A" strokeWidth="1" />
      <text
        x={ox + plotW + 72}
        y={oy + plotH / 2}
        textAnchor="middle"
        fontSize="11.5"
        fontWeight="700"
        fill="#0F172A"
        fontFamily="IBM Plex Mono, monospace"
        transform={`rotate(90 ${ox + plotW + 72} ${oy + plotH / 2})`}
      >
        40′-0″ (12.19 m)
      </text>

      {/* Architectural Key + Window & Door Schedule */}
      <g transform="translate(648, 136)">
        <rect x="0" y="0" width="296" height="366" fill="#F8FAFC" stroke="#E2E8F0" rx="8" />
        <text x="16" y="24" fontSize="11.5" fontWeight="700" fill="#0F172A">
          Architectural Symbol &amp; Color Key
        </text>
        {(
          [
            ['#FBEFD2', 'Living / Dining'],
            ['#DDEFD9', 'Bedrooms / Studio'],
            ['#CFE6F0', 'Bathrooms'],
            ['#FBE4D2', 'Kitchen / Roof Bar'],
            ['#E9E3F3', 'Store / Wardrobe'],
            ['#F3E2C7', 'Balcony'],
            ['#E7E2D6', 'Staircase (8′-10″ well)'],
            ['#E5E7EB', 'Car & Bike Parking'],
            ['#BFE3F2', 'Air & Washing Shaft'],
            ['#FCD9A8', 'Pooja Space (North-Center)'],
          ] as const
        ).map(([hex, label], i) => (
          <g key={label} transform={`translate(16, ${40 + i * 22})`}>
            <rect x="0" y="0" width="14" height="12" fill={hex} stroke="#475569" strokeWidth="0.8" />
            <text x="22" y="10" fontSize="10.2" fill="#334155">
              {label}
            </text>
          </g>
        ))}
        <g transform="translate(16, 266)">
          <line x1="0" y1="12" x2="14" y2="0" stroke="#92400E" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M 16 12 A 14 14 0 0 0 14 0" fill="none" stroke="#475569" strokeWidth="1" strokeDasharray="3 2" />
          <text x="22" y="10" fontSize="10.2" fill="#334155">Swinging Wood Door (90° Arc)</text>
          <rect x="0" y="22" width="16" height="5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1" />
          <text x="22" y="28" fontSize="10.2" fill="#334155">Glass Window / Sliding Door</text>
          <rect x="1" y="40" width="14" height="12" rx="1" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" strokeDasharray="3 2" />
          <text x="22" y="50" fontSize="9.8" fontWeight="600" fill="#B45309">
            TODO_STRUCTURE (Columns Pending Eng.)
          </text>
          <text x="0" y="70" fontSize="9.2" fill="#475569">
            Stair: 2×3′-6″ + 4″ gap + 2×9″ walls = 8′-10″
          </text>
          <text x="0" y="84" fontSize="9.2" fill="#475569">
            Blank East &amp; South Walls: 0 Openings
          </text>
        </g>

        {/* Complete Opening, Gate, Slider & Window Schedule matching every drawn opening */}
        <g transform="translate(0, 380)">
          <rect x="0" y="0" width="296" height="292" fill="#F8FAFC" stroke="#E2E8F0" rx="8" />
          <text x="14" y="20" fontSize="10.8" fontWeight="700" fill="#0F172A">
            {floor.label} Opening &amp; Window Schedule
          </text>
          <line x1="12" y1="27" x2="284" y2="27" stroke="#CBD5E1" strokeWidth="1" />
          <text x="14" y="40" fontSize="8.5" fontWeight="700" fill="#475569">TAG</text>
          <text x="48" y="40" fontSize="8.5" fontWeight="700" fill="#475569">OPENING</text>
          <text x="206" y="40" fontSize="8.5" fontWeight="700" fill="#475569">SIZE (W×H)</text>
          {[
            ...FLOOR_DOORS_SCHEDULE[floor.key].map((d) => ({
              tag: d.tag,
              loc: d.location.replace(/ \(.*\)/, ''),
              size: `${d.widthLabel} × ${d.heightLabel}`,
            })),
            ...(floor.key === 'gf'
              ? FLOOR_GATES_SCHEDULE.map((g) => ({
                  tag: g.tag,
                  loc: g.location,
                  size: g.sizeLabel,
                }))
              : []),
            ...FLOOR_SLIDING_DOORS_SCHEDULE[floor.key].map((sd) => ({
              tag: sd.tag,
              loc: sd.location.replace(/ \(.*\)/, ''),
              size: `${sd.widthLabel} × ${sd.heightLabel}`,
            })),
            ...FLOOR_WINDOWS_SCHEDULE[floor.key].map((w) => ({
              tag: w.tag,
              loc: w.location.replace(/ \(.*\)/, ''),
              size: w.sizeLabel,
            })),
          ].map((row, idx) => (
            <g key={`${row.tag}_${idx}`} transform={`translate(14, ${55 + idx * 16.5})`}>
              <text x="0" y="0" fontSize="8" fontWeight="700" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
                {row.tag}
              </text>
              <text x="34" y="0" fontSize="8" fill="#334155">
                {row.loc.length > 26 ? row.loc.slice(0, 25) + '…' : row.loc}
              </text>
              <text x="192" y="0" fontSize="8" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
                {row.size}
              </text>
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}

/**
 * FIXED NORTH (FRONT) ELEVATION — REV G
 * Viewer faces SOUTH from North Road:
 * - EAST (x = 25') is on the LEFT
 * - WEST (x = 0') is on the RIGHT → NW Stair Tower + Terracotta Jaali + OHT Screen sit on the RIGHT!
 */
export function NorthElevationSvg({
  svgRef,
  solar,
  carOption = 'brezza',
}: {
  svgRef?: React.Ref<SVGSVGElement>;
  solar?: SolarState;
  carOption?: CarOption;
}) {
  const sX = 20; // 25 ft = 500 px
  const sZ = 13.5; // 36.5 ft = 492 px
  const bx = 220;
  const gz = 610;
  // Screen X maps from East (x=25) on left -> West (x=0) on right
  const xToPx = (specX: number) => bx + (25 - specX) * sX;
  const zToY = (specZ: number) => gz - specZ * sZ;

  const levels = [
    { z: 0, label: 'GROUND LEVEL ±0′-0″' },
    { z: 2.5, label: 'PLINTH +2′-6″' },
    { z: 12.5, label: 'FIRST FLOOR +12′-6″' },
    { z: 22.5, label: 'TERRACE +22′-6″' },
    { z: 26.0, label: 'PARAPET +26′-0″' },
    { z: 31.0, label: 'STAIR ROOF +31′-0″' },
    { z: 32.5, label: 'SOUTH STUDIO +32′-6″' },
    { z: 36.5, label: 'WATER TANK +36′-6″' },
  ];

  const hasNorthSun = Boolean(solar && solar.northDirectFactor > 0.01);
  const dx = solar?.sunDirSpec[0] ?? 0;
  const dy = solar?.sunDirSpec[1] ?? 1;
  const dz = solar?.sunDirSpec[2] ?? 0.5;
  const nFactor = Math.max(0.02, -dy);
  const dropFt = hasNorthSun ? Math.min(10, (2.0 * Math.max(0.04, dz)) / nFactor) : 0;
  const shiftPx = hasNorthSun ? ((2.0 * dx) / nFactor) * sX : 0;
  const rayLen = 78;
  const rayNorm = Math.hypot(dx * sX, Math.max(0.08, dz) * sZ) || 1;
  const rayVx = ((dx * sX) / rayLen) * (rayLen / rayNorm) * rayLen;
  const rayVy = ((Math.max(0.08, dz) * sZ) / rayLen) * (rayLen / rayNorm) * rayLen;

  const renderChajjaShadow = (xFrom: number, xTo: number, zChajja: number, maxDropZ: number) => {
    if (!hasNorthSun || dropFt <= 0.05) return null;
    const xL = xToPx(xTo);
    const xR = xToPx(xFrom);
    const yTop = zToY(zChajja);
    const yBot = zToY(Math.max(0, zChajja - Math.min(dropFt, maxDropZ)));
    return (
      <polygon
        points={`${xL},${yTop} ${xR},${yTop} ${xR + shiftPx},${yBot} ${xL + shiftPx},${yBot}`}
        fill="#0F172A"
        fillOpacity="0.26"
      />
    );
  };

  // Foliage cluster helper for balcony & parapet planters
  const renderGreeneryCluster = (cx: number, cy: number, spanPx: number, density = 6) => (
    <g>
      {Array.from({ length: density }).map((_, idx) => {
        const px = cx - spanPx / 2 + (idx / Math.max(1, density - 1)) * spanPx;
        const r = 7 + (idx % 3) * 2.5;
        return (
          <g key={idx}>
            <circle cx={px} cy={cy - 4} r={r} fill={idx % 2 === 0 ? '#15803D' : '#16A34A'} fillOpacity="0.88" />
            <circle cx={px + 3} cy={cy - 8} r={r * 0.65} fill="#22C55E" fillOpacity="0.72" />
            <path d={`M ${px} ${cy} Q ${px - 6} ${cy + 10} ${px - 10} ${cy + 14}`} stroke="#166534" strokeWidth="1.4" fill="none" opacity="0.7" />
          </g>
        );
      })}
    </g>
  );

  return (
    <svg ref={svgRef} viewBox="0 0 980 710" className="w-full max-w-[980px] mx-auto block font-sans" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="sunArrowN" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto">
          <polygon points="0 0, 7 3.5, 0 7" fill="#D97706" />
        </marker>
        <linearGradient id="glassReflectN" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.85" />
          <stop offset="48%" stopColor="#7DD3FC" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="plinthGradN" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#57534E" />
          <stop offset="100%" stopColor="#3F3F46" />
        </linearGradient>
        <linearGradient id="plasterGradN" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FAF6EE" />
          <stop offset="100%" stopColor="#EFE7D6" />
        </linearGradient>
      </defs>

      <text x={32} y={34} fontSize="18" fontWeight="700" fill="#0F172A">
        FRONT (NORTH) VIEW OF HOUSE
      </text>
      <text x={32} y={54} fontSize="11" fill="#047857" fontWeight="600">
        {solar
          ? `${solar.timeFormatted} (${solar.season.dateLabel}) · Sun ${getFriendlySunHeightLabel(solar.altitudeDeg)} from ${getCompassDirectionLabel(solar.azimuthDeg)} · Front Wall ${hasNorthSun ? `Direct Sun ${Math.round(solar.northDirectFactor * 100)}%` : 'In Cool Shade'}`
          : 'Looking from North Road: Bike Gate & Louvers on LEFT · Stair Tower, Clay Screen & Water Tanks on RIGHT'}
      </text>

      {/* Level Datums */}
      {levels.map((lv) => (
        <g key={lv.label}>
          <line x1={bx - 30} y1={zToY(lv.z)} x2={bx + 25 * sX + 40} y2={zToY(lv.z)} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 4" />
          <text x={bx + 25 * sX + 48} y={zToY(lv.z) + 4} fontSize="10" fontWeight="600" fill="#334155" fontFamily="IBM Plex Mono, monospace">
            {lv.label}
          </text>
        </g>
      ))}

      {/* Road apron & Ground Line */}
      <rect x={xToPx(18.0)} y={gz - 3} width={9.0 * sX} height={6} fill="#CBD5E1" />
      <line x1={bx - 60} y1={gz} x2={bx + 25 * sX + 60} y2={gz} stroke="#0F172A" strokeWidth="2.5" />

      {/* Background South Hall peeking above Terrace (+32'-6") */}
      <rect x={xToPx(25)} y={zToY(32.5)} width={(25 - STAIR_WELL_FT) * sX} height={6.5 * sZ} fill="#EFE9DE" stroke="#64748B" strokeWidth="1" />
      <rect x={xToPx(25)} y={zToY(32.5)} width={(25 - STAIR_WELL_FT) * sX} height={0.45 * sZ} fill="#CBD5E1" />

      {/* Main Facade Volume (x = STAIR_WELL_FT..25, East-Left to Center) */}
      <rect x={xToPx(25)} y={zToY(22.5)} width={(25 - STAIR_WELL_FT) * sX} height={22.5 * sZ} fill="url(#plasterGradN)" stroke="#0F172A" strokeWidth="1.5" />
      {/* Plinth Stone Cladding (0..2.5 ft) */}
      <rect x={xToPx(25)} y={zToY(2.5)} width={(25 - STAIR_WELL_FT) * sX} height={2.5 * sZ} fill="url(#plinthGradN)" stroke="#0F172A" strokeWidth="1" />

      {/* Ground Floor Recessed Car (x=9..18) & 2W Bays + Wood Ceiling Soffit + Recessed Main Door */}
      <rect x={xToPx(18.0)} y={zToY(12.0)} width={9.0 * sX} height={11.8 * sZ} fill="#94A3B8" fillOpacity="0.48" stroke="#334155" />
      <rect x={xToPx(24.5)} y={zToY(12.0)} width={5.5 * sX} height={11.8 * sZ} fill="#94A3B8" fillOpacity="0.48" stroke="#334155" />
      {/* Teak ceiling soffit under FF slab */}
      <rect x={xToPx(24.5)} y={zToY(12.0)} width={15.6 * sX} height={0.55 * sZ} fill="#B45309" fillOpacity="0.85" />
      {/* Recessed Twin-Leaf Owner Main Door visible in carport background (x = 9.05..12.05) */}
      <g>
        <rect x={xToPx(12.05)} y={zToY(9.5)} width={3.0 * sX} height={7.0 * sZ} fill="#78350F" stroke="#451A03" strokeWidth="1.2" />
        <rect x={xToPx(11.9)} y={zToY(9.1)} width={1.28 * sX} height={6.3 * sZ} fill="#92400E" stroke="#451A03" strokeWidth="0.7" />
        <rect x={xToPx(10.48)} y={zToY(9.1)} width={1.28 * sX} height={6.3 * sZ} fill="#92400E" stroke="#451A03" strokeWidth="0.7" />
        <circle cx={xToPx(10.72)} cy={zToY(5.9)} r="1.8" fill="#FBBF24" />
        <circle cx={xToPx(10.38)} cy={zToY(5.9)} r="1.8" fill="#FBBF24" />
      </g>

      {/* Faint Car & Scooter silhouette behind slatted MS gates (shifted East per JSON parked_car) */}
      {carOption !== 'none' && (
        <g opacity="0.72">
          <rect
            x={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft + 2.9)}
            y={zToY(carOption === 'thar' ? 5.9 : 5.2)}
            width={5.8 * sX}
            height={(carOption === 'thar' ? 5.2 : 4.5) * sZ}
            rx="12"
            fill={carOption === 'thar' ? '#334155' : carOption === 'swift' ? '#991B1B' : '#475569'}
          />
          <rect x={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft + 2.4)} y={zToY(4.7)} width={4.8 * sX} height={1.8 * sZ} rx="6" fill="#BAE6FD" fillOpacity="0.7" />
          <circle cx={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft + 2.3)} cy={zToY(2.2)} r="6" fill="#E2E8F0" />
          <circle cx={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft - 2.3)} cy={zToY(2.2)} r="6" fill="#E2E8F0" />
        </g>
      )}
      {/* Bullet & Activa front silhouettes */}
      <g opacity="0.68">
        <rect x={xToPx(23.7)} y={zToY(3.8)} width={1.5 * sX} height={2.8 * sZ} rx="6" fill="#334155" />
        <circle cx={xToPx(22.95)} cy={zToY(2.9)} r="4" fill="#F8FAFC" />
        <rect x={xToPx(21.4)} y={zToY(4.0)} width={1.4 * sX} height={3.0 * sZ} rx="5" fill="#1E293B" />
        <circle cx={xToPx(20.7)} cy={zToY(3.0)} r="4" fill="#FEF08A" />
      </g>

      {/* MS Horizontal Slatted Car Gate (x=9.0..18.0) & 2W Gate (x=19.0..24.5) */}
      <rect x={xToPx(18.0)} y={zToY(5.65)} width={9.0 * sX} height={5.65 * sZ} fill="#1E293B" fillOpacity="0.32" stroke="#1E293B" strokeWidth="2" />
      <line x1={xToPx(13.5)} y1={zToY(5.65)} x2={xToPx(13.5)} y2={zToY(0)} stroke="#1E293B" strokeWidth="2.5" />
      <rect x={xToPx(24.5)} y={zToY(5.65)} width={5.5 * sX} height={5.65 * sZ} fill="#1E293B" fillOpacity="0.32" stroke="#1E293B" strokeWidth="2" />
      {Array.from({ length: 11 }).map((_, idx) => {
        const ySlat = zToY(0.4 + idx * 0.48);
        return (
          <g key={`slat_${idx}`}>
            <line x1={xToPx(18.0)} y1={ySlat} x2={xToPx(9.0)} y2={ySlat} stroke="#334155" strokeWidth="2.2" />
            <line x1={xToPx(24.5)} y1={ySlat} x2={xToPx(19.0)} y2={ySlat} stroke="#334155" strokeWidth="2.2" />
          </g>
        );
      })}
      <rect x={xToPx(15.4)} y={zToY(3.45)} width={3.8 * sX} height={15} rx="3" fill="#0F172A" fillOpacity="0.72" />
      <text x={xToPx(13.5)} y={zToY(2.7)} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FFFFFF">CAR GATE (9′-0″)</text>
      <rect x={xToPx(23.6)} y={zToY(3.45)} width={3.7 * sX} height={14} rx="3" fill="#0F172A" fillOpacity="0.72" />
      <text x={xToPx(21.75)} y={zToY(2.7)} textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">BIKE GATE (5′-6″)</text>

      {/* Chajja above Car Gate */}
      <rect x={xToPx(24.8)} y={zToY(9.1)} width={15.8 * sX} height={0.5 * sZ} fill="#1F2937" rx="1" />
      {renderChajjaShadow(STAIR_WELL_FT + 0.1, 24.8, 8.6, 6.5)}

      {/* First Floor: North Balcony (x=8.833..18.25) + AC Louver Nook (x=18.25..22.75) */}
      <rect x={xToPx(18.25)} y={zToY(21.5)} width={(18.25 - STAIR_WELL_FT) * sX} height={9.0 * sZ} fill="#E7E2D6" stroke="#334155" />
      <rect x={xToPx(18.25)} y={zToY(21.5)} width={(18.25 - STAIR_WELL_FT) * sX} height={0.5 * sZ} fill="#B45309" fillOpacity="0.85" />
      {/* SD1 Sliding Glass Balcony Door (x=10.5..16.5) with sky gradient & center mullion */}
      <rect x={xToPx(16.5)} y={zToY(19.5)} width={6.0 * sX} height={7.0 * sZ} fill="url(#glassReflectN)" stroke="#1E293B" strokeWidth="2.2" />
      <line x1={xToPx(13.5)} y1={zToY(19.5)} x2={xToPx(13.5)} y2={zToY(12.5)} stroke="#1E293B" strokeWidth="2.4" />
      <line x1={xToPx(13.3)} y1={zToY(16.2)} x2={xToPx(13.3)} y2={zToY(15.2)} stroke="#E2E8F0" strokeWidth="1.6" />
      {renderGreeneryCluster(xToPx(17.2), zToY(14.5), 22, 4)}
      {renderGreeneryCluster(xToPx(9.8), zToY(14.5), 22, 4)}
      {/* Frameless Glass Railing */}
      <rect x={xToPx(18.2)} y={zToY(16.0)} width={(18.15 - STAIR_WELL_FT) * sX} height={3.5 * sZ} fill="url(#glassReflectN)" fillOpacity="0.65" stroke="#0284C7" strokeWidth="1.2" />
      <line x1={xToPx(18.2)} y1={zToY(16.0)} x2={xToPx(STAIR_WELL_FT + 0.05)} y2={zToY(16.0)} stroke="#1E293B" strokeWidth="1.8" />
      {/* WPC Louver Screen over AC Nook */}
      <rect x={xToPx(22.6)} y={zToY(21.5)} width={4.2 * sX} height={9.0 * sZ} fill="#44403C" fillOpacity="0.2" />
      <g>
        {Array.from({ length: 12 }).map((_, idx) => (
          <rect key={idx} x={xToPx(22.5) + idx * 7} y={zToY(21.5)} width={3.2} height={9.0 * sZ} fill="#B45309" stroke="#78350F" strokeWidth="0.3" />
        ))}
      </g>
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(22.0)} width={(22.8 - STAIR_WELL_FT) * sX} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(STAIR_WELL_FT, 22.8, 21.5, 9.0)}

      {/* Open North Terrace Glass Parapet (+26'-0") with Cascading Greenery */}
      <rect x={xToPx(24.3)} y={zToY(23.7)} width={(24.3 - STAIR_WELL_FT) * sX} height={1.2 * sZ} fill="#FAF6EE" stroke="#334155" />
      {renderGreeneryCluster(xToPx((24.3 + STAIR_WELL_FT) / 2), zToY(24.1), 14.5 * sX, 16)}
      <rect x={xToPx(24.3)} y={zToY(26.0)} width={(24.3 - STAIR_WELL_FT) * sX} height={2.3 * sZ} fill="url(#glassReflectN)" fillOpacity="0.58" stroke="#0284C7" strokeWidth="1.2" />
      <line x1={xToPx(24.3)} y1={zToY(26.0)} x2={xToPx(STAIR_WELL_FT)} y2={zToY(26.0)} stroke="#1E293B" strokeWidth="1.5" />
      <text x={xToPx(16.8)} y={zToY(27.2)} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0369A1">OPEN NORTH TERRACE (+26′-0″)</text>

      {/* RIGHT SIDE: NW STAIR TOWER (x = 0..8'-10") rising to +31'-0" + OHT (+36'-6") */}
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(31.0)} width={STAIR_WELL_FT * sX} height={31.0 * sZ} fill="url(#plasterGradN)" stroke="#0F172A" strokeWidth="1.8" />
      {[9.0, 12.5, 16.0, 22.5, 26.0].map((rz) => (
        <line key={rz} x1={xToPx(STAIR_WELL_FT)} y1={zToY(rz)} x2={xToPx(0)} y2={zToY(rz)} stroke="#D6CFC2" strokeWidth="1" />
      ))}
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(2.5)} width={STAIR_WELL_FT * sX} height={2.5 * sZ} fill="url(#plinthGradN)" stroke="#0F172A" strokeWidth="1" />

      {/* GF Stair Window W3 (x = 2.4..6.4) + mullions + 24" Chajja */}
      <rect x={xToPx(6.4)} y={zToY(9.0)} width={4.0 * sX} height={5.0 * sZ} fill="url(#glassReflectN)" stroke="#1E293B" strokeWidth="2" />
      <line x1={xToPx(4.4)} y1={zToY(9.0)} x2={xToPx(4.4)} y2={zToY(4.0)} stroke="#1E293B" strokeWidth="1.4" />
      <rect x={xToPx(6.7)} y={zToY(9.5)} width={4.6 * sX} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(2.1, 6.7, 9.0, 5.0)}

      {/* Terracotta Jaali Panel centered inside 8'-10" tower (x=2.1..6.7, z=12.5..26.5) */}
      <rect x={xToPx(6.7)} y={zToY(26.5)} width={4.6 * sX} height={14.0 * sZ} fill="#9A3412" stroke="#7C2D12" strokeWidth="1.4" />
      {Array.from({ length: 12 }).map((_, r) =>
        Array.from({ length: 5 }).map((__, c) => (
          <circle
            key={`${r}_${c}`}
            cx={xToPx(6.2) + c * 17}
            cy={zToY(25.6) + r * 15}
            r={3.8}
            fill="#FED7AA"
            fillOpacity="0.72"
            stroke="#7C2D12"
            strokeWidth="0.6"
          />
        )),
      )}
      {/* OHT Tanks & Louvered MS Screen (+31'-0" to +36'-6") read from GEOMETRY_REV_G.oht */}
      {(() => {
        const tank0 = GEOMETRY_REV_G.oht.tanks[0];
        const dia = GEOMETRY_REV_G.oht.diameter_ft;
        const ht = GEOMETRY_REV_G.oht.height_ft;
        const cx = tank0?.cx_ft ?? STAIR_WELL_FT / 2;
        return (
          <rect
            x={xToPx(cx + dia / 2)}
            y={zToY(31.5 + ht)}
            width={dia * sX}
            height={ht * sZ}
            fill="#1E293B"
            rx="4"
          />
        );
      })()}
      <rect x={xToPx(8.5)} y={zToY(36.5)} width={8.2 * sX} height={5.5 * sZ} fill="none" stroke="#1E293B" strokeWidth="1.8" />
      {Array.from({ length: 8 }).map((_, idx) => (
        <line key={idx} x1={xToPx(8.5)} y1={zToY(31.4 + idx * 0.65)} x2={xToPx(0.3)} y2={zToY(31.4 + idx * 0.65)} stroke="#1E293B" strokeWidth="1.6" />
      ))}

      {/* Self-shade wash when sun is behind building (South of E-W axis) */}
      {solar && solar.isDaylight && !hasNorthSun && (
        <rect
          x={xToPx(25)}
          y={zToY(26.0)}
          width={18 * sX}
          height={26.0 * sZ}
          fill="#0F172A"
          fillOpacity="0.06"
          pointerEvents="none"
        />
      )}

      {/* Incident Solar Ray Vectors when North Sun Hits */}
      {hasNorthSun && (
        <g pointerEvents="none">
          {[xToPx(20), xToPx(12), xToPx(4)].map((px, i) => {
            const startX = px - rayVx * 0.9;
            const startY = zToY(32.5) - rayVy * 0.9;
            return (
              <line
                key={i}
                x1={startX}
                y1={startY}
                x2={startX + rayVx * 0.85}
                y2={startY + rayVy * 0.85}
                stroke="#D97706"
                strokeWidth="2.2"
                markerEnd="url(#sunArrowN)"
              />
            );
          })}
          <text x={xToPx(12.5)} y={zToY(38.6)} textAnchor="middle" fontSize="10" fontWeight="700" fill="#B45309">
            SUN ON FRONT WALL · 2 FT WINDOW SHADE DROPS {dropFt.toFixed(1)} FT DOWN
          </text>
        </g>
      )}

      {/* Callout Annotations (0 columns — Structure TBD) */}
      <text x={xToPx(STAIR_WELL_FT / 2)} y={zToY(37.4)} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">STAIR TOWER (8′-10″) + TANKS</text>
      <text x={xToPx(20.5)} y={zToY(22.9)} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#92400E">WOOD LOUVERS</text>

      {/* Bottom Dimension */}
      <line x1={xToPx(25)} y1={gz + 38} x2={xToPx(0)} y2={gz + 38} stroke="#0F172A" strokeWidth="1" />
      <text x={xToPx(12.5)} y={gz + 56} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        25′-0″ FRONT WIDTH (STRUCTURE TBD · EAST ON LEFT → WEST TOWER ON RIGHT)
      </text>
    </svg>
  );
}

/**
 * FIXED WEST (SIDE) ELEVATION — REV G
 * Viewer faces EAST from 10 ft West Lane:
 * - NORTH (y = 0') is on the LEFT → NW Stair Tower + Terracotta Jaali + West Tenant Gate sit on the LEFT!
 * - SOUTH (y = 40') is on the RIGHT → West Balcony + South Terrace Studio (+32'-6") sit on the RIGHT!
 */
export function WestElevationSvg({
  svgRef,
  solar,
}: {
  svgRef?: React.Ref<SVGSVGElement>;
  solar?: SolarState;
}) {
  const sY = 15.5; // 40 ft = 620 px
  const sZ = 13.5;
  const bx = 130;
  const gz = 610;
  const yToPx = (specY: number) => bx + specY * sY;
  const zToY = (specZ: number) => gz - specZ * sZ;

  const levels = [
    { z: 0, label: 'GROUND LEVEL ±0′-0″' },
    { z: 2.5, label: 'PLINTH +2′-6″' },
    { z: 12.5, label: 'FIRST FLOOR +12′-6″' },
    { z: 22.5, label: 'TERRACE +22′-6″' },
    { z: 26.0, label: 'PARAPET +26′-0″' },
    { z: 31.0, label: 'STAIR ROOF +31′-0″' },
    { z: 32.5, label: 'SOUTH STUDIO +32′-6″' },
    { z: 36.5, label: 'WATER TANK +36′-6″' },
  ];

  const hasWestSun = Boolean(solar && solar.westDirectFactor > 0.01);
  const dx = solar?.sunDirSpec[0] ?? 0;
  const dy = solar?.sunDirSpec[1] ?? 0;
  const dz = solar?.sunDirSpec[2] ?? 0.5;
  const wFactor = Math.max(0.02, -dx);
  const dropFt = hasWestSun ? Math.min(12, (2.0 * Math.max(0.04, dz)) / wFactor) : 0;
  const balconyDropFt = hasWestSun ? Math.min(10, (3.25 * Math.max(0.04, dz)) / wFactor) : 0;
  const shiftPx = hasWestSun ? ((-2.0 * dy) / wFactor) * sY : 0;

  const oppShadeTopFt =
    hasWestSun && dz / wFactor < 3.1 ? Math.max(0, 31.0 - 10.0 * (dz / wFactor)) : 0;

  const rayLen = 78;
  const rayNorm = Math.hypot(-dy * sY, Math.max(0.08, dz) * sZ) || 1;
  const rayVx = ((-dy * sY) / rayNorm) * rayLen;
  const rayVy = ((Math.max(0.08, dz) * sZ) / rayNorm) * rayLen;

  const renderChajjaShadow = (yFrom: number, yTo: number, zChajja: number, maxDropZ: number, customDrop = dropFt) => {
    if (!hasWestSun || customDrop <= 0.05) return null;
    const xL = yToPx(yFrom);
    const xR = yToPx(yTo);
    const yTop = zToY(zChajja);
    const clampedDrop = Math.min(customDrop, maxDropZ);
    const yBot = zToY(Math.max(0, zChajja - clampedDrop));
    const clampedShift = Math.max(-16, Math.min(16, shiftPx));
    return (
      <polygon
        points={`${xL},${yTop} ${xR},${yTop} ${xR + clampedShift},${yBot} ${xL + clampedShift},${yBot}`}
        fill="#0F172A"
        fillOpacity="0.26"
      />
    );
  };

  const renderWestGreenery = (cx: number, cy: number, spanPx: number, density = 5) => (
    <g>
      {Array.from({ length: density }).map((_, idx) => {
        const px = cx - spanPx / 2 + (idx / Math.max(1, density - 1)) * spanPx;
        const r = 6.5 + (idx % 3) * 2;
        return (
          <g key={idx}>
            <circle cx={px} cy={cy - 3} r={r} fill={idx % 2 === 0 ? '#15803D' : '#16A34A'} fillOpacity="0.88" />
            <circle cx={px + 2} cy={cy - 7} r={r * 0.6} fill="#22C55E" fillOpacity="0.72" />
          </g>
        );
      })}
    </g>
  );

  return (
    <svg ref={svgRef} viewBox="0 0 980 710" className="w-full max-w-[980px] mx-auto block font-sans" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="sunArrowW" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto">
          <polygon points="0 0, 7 3.5, 0 7" fill="#D97706" />
        </marker>
        <linearGradient id="glassReflectW" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id="plinthGradW" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#57534E" />
          <stop offset="100%" stopColor="#3F3F46" />
        </linearGradient>
        <linearGradient id="plasterGradW" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FAF6EE" />
          <stop offset="100%" stopColor="#EFE7D6" />
        </linearGradient>
      </defs>

      <text x={32} y={34} fontSize="18" fontWeight="700" fill="#0F172A">
        SIDE (WEST) VIEW ALONG 10 FT LANE
      </text>
      <text x={32} y={54} fontSize="11" fill="#047857" fontWeight="600">
        {solar
          ? `${solar.timeFormatted} (${solar.season.dateLabel}) · Sun ${getFriendlySunHeightLabel(solar.altitudeDeg)} from ${getCompassDirectionLabel(solar.azimuthDeg)} · Side Wall ${hasWestSun ? `Direct Sun ${Math.round(solar.westDirectFactor * 100)}% · ${solar.westChajjaShadePct}% Shaded by Overhangs` : 'In Morning Shade'}`
          : 'Looking from West Lane: Stair Tower & Clay Screen on LEFT · Recessed Balcony & Roof Studio on RIGHT'}
      </text>

      {levels.map((lv) => (
        <g key={lv.label}>
          <line x1={bx - 20} y1={zToY(lv.z)} x2={bx + 40 * sY + 25} y2={zToY(lv.z)} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 4" />
          <text x={bx + 40 * sY + 32} y={zToY(lv.z) + 4} fontSize="10" fontWeight="600" fill="#334155" fontFamily="IBM Plex Mono, monospace">
            {lv.label}
          </text>
        </g>
      ))}

      <line x1={bx - 40} y1={gz} x2={bx + 40 * sY + 40} y2={gz} stroke="#0F172A" strokeWidth="2.5" />

      {/* LEFT: NW Stair Tower (y = 0..15.25 for 3'-6" top landing) rising to +31'-0" + OHT (+36'-6") */}
      <rect x={yToPx(0)} y={zToY(31.0)} width={15.25 * sY} height={31.0 * sZ} fill="url(#plasterGradW)" stroke="#0F172A" strokeWidth="1.8" />
      {[9.0, 12.5, 16.0, 22.5, 26.0].map((rz) => (
        <line key={rz} x1={yToPx(0)} y1={zToY(rz)} x2={yToPx(15.25)} y2={zToY(rz)} stroke="#D6CFC2" strokeWidth="1" />
      ))}
      <rect x={yToPx(0)} y={zToY(2.5)} width={11.75 * sY} height={2.5 * sZ} fill="url(#plinthGradW)" stroke="#0F172A" strokeWidth="1" />

      {/* West Terracotta Jaali (y=2.0..6.6, z=12.5..26.5) */}
      <rect x={yToPx(2.0)} y={zToY(26.5)} width={4.6 * sY} height={14.0 * sZ} fill="#9A3412" stroke="#7C2D12" strokeWidth="1.4" />
      {Array.from({ length: 12 }).map((_, r) =>
        Array.from({ length: 4 }).map((__, c) => (
          <circle key={`${r}_${c}`} cx={yToPx(2.5) + c * 16} cy={zToY(25.6) + r * 15} r={3.5} fill="#FED7AA" fillOpacity="0.72" stroke="#7C2D12" strokeWidth="0.5" />
        )),
      )}

      {/* West Tenant Stair Gate (y=11.75..14.75) with Steps & Vertical MS Bars */}
      <rect x={yToPx(11.75)} y={zToY(2.5)} width={3.0 * sY} height={2.5 * sZ} fill="#64748B" stroke="#0F172A" strokeWidth="1" />
      {[0.6, 1.25, 1.9].map((sz, i) => (
        <line key={`tstep_${i}`} x1={yToPx(11.75)} y1={zToY(sz)} x2={yToPx(14.75)} y2={zToY(sz)} stroke="#334155" strokeWidth="1" />
      ))}
      <rect x={yToPx(11.75)} y={zToY(9.5)} width={3.0 * sY} height={7.0 * sZ} fill="#1E293B" fillOpacity="0.82" stroke="#0F172A" strokeWidth="1.5" />
      {Array.from({ length: 8 }).map((_, idx) => (
        <line key={`tbar_${idx}`} x1={yToPx(12.0 + idx * 0.36)} y1={zToY(9.5)} x2={yToPx(12.0 + idx * 0.36)} y2={zToY(2.5)} stroke="#94A3B8" strokeWidth="1.2" />
      ))}
      <text x={yToPx(13.25)} y={zToY(11.35)} textAnchor="middle" fontSize="8" fontWeight="700" fill="#0F172A">WEST TENANT GATE</text>

      {/* OHT Screen & Tanks read directly from GEOMETRY_REV_G.oht JSON truth (inside y=0..11.75 mumty roof) */}
      {GEOMETRY_REV_G.oht.tanks.map((tank) => (
        <rect
          key={tank.id}
          x={yToPx(tank.cy_ft - tank.diameter_ft / 2)}
          y={zToY(31.5 + tank.height_ft)}
          width={tank.diameter_ft * sY}
          height={tank.height_ft * sZ}
          fill="#1E293B"
          rx="4"
        />
      ))}
      <rect
        x={yToPx(GEOMETRY_REV_G.oht.mumty_roof_bounds_ft.y_min + 0.15)}
        y={zToY(36.5)}
        width={(GEOMETRY_REV_G.oht.mumty_roof_bounds_ft.y_max - 0.3) * sY}
        height={5.5 * sZ}
        fill="none"
        stroke="#1E293B"
        strokeWidth="1.8"
      />
      {Array.from({ length: 8 }).map((_, idx) => (
        <line
          key={idx}
          x1={yToPx(GEOMETRY_REV_G.oht.mumty_roof_bounds_ft.y_min + 0.15)}
          y1={zToY(31.4 + idx * 0.65)}
          x2={yToPx(GEOMETRY_REV_G.oht.mumty_roof_bounds_ft.y_max - 0.15)}
          y2={zToY(31.4 + idx * 0.65)}
          stroke="#1E293B"
          strokeWidth="1.6"
        />
      ))}

      {/* CENTER + RIGHT VOLUME (y = 15.25..40.0) */}
      <rect x={yToPx(15.25)} y={zToY(22.5)} width={24.75 * sY} height={22.5 * sZ} fill="url(#plasterGradW)" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={yToPx(15.25)} y={zToY(2.5)} width={24.75 * sY} height={2.5 * sZ} fill="url(#plinthGradW)" stroke="#0F172A" strokeWidth="1" />

      {/* Ground Floor: Owner West Entry 3'-0" (y=16.5..19.5) + Steps + Living W1 + Master W2 */}
      <rect x={yToPx(16.5)} y={zToY(2.5)} width={3.0 * sY} height={2.5 * sZ} fill="#64748B" stroke="#0F172A" strokeWidth="1" />
      {[0.6, 1.25, 1.9].map((sz, i) => (
        <line key={`ostep_${i}`} x1={yToPx(16.5)} y1={zToY(sz)} x2={yToPx(19.5)} y2={zToY(sz)} stroke="#334155" strokeWidth="1" />
      ))}
      {/* Molded Teak Owner Door */}
      <rect x={yToPx(16.5)} y={zToY(9.5)} width={3.0 * sY} height={7.0 * sZ} fill="#92400E" stroke="#451A03" strokeWidth="1.6" />
      <rect x={yToPx(16.95)} y={zToY(9.0)} width={2.1 * sY} height={6.0 * sZ} fill="#B45309" stroke="#78350F" strokeWidth="0.9" />
      <circle cx={yToPx(19.0)} cy={zToY(5.8)} r="2.2" fill="#FBBF24" />
      <text x={yToPx(18.0)} y={zToY(10.15)} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#78350F">OWNER ENTRY (3′-0″)</text>

      {/* Living W1 (y=20.5..25.5) + Mullions + Chajja */}
      <rect x={yToPx(20.5)} y={zToY(10.0)} width={5.0 * sY} height={4.5 * sZ} fill="url(#glassReflectW)" stroke="#1E293B" strokeWidth="2" />
      <line x1={yToPx(22.15)} y1={zToY(10.0)} x2={yToPx(22.15)} y2={zToY(5.5)} stroke="#78350F" strokeWidth="1.6" />
      <line x1={yToPx(23.85)} y1={zToY(10.0)} x2={yToPx(23.85)} y2={zToY(5.5)} stroke="#78350F" strokeWidth="1.6" />
      <rect x={yToPx(20.2)} y={zToY(10.5)} width={5.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(20.2, 25.8, 10.0, 4.5)}

      {/* Master High-Sill Window W2 (y=28.5..32.5) */}
      <rect x={yToPx(28.5)} y={zToY(11.5)} width={4.0 * sY} height={2.5 * sZ} fill="url(#glassReflectW)" stroke="#1E293B" strokeWidth="1.8" />
      <line x1={yToPx(30.5)} y1={zToY(11.5)} x2={yToPx(30.5)} y2={zToY(9.0)} stroke="#1E293B" strokeWidth="1.4" />
      <rect x={yToPx(28.2)} y={zToY(12.0)} width={4.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(28.2, 32.8, 11.5, 2.5)}

      {/* First Floor: Recessed West Balcony (y=17.25..26.25) with Soffit + Louvers + Glass Rail + Greenery */}
      <rect x={yToPx(17.25)} y={zToY(22.0)} width={9.0 * sY} height={9.5 * sZ} fill="#E7E2D6" stroke="#334155" />
      <rect x={yToPx(17.25)} y={zToY(22.0)} width={9.0 * sY} height={0.5 * sZ} fill="#B45309" fillOpacity="0.85" />
      <rect x={yToPx(18.75)} y={zToY(19.5)} width={6.0 * sY} height={7.0 * sZ} fill="url(#glassReflectW)" stroke="#1E293B" strokeWidth="2" />
      <line x1={yToPx(21.75)} y1={zToY(19.5)} x2={yToPx(21.75)} y2={zToY(12.5)} stroke="#1E293B" strokeWidth="2" />
      {renderChajjaShadow(17.25, 26.25, 22.0, 9.5, balconyDropFt)}
      {renderWestGreenery(yToPx(21.75), zToY(13.8), 3.6 * sY, 4)}
      <rect x={yToPx(19.3)} y={zToY(16.0)} width={5.0 * sY} height={3.5 * sZ} fill="url(#glassReflectW)" fillOpacity="0.62" stroke="#0284C7" strokeWidth="1.2" />
      <line x1={yToPx(19.3)} y1={zToY(16.0)} x2={yToPx(24.3)} y2={zToY(16.0)} stroke="#1E293B" strokeWidth="1.6" />
      <g>
        {Array.from({ length: 5 }).map((_, idx) => (
          <React.Fragment key={idx}>
            <rect x={yToPx(17.35) + idx * 6} y={zToY(22.0)} width={2.8} height={9.5 * sZ} fill="#B45309" stroke="#78350F" strokeWidth="0.3" />
            <rect x={yToPx(24.3) + idx * 6} y={zToY(22.0)} width={2.8} height={9.5 * sZ} fill="#B45309" stroke="#78350F" strokeWidth="0.3" />
          </React.Fragment>
        ))}
      </g>
      <text x={yToPx(21.75)} y={zToY(20.6)} textAnchor="middle" fontSize="8" fontWeight="700" fill="#0F172A">1BHK WEST BALCONY (9′-0″)</text>

      {/* FF SW Bedroom W2 + Chajja */}
      <rect x={yToPx(28.5)} y={zToY(21.5)} width={4.0 * sY} height={2.5 * sZ} fill="url(#glassReflectW)" stroke="#1E293B" strokeWidth="1.8" />
      <line x1={yToPx(30.5)} y1={zToY(21.5)} x2={yToPx(30.5)} y2={zToY(19.0)} stroke="#1E293B" strokeWidth="1.4" />
      <rect x={yToPx(28.2)} y={zToY(22.0)} width={4.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(28.2, 32.8, 21.5, 2.5)}

      {/* Terrace Open West Parapet (y=15.25..26.375) with Greenery Planter Strip */}
      <rect x={yToPx(15.25)} y={zToY(23.7)} width={11.125 * sY} height={1.2 * sZ} fill="#FAF6EE" stroke="#334155" />
      {renderWestGreenery(yToPx(20.8), zToY(24.1), 9.0 * sY, 8)}
      <rect x={yToPx(15.25)} y={zToY(26.0)} width={11.125 * sY} height={2.3 * sZ} fill="url(#glassReflectW)" fillOpacity="0.6" stroke="#0284C7" strokeWidth="1.2" />
      <line x1={yToPx(15.25)} y1={zToY(26.0)} x2={yToPx(26.375)} y2={zToY(26.0)} stroke="#1E293B" strokeWidth="1.4" />

      {/* RIGHT: South Terrace Hall / Studio (y=26.375..40, z=22.5..32.5) */}
      <rect x={yToPx(26.375)} y={zToY(32.5)} width={13.625 * sY} height={10.0 * sZ} fill="url(#plasterGradW)" stroke="#0F172A" strokeWidth="1.6" />
      <rect x={yToPx(25.9)} y={zToY(32.5)} width={14.3 * sY} height={0.45 * sZ} fill="#475569" />
      <rect x={yToPx(28.5)} y={zToY(31.5)} width={4.0 * sY} height={2.5 * sZ} fill="url(#glassReflectW)" stroke="#1E293B" strokeWidth="1.8" />
      <line x1={yToPx(30.5)} y1={zToY(31.5)} x2={yToPx(30.5)} y2={zToY(29.0)} stroke="#1E293B" strokeWidth="1.4" />
      <rect x={yToPx(28.2)} y={zToY(32.0)} width={4.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(28.2, 32.8, 31.5, 2.5)}
      {renderWestGreenery(yToPx(33.2), zToY(23.5), 11.2 * sY, 9)}
      <text x={yToPx(33.2)} y={zToY(27.0)} textAnchor="middle" fontSize="9" fontWeight="600" fill="#334155">SOUTH STUDIO HALL (+32′-6″)</text>

      {/* Opposite 3-Storey West Neighbour Shade Line across 10 ft Lane */}
      {oppShadeTopFt > 0.5 && (
        <g pointerEvents="none">
          <rect
            x={yToPx(0)}
            y={zToY(Math.min(31, oppShadeTopFt))}
            width={40 * sY}
            height={Math.min(31, oppShadeTopFt) * sZ}
            fill="#1E293B"
            fillOpacity="0.14"
          />
          <line
            x1={yToPx(0)}
            y1={zToY(Math.min(31, oppShadeTopFt))}
            x2={yToPx(40)}
            y2={zToY(Math.min(31, oppShadeTopFt))}
            stroke="#0369A1"
            strokeWidth="1.5"
            strokeDasharray="6 3"
          />
          <text
            x={yToPx(39.4)}
            y={zToY(Math.min(31, oppShadeTopFt)) - 5}
            textAnchor="end"
            fontSize="8.5"
            fontWeight="700"
            fill="#0369A1"
          >
            OPPOSITE 3-STOREY SHADE LINE (+{oppShadeTopFt.toFixed(1)} FT)
          </text>
        </g>
      )}

      {/* Morning self-shade wash when sun is in the East */}
      {solar && solar.isDaylight && !hasWestSun && (
        <rect
          x={yToPx(0)}
          y={zToY(32.5)}
          width={40 * sY}
          height={32.5 * sZ}
          fill="#0F172A"
          fillOpacity="0.06"
          pointerEvents="none"
        />
      )}

      {/* Afternoon West Solar Ray Arrows */}
      {hasWestSun && (
        <g pointerEvents="none">
          {[yToPx(8), yToPx(22), yToPx(34)].map((px, i) => {
            const startX = px - rayVx * 0.9;
            const startY = zToY(33.5) - rayVy * 0.9;
            return (
              <line
                key={i}
                x1={startX}
                y1={startY}
                x2={startX + rayVx * 0.85}
                y2={startY + rayVy * 0.85}
                stroke="#D97706"
                strokeWidth="2.2"
                markerEnd="url(#sunArrowW)"
              />
            );
          })}
          <text x={yToPx(20)} y={zToY(38.6)} textAnchor="middle" fontSize="10" fontWeight="700" fill="#B45309">
            AFTERNOON WEST SUN · 2 FT SHADE COVERS {solar?.westChajjaShadePct}% OF SIDE WINDOWS
          </text>
        </g>
      )}

      {/* Bottom Dimension (Structure TBD — 0 columns modeled) */}
      <line x1={yToPx(0)} y1={gz + 38} x2={yToPx(40)} y2={gz + 38} stroke="#0F172A" strokeWidth="1" />
      <text x={yToPx(20)} y={gz + 56} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        40′-0″ SIDE LENGTH (STRUCTURE TBD · NORTH TOWER ON LEFT → SOUTH STUDIO ON RIGHT)
      </text>
    </svg>
  );
}

/**
 * SECTION A-A (North-South through Stair at x = 5'-3")
 */
export function SectionAASvg({ svgRef }: { svgRef?: React.Ref<SVGSVGElement> }) {
  const sY = 16;
  const sZ = 12.5;
  const bx = 170;
  const gz = 590;
  const yToX = (yFt: number) => bx + yFt * sY;
  const zToY = (zFt: number) => gz - zFt * sZ;
  const levels = [
    { z: 0, label: 'GROUND LEVEL ±0′-0″' },
    { z: 2.5, label: 'PLINTH +2′-6″' },
    { z: 12.5, label: 'FIRST FLOOR +12′-6″' },
    { z: 22.5, label: 'TERRACE +22′-6″' },
    { z: 26.0, label: 'PARAPET +26′-0″' },
    { z: 31.0, label: 'STAIR ROOF +31′-0″' },
    { z: 32.5, label: 'STUDIO ROOF +32′-6″' },
    { z: 36.5, label: 'WATER TANK +36′-6″' },
  ];

  return (
    <svg ref={svgRef} viewBox="0 0 980 690" className="w-full max-w-[980px] mx-auto block font-sans" xmlns="http://www.w3.org/2000/svg">
      <text x={32} y={34} fontSize="18" fontWeight="700" fill="#0F172A">
        SIDE SLICE A–A (FRONT-TO-BACK THROUGH STAIRCASE)
      </text>
      <text x={32} y={54} fontSize="11" fill="#475569">
        Floor Heights: Plinth +2′-6″ · First Floor +12′-6″ · Terrace +22′-6″ · Parapet +26′-0″ · Stair Roof +31′-0″ · Studio +32′-6″ · Water Tank +36′-6″
      </text>

      {levels.map((lv) => (
        <g key={lv.label}>
          <line x1={bx - 30} y1={zToY(lv.z)} x2={bx + 40 * sY + 40} y2={zToY(lv.z)} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 4" />
          <text x={bx - 36} y={zToY(lv.z) + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="#334155" fontFamily="IBM Plex Mono, monospace">
            {lv.label}
          </text>
        </g>
      ))}
      <line x1={bx - 60} y1={gz} x2={bx + 40 * sY + 60} y2={gz} stroke="#0F172A" strokeWidth="2.5" />

      {/* Warm Interior Room Backdrop Washes */}
      <rect x={yToX(0.75)} y={zToY(30.5)} width={14.125 * sY} height={28.0 * sZ} fill="#F1EFEA" />
      <rect x={yToX(15.25)} y={zToY(12.0)} width={24.0 * sY} height={9.5 * sZ} fill="#FDF8ED" />
      <rect x={yToX(15.25)} y={zToY(22.0)} width={24.0 * sY} height={9.5 * sZ} fill="#FBF5E8" />
      <rect x={yToX(26.375)} y={zToY(32.0)} width={12.875 * sY} height={9.5 * sZ} fill="#EEF6EE" />

      {/* Structural Plinth & Slabs */}
      <rect x={yToX(0)} y={zToY(2.5)} width={40 * sY} height={2.5 * sZ} fill="#57534E" fillOpacity="0.35" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={yToX(15.25)} y={zToY(12.5)} width={(40 - 15.25) * sY} height={0.5 * sZ} fill="#1E293B" />
      <rect x={yToX(15.25)} y={zToY(22.5)} width={(40 - 15.25) * sY} height={0.5 * sZ} fill="#1E293B" />
      <rect x={yToX(0)} y={zToY(31.0)} width={15.25 * sY} height={0.5 * sZ} fill="#1E293B" />
      <rect x={yToX(26.375)} y={zToY(32.5)} width={(40 - 26.375) * sY} height={0.5 * sZ} fill="#1E293B" />

      {/* Cut Walls & Terracotta Jaali */}
      <rect x={yToX(0)} y={zToY(31.0)} width={0.75 * sY} height={31.0 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={yToX(0)} y={zToY(26.5)} width={0.5 * sY} height={14.0 * sZ} fill="#9A3412" />
      <rect x={yToX(39.25)} y={zToY(32.5)} width={0.75 * sY} height={32.5 * sZ} fill="#0F172A" />

      {/* Interior Partition Walls with Cutaway Doors (GF Living/Master, FF Living/Bedroom, TF Stair Mumty Entry & Studio) */}
      {/* Wall y=15.25 (3'-6" Landing Sep) */}
      <rect x={yToX(14.875)} y={zToY(31.0)} width={0.375 * sY} height={28.5 * sZ} fill="#CBD5E1" stroke="#334155" strokeWidth="1" />
      {/* Terrace Entry Wood Door in y=15.25 */}
      <rect x={yToX(14.85)} y={zToY(29.5)} width={0.42 * sY} height={7.0 * sZ} fill="#92400E" stroke="#451A03" strokeWidth="1" />
      {/* Partition wall y=26.375 (Master/Studio wall) + Interior Doors */}
      <rect x={yToX(26.0)} y={zToY(32.0)} width={0.375 * sY} height={29.5 * sZ} fill="#CBD5E1" stroke="#334155" strokeWidth="1" />
      {/* Doors inside GF & FF Master wall + TF Studio Sliding Glass */}
      <rect x={yToX(25.98)} y={zToY(9.5)} width={0.42 * sY} height={7.0 * sZ} fill="#92400E" stroke="#451A03" strokeWidth="1" />
      <rect x={yToX(25.98)} y={zToY(19.5)} width={0.42 * sY} height={7.0 * sZ} fill="#92400E" stroke="#451A03" strokeWidth="1" />
      <rect x={yToX(25.98)} y={zToY(29.5)} width={0.42 * sY} height={7.0 * sZ} fill="#7DD3FC" stroke="#0284C7" strokeWidth="1" />

      {/* OHT Tanks & Screen read from GEOMETRY_REV_G.oht */}
      {GEOMETRY_REV_G.oht.tanks.map((tank) => (
        <rect
          key={tank.id}
          x={yToX(tank.cy_ft - tank.diameter_ft / 2)}
          y={zToY(31.5 + tank.height_ft)}
          width={tank.diameter_ft * sY}
          height={tank.height_ft * sZ}
          fill="#1E293B"
          rx="4"
        />
      ))}
      <rect
        x={yToX(GEOMETRY_REV_G.oht.mumty_roof_bounds_ft.y_min + 0.15)}
        y={zToY(36.5)}
        width={(GEOMETRY_REV_G.oht.mumty_roof_bounds_ft.y_max - 0.3) * sY}
        height={5.5 * sZ}
        fill="none"
        stroke="#1E293B"
        strokeWidth="1.5"
        strokeDasharray="4 2"
      />
      <rect x={yToX(15.25)} y={zToY(26.0)} width={11.125 * sY} height={3.5 * sZ} fill="#BAE6FD" fillOpacity="0.45" stroke="#0284C7" strokeWidth="1.2" />

      {/* 2-Flight Stair Risers & Handrails */}
      {[2.5, 12.5].map((zBase) => (
        <g key={zBase}>
          <g stroke="#0F172A" strokeWidth="1.2" fill="#E7E2D6">
            <rect x={yToX(0.75)} y={zToY(zBase + 5.0)} width={2.75 * sY} height={0.45 * sZ} />
            {Array.from({ length: 9 }).map((_, idx) => (
              <rect
                key={idx}
                x={yToX(3.5 + idx * 0.8333)}
                y={zToY(zBase + 5.0 + (idx + 1) * 0.5556)}
                width={0.8333 * sY}
                height={0.5556 * sZ}
              />
            ))}
          </g>
          {/* Stair flight sloped handrail */}
          <line
            x1={yToX(3.5)}
            y1={zToY(zBase + 7.6)}
            x2={yToX(11.0)}
            y2={zToY(zBase + 12.6)}
            stroke="#334155"
            strokeWidth="2"
          />
        </g>
      ))}

      <g textAnchor="middle" fontSize="9.5" fill="#334155" fontWeight="600">
        <text x={yToX(7.3)} y={zToY(27.0)}>STAIR ROOF</text>
        <text x={yToX(7.3)} y={zToY(16.5)}>STAIR (1F → TERRACE)</text>
        <text x={yToX(7.3)} y={zToY(6.5)}>STAIR (GF → 1F)</text>
        <text x={yToX(20.5)} y={zToY(7.0)}>GF LIVING ROOM</text>
        <text x={yToX(32.5)} y={zToY(7.0)}>GF MASTER SUITE</text>
        <text x={yToX(20.5)} y={zToY(17.0)}>1F LIVING ROOM</text>
        <text x={yToX(32.5)} y={zToY(17.0)}>1F BEDROOM</text>
        <text x={yToX(20.5)} y={zToY(24.5)}>OPEN TERRACE</text>
        <text x={yToX(32.5)} y={zToY(27.5)}>ROOF STUDIO</text>
      </g>

      <line x1={yToX(0)} y1={gz + 40} x2={yToX(40)} y2={gz + 40} stroke="#0F172A" strokeWidth="1" />
      <text x={yToX(20)} y={gz + 56} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        40′-0″ PLOT LENGTH (STRUCTURE TBD · COLUMN LAYOUT PENDING ENGINEER · NORTH → SOUTH)
      </text>
    </svg>
  );
}

/**
 * SECTION B-B (East-West through Stair at y = 7'-4½")
 */
export function SectionBBSvg({
  svgRef,
  carOption = 'brezza',
}: {
  svgRef?: React.Ref<SVGSVGElement>;
  carOption?: CarOption;
}) {
  const sX = 18;
  const sZ = 12.5;
  const bx = 290;
  const gz = 590;
  const xToPx = (xFt: number) => bx + xFt * sX;
  const zToY = (zFt: number) => gz - zFt * sZ;
  const levels = [
    { z: 0, label: 'GROUND LEVEL ±0′-0″' },
    { z: 2.5, label: 'PLINTH +2′-6″' },
    { z: 12.5, label: 'FIRST FLOOR +12′-6″' },
    { z: 22.5, label: 'TERRACE +22′-6″' },
    { z: 26.0, label: 'PARAPET +26′-0″' },
    { z: 31.0, label: 'STAIR ROOF +31′-0″' },
    { z: 36.5, label: 'WATER TANK +36′-6″' },
  ];
  const carLabel =
    carOption === 'thar'
      ? 'MAHINDRA THAR BAY'
      : carOption === 'swift'
        ? 'MARUTI SWIFT BAY'
        : carOption === 'none'
          ? 'OPEN CAR BAY'
          : 'MARUTI BREZZA BAY';

  return (
    <svg ref={svgRef} viewBox="0 0 980 690" className="w-full max-w-[980px] mx-auto block font-sans" xmlns="http://www.w3.org/2000/svg">
      <text x={32} y={34} fontSize="18" fontWeight="700" fill="#0F172A">
        FRONT SLICE B–B (LEFT-TO-RIGHT THROUGH STAIR &amp; CAR BAY)
      </text>
      <text x={32} y={54} fontSize="11" fill="#475569">
        10′-0″ West Lane · Staircase Tower · Car Parking / Guest Suite · Neighbor Boundary Wall on East
      </text>

      {levels.map((lv) => (
        <g key={lv.label}>
          <line x1={xToPx(-11)} y1={zToY(lv.z)} x2={xToPx(27)} y2={zToY(lv.z)} stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 4" />
          <text x={xToPx(-11.5)} y={zToY(lv.z) + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="#334155" fontFamily="IBM Plex Mono, monospace">
            {lv.label}
          </text>
        </g>
      ))}
      <rect x={xToPx(-10)} y={gz} width={10 * sX} height={10} fill="#94A3B8" fillOpacity="0.45" />
      <text x={xToPx(-5)} y={gz + 24} textAnchor="middle" fontSize="10" fill="#475569">WEST LANE (10′-0″)</text>
      <line x1={xToPx(-12)} y1={gz} x2={xToPx(28)} y2={gz} stroke="#0F172A" strokeWidth="2.5" />

      {/* Warm Interior Backdrops (8'-10" Stair Well + 9'-5" Car Bay) */}
      <rect x={xToPx(0.75)} y={zToY(30.5)} width={(STAIR_WELL_FT - 1.5) * sX} height={28.0 * sZ} fill="#F1EFEA" />
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(12.0)} width={(24.25 - STAIR_WELL_FT) * sX} height={9.5 * sZ} fill="#F3F4F6" />
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(22.0)} width={(20.5 - STAIR_WELL_FT) * sX} height={9.5 * sZ} fill="#EDF5ED" />
      <rect x={xToPx(20.5)} y={zToY(22.0)} width={3.75 * sX} height={9.5 * sZ} fill="#E7F3F8" />

      {/* Car Silhouette inside 9'-5" Parking Bay (shifted East per JSON parked_car leaving 3'-5.5" West walkway) */}
      {carOption !== 'none' && (
        <g opacity="0.82">
          <rect
            x={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft - 2.9)}
            y={zToY(carOption === 'thar' ? 8.3 : 7.5)}
            width={5.8 * sX}
            height={(carOption === 'thar' ? 5.6 : 4.8) * sZ}
            rx="10"
            fill={carOption === 'thar' ? '#334155' : carOption === 'swift' ? '#B91C1C' : '#64748B'}
          />
          <rect x={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft - 2.4)} y={zToY(carOption === 'thar' ? 7.9 : 7.0)} width={4.8 * sX} height={1.8 * sZ} rx="5" fill="#BAE6FD" />
          <circle cx={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft - 2.1)} cy={zToY(3.1)} r="5.5" fill="#0F172A" />
          <circle cx={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft + 2.1)} cy={zToY(3.1)} r="5.5" fill="#0F172A" />
        </g>
      )}

      {/* Structural Slabs */}
      <rect x={xToPx(0)} y={zToY(2.5)} width={25 * sX} height={2.5 * sZ} fill="#57534E" fillOpacity="0.35" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(12.5)} width={(25 - STAIR_WELL_FT) * sX} height={0.5 * sZ} fill="#1E293B" />
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(22.5)} width={(25 - STAIR_WELL_FT) * sX} height={0.5 * sZ} fill="#1E293B" />
      <rect x={xToPx(0)} y={zToY(31.0)} width={STAIR_WELL_FT * sX} height={0.5 * sZ} fill="#1E293B" />

      {/* Outer Cut Walls & 9" East Stair Wall (x = 8.08..8.833) */}
      <rect x={xToPx(0)} y={zToY(31.0)} width={0.75 * sX} height={31.0 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={xToPx(24.25)} y={zToY(26.0)} width={0.75 * sX} height={26.0 * sZ} fill="#0F172A" />
      <rect x={xToPx(STAIR_WELL_FT - 0.75)} y={zToY(31.0)} width={0.75 * sX} height={31.0 * sZ} fill="#CBD5E1" stroke="#0F172A" strokeWidth="1" />
      {/* Partition wall between Guest Bedroom & Guest Bath (x=20.5) + FF Door Cutaway */}
      <rect x={xToPx(20.3)} y={zToY(22.0)} width={0.375 * sX} height={9.5 * sZ} fill="#CBD5E1" stroke="#334155" strokeWidth="1" />
      <rect x={xToPx(20.28)} y={zToY(19.5)} width={0.42 * sX} height={7.0 * sZ} fill="#92400E" stroke="#451A03" strokeWidth="1" />

      {/* OHT Tanks & Terrace Parapet Glass */}
      {(() => {
        const tank0 = GEOMETRY_REV_G.oht.tanks[0];
        const dia = GEOMETRY_REV_G.oht.diameter_ft;
        const ht = GEOMETRY_REV_G.oht.height_ft;
        const cx = tank0?.cx_ft ?? STAIR_WELL_FT / 2;
        return (
          <rect
            x={xToPx(cx - dia / 2)}
            y={zToY(31.5 + ht)}
            width={dia * sX}
            height={ht * sZ}
            fill="#1E293B"
            rx="4"
          />
        );
      })()}
      <rect x={xToPx(0.2)} y={zToY(36.5)} width={(STAIR_WELL_FT - 0.4) * sX} height={5.5 * sZ} fill="none" stroke="#1E293B" strokeWidth="1.5" strokeDasharray="4 2" />
      <rect x={xToPx(STAIR_WELL_FT)} y={zToY(26.0)} width={(24.25 - STAIR_WELL_FT) * sX} height={3.5 * sZ} fill="#BAE6FD" fillOpacity="0.45" stroke="#0284C7" strokeWidth="1.2" />

      {/* Stair 4" Center Gap & Two 3'-6" Clear Flights */}
      {[2.5, 12.5].map((zBase) => (
        <g key={`secb_st_${zBase}`}>
          <rect x={xToPx(4.25)} y={zToY(zBase + 10.0)} width={0.333 * sX} height={10.0 * sZ} fill="#CBD5E1" stroke="#475569" strokeWidth="0.8" />
          <rect x={xToPx(0.75)} y={zToY(zBase + 5.0)} width={(STAIR_WELL_FT - 1.5) * sX} height={0.45 * sZ} fill="#E7E2D6" stroke="#334155" strokeWidth="1" />
        </g>
      ))}

      <g textAnchor="middle" fontSize="9.5" fill="#334155" fontWeight="600">
        <text x={xToPx(STAIR_WELL_FT / 2)} y={zToY(26.8)}>STAIR ROOF (8′-10″)</text>
        <text x={xToPx(STAIR_WELL_FT / 2)} y={zToY(17.5)}>1F STAIRS</text>
        <text x={xToPx(STAIR_WELL_FT / 2)} y={zToY(7.5)}>GF STAIRS</text>
        <text x={xToPx(GEOMETRY_REV_G.vehicles.parked_car.cx_ft)} y={zToY(9.2)}>{carLabel}</text>
        <text x={xToPx(22.0)} y={zToY(10.5)}>BATH / BIKE BAY</text>
        <text x={xToPx(14.5)} y={zToY(17.5)}>GUEST BEDROOM</text>
        <text x={xToPx(22.5)} y={zToY(17.5)}>GUEST BATH</text>
        <text x={xToPx(16.5)} y={zToY(24.0)}>OPEN TERRACE</text>
      </g>

      <line x1={xToPx(0)} y1={gz + 40} x2={xToPx(25)} y2={gz + 40} stroke="#0F172A" strokeWidth="1" />
      <text x={xToPx(12.5)} y={gz + 56} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        25′-0″ PLOT WIDTH (STRUCTURE TBD · 8′-10″ STAIR WELL + 9′-5″ CAR BAY · WEST → EAST)
      </text>
    </svg>
  );
}

