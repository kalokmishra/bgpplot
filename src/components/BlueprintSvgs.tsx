import React from 'react';
import {
  FloorSpec,
  GEOMETRY_REV_G,
  ROOM_TINTS,
  RoomSpec,
  formatLxB,
} from '../data/geometry_rev_g';
import { SolarState, getCompassDirectionLabel, getFriendlySunHeightLabel } from '../engine/solarSimulation';
import { CarOption } from '../three/furniture';

export function getRoomFill(room: RoomSpec): string {
  if (room.id.includes('kit') || room.id.includes('bar')) return '#F8D3BC';
  return ROOM_TINTS[room.kind] ?? '#FFFFFF';
}

export interface FloorPlanSvgProps {
  floor: FloorSpec;
  showResidual?: boolean;
  showColumns?: boolean;
  showSectionLines?: boolean;
  carOption?: CarOption;
  svgRef?: React.Ref<SVGSVGElement>;
}

/**
 * To-Scale 2D Architectural Floor Plan (1/8" = 1'-0" schematic vector)
 * - All room, gate, and clearance dimensions strictly in L × B format
 * - All room/gate/opening dimensions strictly INSIDE the 25'-0" × 40'-0" outer boundary
 */
export function FloorPlanSvg({
  floor,
  showResidual = true,
  showColumns = false,
  showSectionLines = true,
  carOption = 'brezza',
  svgRef,
}: FloorPlanSvgProps) {
  const S = 16; // 1 ft = 16 px (25 ft = 400 px, 40 ft = 640 px)
  const ox = 160;
  const oy = 110;
  const plotW = 25 * S;
  const plotH = 40 * S;
  const sumSqft = floor.rooms.reduce((s, r) => s + r.w_ft * r.h_ft, 0);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 980 850"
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
        <pattern id="pergolaHatch" width="10" height="10" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="10" y2="0" stroke="#B45309" strokeWidth="1.8" strokeOpacity="0.45" />
        </pattern>
      </defs>

      {/* Header */}
      <text x={32} y={34} fontSize="18" fontWeight="700" fill="#0F172A">
        {floor.label.toUpperCase()} PLAN — {floor.level}
      </text>
      <text x={32} y={54} fontSize="11" fill="#475569">
        Plot: 25′-0″ × 40′-0″ · Every Room Size Shown Inside Walls (Length × Width) · Floor Area:{' '}
        {sumSqft.toFixed(1)} sq ft{floor.key === 'ff' ? ' (+6.0 wall = 1000.0 sq ft)' : ''}
      </text>

      {/* North Arrow (-Y = UP) */}
      <g transform="translate(885, 56)">
        <circle cx="0" cy="0" r="22" fill="none" stroke="#0F172A" strokeWidth="1.5" />
        <polygon points="0,-16 -6,5 0,1 6,5" fill="#0F172A" />
        <text x="0" y="-27" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">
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
      <text x={ox + plotW / 2} y={oy - 20} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#475569">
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
        const fill = r.kind === 'residual' ? 'url(#hatchResidual)' : getRoomFill(r);
        const isSmall = rw < 72 || rh < 44;

        return (
          <g key={r.id}>
            <rect
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              fill={fill}
              stroke="#334155"
              strokeWidth={r.kind === 'residual' ? 0.65 : 1.25}
            />

            {/* Stair treads & OHT circles */}
            {r.kind === 'stair' && (
              <g stroke="#64748B" strokeWidth="0.9">
                {Array.from({ length: 9 }).map((_, idx) => {
                  const ty = ry + 3.5 * S + idx * (0.8333 * S);
                  return (
                    <g key={idx}>
                      <line x1={rx + 4} y1={ty} x2={rx + rw / 2 - 2} y2={ty} />
                      <line x1={rx + rw / 2 + 2} y1={ty} x2={rx + rw - 4} y2={ty} />
                    </g>
                  );
                })}
                <line x1={rx + rw / 2} y1={ry + 3.5 * S} x2={rx + rw / 2} y2={ry + 11 * S} strokeWidth="1.5" stroke="#0F172A" />
                {r.id === 't_mumty' && (
                  <g fill="none" stroke="#0369A1" strokeWidth="1.2" strokeDasharray="3 2">
                    <circle cx={rx + rw / 2} cy={ry + 4.0 * S} r={2.2 * S} />
                    <circle cx={rx + rw / 2} cy={ry + 10.0 * S} r={2.2 * S} />
                    <text x={rx + rw / 2} y={ry + 4.2 * S} textAnchor="middle" fontSize="7.5" fill="#0369A1" fontWeight="600" stroke="none">
                      TANK 1,000 L
                    </text>
                    <text x={rx + rw / 2} y={ry + 10.2 * S} textAnchor="middle" fontSize="7.5" fill="#0369A1" fontWeight="600" stroke="none">
                      TANK 1,000 L
                    </text>
                  </g>
                )}
              </g>
            )}

            {/* Selectable Car Silhouette (Brezza / Thar / Swift / Empty) */}
            {r.id === 'g_car' && (
              <g opacity="0.72">
                {carOption === 'brezza' && (
                  <>
                    <rect x={rx + rw / 2 - 2.95 * S} y={ry + 1.4 * S} width={5.9 * S} height={12.3 * S} rx="12" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
                    <rect x={rx + rw / 2 - 2.3 * S} y={ry + 4.1 * S} width={4.6 * S} height={6.4 * S} rx="6" fill="#94A3B8" />
                    <text x={rx + rw / 2} y={ry + 13.8 * S} textAnchor="middle" fontSize="7" fontWeight="700" fill="#1E293B">
                      BREZZA (13′-1″ × 5′-11″)
                    </text>
                  </>
                )}
                {carOption === 'thar' && (
                  <>
                    {/* Boxy 4x4 Thar silhouette + rear spare tire */}
                    <rect x={rx + rw / 2 - 3.0 * S} y={ry + 1.4 * S} width={6.0 * S} height={11.8 * S} rx="6" fill="#57534E" fillOpacity="0.65" stroke="#1C1917" strokeWidth="1.4" />
                    <rect x={rx + rw / 2 - 2.5 * S} y={ry + 4.3 * S} width={5.0 * S} height={6.8 * S} rx="3" fill="#292524" fillOpacity="0.75" />
                    <rect x={rx + rw / 2 - 0.9 * S} y={ry + 13.2 * S} width={1.8 * S} height={0.7 * S} rx="2" fill="#1C1917" />
                    <text x={rx + rw / 2} y={ry + 14.4 * S} textAnchor="middle" fontSize="7" fontWeight="700" fill="#1C1917">
                      THAR (13′-1″ × 6′-0″)
                    </text>
                  </>
                )}
                {carOption === 'swift' && (
                  <>
                    <rect x={rx + rw / 2 - 2.84 * S} y={ry + 1.6 * S} width={5.68 * S} height={11.9 * S} rx="14" fill="#FECACA" stroke="#B91C1C" strokeWidth="1.3" />
                    <rect x={rx + rw / 2 - 2.2 * S} y={ry + 4.2 * S} width={4.4 * S} height={6.0 * S} rx="7" fill="#FCA5A5" stroke="#991B1B" strokeWidth="0.8" />
                    <text x={rx + rw / 2} y={ry + 14.1 * S} textAnchor="middle" fontSize="7" fontWeight="700" fill="#991B1B">
                      SWIFT (12′-8″ × 5′-8″)
                    </text>
                  </>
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
                  CAR GATE 10′-4½″
                </text>
              </g>
            )}

            {/* Bullet + Activa Silhouettes */}
            {r.id === 'g_bike' && (
              <g opacity="0.6">
                <rect x={rx + 12} y={ry + 1.8 * S} width={2.2 * S} height={5.2 * S} rx="6" fill="#94A3B8" stroke="#334155" />
                <rect x={rx + rw - 12 - 2.0 * S} y={ry + 2.1 * S} width={2.0 * S} height={4.6 * S} rx="6" fill="#CBD5E1" stroke="#334155" />
                <text x={rx + rw / 2} y={ry + 14} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#0369A1">
                  BIKE GATE 5′-0″
                </text>
              </g>
            )}

            {/* Beds (King / Queen) + Nightstands + Wardrobes */}
            {(r.id === 'g_master' || r.id === 'f_bed' || r.id === 't_studio') && (
              <g opacity="0.72">
                {/* 2'-0" wardrobe along north edge */}
                <rect x={rx + 6} y={ry + 4} width={6.2 * S} height={1.9 * S} fill="#B45309" fillOpacity="0.28" stroke="#78350F" />
                {/* Bed along south edge */}
                <rect x={rx + rw / 2 - 2.8 * S} y={ry + rh - 6.8 * S} width={5.6 * S} height={6.2 * S} rx="3" fill="#FFFFFF" stroke="#166534" strokeWidth="1.2" />
                <rect x={rx + rw / 2 - 4.4 * S} y={ry + rh - 1.7 * S} width={1.4 * S} height={1.4 * S} fill="#B45309" fillOpacity="0.3" stroke="#78350F" />
                <rect x={rx + rw / 2 + 3.0 * S} y={ry + rh - 1.7 * S} width={1.4 * S} height={1.4 * S} fill="#B45309" fillOpacity="0.3" stroke="#78350F" />
              </g>
            )}

            {r.id === 'f_guest' && (
              <g opacity="0.72">
                <rect x={rx + 6} y={ry + 2.4 * S} width={6.4 * S} height={5.8 * S} rx="3" fill="#FFFFFF" stroke="#166534" strokeWidth="1.2" />
                {/* Guest Almirah along south solid wall */}
                <rect x={rx + 8} y={ry + rh - 2.0 * S - 2} width={7.8 * S} height={2.0 * S} fill="#B45309" fillOpacity="0.28" stroke="#78350F" />
              </g>
            )}

            {r.id === 'g_bed1' && (
              <g opacity="0.72">
                <rect x={rx + rw - 6.4 * S} y={ry + 1.1 * S} width={6.0 * S} height={4.9 * S} rx="3" fill="#FFFFFF" stroke="#166534" strokeWidth="1.2" />
                <rect x={rx + 2.2 * S} y={ry + rh - 1.9 * S} width={5.5 * S} height={1.8 * S} fill="#B45309" fillOpacity="0.28" stroke="#78350F" />
              </g>
            )}

            {/* Living / Dining furniture */}
            {(r.id === 'g_liv' || r.id === 'f_tliv') && (
              <g opacity="0.65">
                <rect x={rx + 10} y={ry + rh - 2.6 * S} width={5.8 * S} height={2.2 * S} rx="4" fill="#E7E5E4" stroke="#57534E" />
                <rect x={rx + rw - 4.8 * S} y={ry + rh * 0.38} width={3.8 * S} height={2.6 * S} rx="2" fill="#B45309" fillOpacity="0.3" stroke="#78350F" />
                {r.id === 'g_liv' && (
                  <text x={rx + 4} y={ry + 13} fontSize="7.5" fontWeight="700" fill="#0369A1">
                    WEST ENTRY 3′-0″
                  </text>
                )}
              </g>
            )}

            {/* Kitchens & Pergola Bar */}
            {(r.id === 'g_kit' || r.id === 'f_kit' || r.id === 't_bar') && (
              <g opacity="0.68">
                {r.id === 't_bar' && (
                  <rect x={rx} y={ry} width={rw} height={rh} fill="url(#pergolaHatch)" />
                )}
                <path
                  d={`M ${rx + rw - 2 * S} ${ry + 4} L ${rx + rw - 2} ${ry + 4} L ${rx + rw - 2} ${ry + rh - 2} L ${rx + 8} ${ry + rh - 2} L ${rx + 8} ${ry + rh - 2 * S} L ${rx + rw - 2 * S} ${ry + rh - 2 * S} Z`}
                  fill="#E5E7EB"
                  stroke="#475569"
                />
              </g>
            )}

            {/* Bathrooms WC + Basin */}
            {r.kind === 'wet' && !r.id.includes('kit') && !r.id.includes('bar') && (
              <g opacity="0.65" fill="#FFFFFF" stroke="#475569">
                <rect x={rx + 6} y={ry + 6} width={1.3 * S} height={2.0 * S} rx="4" />
                <circle cx={rx + rw - 1.1 * S} cy={ry + 1.2 * S} r={0.6 * S} />
              </g>
            )}

            {/* OTS Shaft Cross + Washing Machine */}
            {r.kind === 'vent' && (
              <g stroke="#0369A1" strokeWidth="1" strokeDasharray="3 3">
                <line x1={rx} y1={ry} x2={rx + rw} y2={ry + rh} />
                <line x1={rx + rw} y1={ry} x2={rx} y2={ry + rh} />
              </g>
            )}

            {/* Room Labels strictly in L × B format inside the room */}
            {r.kind !== 'residual' ? (
              <g textAnchor="middle">
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 - (isSmall ? 3 : 8)}
                  fontSize={isSmall ? '7.5' : '9.5'}
                  fontWeight="700"
                  fill="#0F172A"
                >
                  {r.name.replace(/ \(.*\)/, '')}
                </text>
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + (isSmall ? 7 : 5)}
                  fontSize={isSmall ? '7' : '8.5'}
                  fill="#1E293B"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {formatLxB(r.w_ft, r.h_ft)}
                </text>
                {!isSmall && (
                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2 + 17}
                    fontSize="8"
                    fill="#475569"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {(r.w_ft * r.h_ft).toFixed(0)} sq ft
                  </text>
                )}
              </g>
            ) : (
              rw > 20 &&
              rh > 14 && (
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + 3}
                  textAnchor="middle"
                  fontSize="7"
                  fill="#64748B"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Niche
                </text>
              )
            )}
          </g>
        );
      })}

      {/* Outer 9" Boundary Wall */}
      <rect x={ox} y={oy} width={plotW} height={plotH} fill="none" stroke="#0F172A" strokeWidth="4.5" />

      {/* Ground Floor Gate Indicators strictly inside outer boundary */}
      {floor.key === 'gf' && (
        <g>
          <line x1={ox + 7.4 * S} y1={oy + 2} x2={ox + 17.6 * S} y2={oy + 2} stroke="#0284C7" strokeWidth="5" />
          <line x1={ox + 19.0 * S} y1={oy + 2} x2={ox + 24.5 * S} y2={oy + 2} stroke="#0284C7" strokeWidth="5" />
          <line x1={ox + 2} y1={oy + 11.75 * S} x2={ox + 2} y2={oy + 14.75 * S} stroke="#0284C7" strokeWidth="5" />
          <text x={ox + 10} y={oy + 13.5 * S} fontSize="7" fontWeight="700" fill="#0369A1">
            STAIR GATE 3′-0″
          </text>
          <line x1={ox + 2} y1={oy + 16.75 * S} x2={ox + 2} y2={oy + 19.5 * S} stroke="#0284C7" strokeWidth="5" />
        </g>
      )}

      {/* First Floor Solid Separation Wall */}
      {floor.key === 'ff' && (
        <g>
          <rect
            x={ox + 7 * S}
            y={oy + 15.25 * S - 6}
            width={18 * S}
            height={12}
            fill="url(#hatchWall)"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <rect x={ox + 11.0 * S} y={oy + 15.25 * S - 8} width={164} height={16} fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.8" />
          <text x={ox + 16.1 * S} y={oy + 15.25 * S + 3.5} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#991B1B">
            9″ SOLID WALL — NO DOOR
          </text>
        </g>
      )}

      {/* Terrace Skylight Curb */}
      {floor.key === 'tf' && (
        <g>
          <rect
            x={ox + GEOMETRY_REV_G.skylight_tf.x * S}
            y={oy + GEOMETRY_REV_G.skylight_tf.y * S}
            width={GEOMETRY_REV_G.skylight_tf.w * S}
            height={GEOMETRY_REV_G.skylight_tf.h * S}
            fill="#BAE6FD"
            fillOpacity="0.6"
            stroke="#0284C7"
            strokeWidth="2"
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

      {/* TODO_STRUCTURE Column Grid */}
      {showColumns &&
        [0.375, 7.0, 18.25, 24.625].map((cx) =>
          [0.375, 14.75, 26.375, 39.625].map((cy) => (
            <rect
              key={`${cx}_${cy}`}
              x={ox + cx * S - 6}
              y={oy + cy * S - 6}
              width={12}
              height={12}
              fill="#F59E0B"
              fillOpacity="0.35"
              stroke="#B45309"
              strokeWidth="1.5"
            />
          )),
        )}

      {/* Section Cut Lines */}
      {showSectionLines && (
        <g>
          <line x1={ox + 5.25 * S} y1={oy - 14} x2={ox + 5.25 * S} y2={oy + plotH + 34} stroke="#DC2626" strokeWidth="1.4" strokeDasharray="10 4 2 4" />
          <circle cx={ox + 5.25 * S} cy={oy - 14} r="9" fill="#DC2626" />
          <text x={ox + 5.25 * S} y={oy - 10.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">A</text>
          <circle cx={ox + 5.25 * S} cy={oy + plotH + 34} r="9" fill="#DC2626" />
          <text x={ox + 5.25 * S} y={oy + plotH + 37.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">A</text>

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

      {/* Architectural Key */}
      <g transform="translate(648, 120)">
        <rect x="0" y="0" width="296" height="292" fill="#F8FAFC" stroke="#E2E8F0" rx="8" />
        <text x="16" y="26" fontSize="12" fontWeight="700" fill="#0F172A">
          Room Color Guide
        </text>
        {(
          [
            ['#FBEFD2', 'Living / Dining'],
            ['#DDEFD9', 'Bedrooms / Studio'],
            ['#CFE6F0', 'Bathrooms'],
            ['#F8D3BC', 'Kitchen / Roof Bar'],
            ['#E9E3F3', 'Store / Wardrobe'],
            ['#F3E2C7', 'Balcony'],
            ['#E7E2D6', 'Staircase'],
            ['#E5E7EB', 'Car & Bike Parking'],
            ['#BFE3F2', 'Air & Washing Shaft'],
            ['#FCD9A8', 'Pooja Space (North-East)'],
          ] as const
        ).map(([hex, label], i) => (
          <g key={label} transform={`translate(16, ${44 + i * 24})`}>
            <rect x="0" y="0" width="16" height="14" fill={hex} stroke="#475569" strokeWidth="0.8" />
            <text x="26" y="11" fontSize="11" fill="#334155">
              {label}
            </text>
          </g>
        ))}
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
}: {
  svgRef?: React.Ref<SVGSVGElement>;
  solar?: SolarState;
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
  // Overhang drop in ft & horizontal shift in screen px for 2 ft (24") chajja
  const dropFt = hasNorthSun ? Math.min(10, (2.0 * Math.max(0.04, dz)) / nFactor) : 0;
  const shiftPx = hasNorthSun ? (2.0 * dx) / nFactor * sX : 0;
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
        fillOpacity="0.28"
      />
    );
  };

  return (
    <svg ref={svgRef} viewBox="0 0 980 710" className="w-full max-w-[980px] mx-auto block font-sans" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="sunArrowN" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto">
          <polygon points="0 0, 7 3.5, 0 7" fill="#D97706" />
        </marker>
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

      {/* Ground Line */}
      <line x1={bx - 60} y1={gz} x2={bx + 25 * sX + 60} y2={gz} stroke="#0F172A" strokeWidth="2.5" />

      {/* Background South Hall peeking above Terrace (+32'-6") */}
      <rect x={xToPx(25)} y={zToY(32.5)} width={18 * sX} height={6.5 * sZ} fill="#EFE9DE" stroke="#64748B" strokeWidth="1" />

      {/* Main Facade Volume (x = 7..25, East-Left to Center) */}
      <rect x={xToPx(25)} y={zToY(22.5)} width={18 * sX} height={22.5 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.5" />
      {/* Plinth Stone Cladding (0..2.5 ft) */}
      <rect x={xToPx(25)} y={zToY(2.5)} width={18 * sX} height={2.5 * sZ} fill="#44403C" stroke="#0F172A" strokeWidth="1" />

      {/* Ground Floor Car & 2W Bays (recessed shadow) + Gates */}
      <rect x={xToPx(17.6)} y={zToY(12.0)} width={10.2 * sX} height={9.5 * sZ} fill="#CBD5E1" stroke="#334155" />
      <rect x={xToPx(24.5)} y={zToY(12.0)} width={5.5 * sX} height={9.5 * sZ} fill="#CBD5E1" stroke="#334155" />
      {/* MS Slatted Car Gate (x=7.4..17.6) & 2W Gate (x=19.0..24.5) */}
      <rect x={xToPx(17.6)} y={zToY(5.65)} width={10.2 * sX} height={5.5 * sZ} fill="#475569" fillOpacity="0.82" stroke="#1E293B" strokeWidth="1.5" />
      <rect x={xToPx(24.5)} y={zToY(5.65)} width={5.5 * sX} height={5.5 * sZ} fill="#475569" fillOpacity="0.82" stroke="#1E293B" strokeWidth="1.5" />
      <text x={xToPx(12.5)} y={zToY(2.8)} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">CAR GATE (10′-4½″)</text>
      <text x={xToPx(21.75)} y={zToY(2.8)} textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF">BIKE GATE (5′-0″)</text>
      {/* Chajja above Car Gate */}
      <rect x={xToPx(24.8)} y={zToY(9.1)} width={17.7 * sX} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(7.1, 24.8, 8.6, 6.5)}

      {/* First Floor: North Balcony (x=7..18.25) + AC Louver Nook (x=18.25..22.75) */}
      <rect x={xToPx(18.25)} y={zToY(21.5)} width={11.25 * sX} height={9.0 * sZ} fill="#E7E2D6" stroke="#334155" />
      {/* SD1 Sliding Door in North Balcony */}
      <rect x={xToPx(15.5)} y={zToY(19.5)} width={6.0 * sX} height={7.0 * sZ} fill="#93C5FD" fillOpacity="0.55" stroke="#1E293B" strokeWidth="2" />
      {/* Frameless Glass Railing */}
      <rect x={xToPx(18.2)} y={zToY(16.0)} width={11.15 * sX} height={3.5 * sZ} fill="#BAE6FD" fillOpacity="0.55" stroke="#0284C7" strokeWidth="1.2" />
      {/* WPC Louver Screen over AC Nook (x=18.4..22.6) */}
      <g>
        {Array.from({ length: 12 }).map((_, idx) => (
          <rect key={idx} x={xToPx(22.5) + idx * 7} y={zToY(21.5)} width={3} height={9.0 * sZ} fill="#B7791F" />
        ))}
      </g>
      <rect x={xToPx(18.4)} y={zToY(22.0)} width={11.4 * sX} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(7.0, 18.4, 21.5, 9.0)}

      {/* Open North Terrace Glass Parapet (+26'-0") */}
      <rect x={xToPx(24.3)} y={zToY(23.7)} width={17.3 * sX} height={1.2 * sZ} fill="#F7F1E6" stroke="#334155" />
      <rect x={xToPx(24.3)} y={zToY(26.0)} width={17.3 * sX} height={2.3 * sZ} fill="#BAE6FD" fillOpacity="0.55" stroke="#0284C7" strokeWidth="1.2" />
      <text x={xToPx(16)} y={zToY(27.2)} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0369A1">OPEN NORTH TERRACE (+26′-0″)</text>

      {/* RIGHT SIDE: NW STAIR TOWER (x = 0..7) rising to +31'-0" + OHT (+36'-6") */}
      <rect x={xToPx(7)} y={zToY(31.0)} width={7 * sX} height={31.0 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.8" />
      <rect x={xToPx(7)} y={zToY(2.5)} width={7 * sX} height={2.5 * sZ} fill="#44403C" stroke="#0F172A" strokeWidth="1" />
      {/* GF Stair Window + 24" Chajja */}
      <rect x={xToPx(5.2)} y={zToY(9.0)} width={3.4 * sX} height={5.0 * sZ} fill="#93C5FD" fillOpacity="0.5" stroke="#1E293B" strokeWidth="1.5" />
      <rect x={xToPx(5.5)} y={zToY(9.5)} width={4.0 * sX} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(1.5, 5.5, 9.0, 5.0)}
      {/* Terracotta Jaali Panel (4'-6" × 14'-0", z=12.5..26.5) */}
      <rect x={xToPx(5.8)} y={zToY(26.5)} width={4.6 * sX} height={14.0 * sZ} fill="#9A3412" stroke="#7C2D12" strokeWidth="1.2" />
      {Array.from({ length: 12 }).map((_, r) =>
        Array.from({ length: 5 }).map((__, c) => (
          <circle
            key={`${r}_${c}`}
            cx={xToPx(5.3) + c * 17}
            cy={zToY(25.6) + r * 15}
            r={3.5}
            fill="#FED7AA"
            fillOpacity="0.65"
          />
        )),
      )}
      {/* OHT Tanks & Louvered MS Screen (+31'-0" to +36'-6") */}
      <rect x={xToPx(5.8)} y={zToY(36.5)} width={4.5 * sX} height={4.5 * sZ} fill="#1E293B" rx="3" />
      <rect x={xToPx(6.9)} y={zToY(36.5)} width={6.8 * sX} height={5.5 * sZ} fill="none" stroke="#1E293B" strokeWidth="1.8" />
      {Array.from({ length: 7 }).map((_, idx) => (
        <line key={idx} x1={xToPx(6.9)} y1={zToY(31.5 + idx * 0.7)} x2={xToPx(0.1)} y2={zToY(31.5 + idx * 0.7)} stroke="#1E293B" strokeWidth="1.4" />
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
          <text
            x={xToPx(12.5)}
            y={zToY(38.6)}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#B45309"
          >
            SUN ON FRONT WALL · 2 FT WINDOW SHADE DROPS {dropFt.toFixed(1)} FT DOWN
          </text>
        </g>
      )}

      {/* Callout Annotations */}
      <text x={xToPx(3.5)} y={zToY(37.4)} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">STAIR TOWER + WATER TANKS</text>
      <text x={xToPx(20.5)} y={zToY(22.9)} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#92400E">WOOD LOUVERS</text>

      {/* Bottom Dimension */}
      <line x1={xToPx(25)} y1={gz + 34} x2={xToPx(0)} y2={gz + 34} stroke="#0F172A" strokeWidth="1" />
      <text x={xToPx(12.5)} y={gz + 52} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        25′-0″ FRONT WIDTH (EAST ON LEFT → WEST ON RIGHT)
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
  const shiftPx = hasWestSun ? (-2.0 * dy) / wFactor * sY : 0;

  // Opposite 3-storey neighbour (height ~31 ft across 10 ft West lane) casts lower shade when solar slope dz/(-dx) < 3.1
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
        fillOpacity="0.28"
      />
    );
  };

  return (
    <svg ref={svgRef} viewBox="0 0 980 710" className="w-full max-w-[980px] mx-auto block font-sans" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="sunArrowW" markerWidth="8" markerHeight="8" refX="6" refY="3.5" orient="auto">
          <polygon points="0 0, 7 3.5, 0 7" fill="#D97706" />
        </marker>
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

      {/* LEFT: NW Stair Tower (y = 0..14.75) rising to +31'-0" + OHT (+36'-6") */}
      <rect x={yToPx(0)} y={zToY(31.0)} width={14.75 * sY} height={31.0 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.8" />
      <rect x={yToPx(0)} y={zToY(2.5)} width={11.75 * sY} height={2.5 * sZ} fill="#44403C" stroke="#0F172A" strokeWidth="1" />
      {/* West Terracotta Jaali (y=2.0..6.6, z=12.5..26.5) */}
      <rect x={yToPx(2.0)} y={zToY(26.5)} width={4.6 * sY} height={14.0 * sZ} fill="#9A3412" stroke="#7C2D12" strokeWidth="1.2" />
      {Array.from({ length: 12 }).map((_, r) =>
        Array.from({ length: 4 }).map((__, c) => (
          <circle key={`${r}_${c}`} cx={yToPx(2.5) + c * 16} cy={zToY(25.6) + r * 15} r={3.2} fill="#FED7AA" fillOpacity="0.65" />
        )),
      )}
      {/* West Tenant Stair Gate (y=11.75..14.75) */}
      <rect x={yToPx(11.75)} y={zToY(9.5)} width={3.0 * sY} height={7.0 * sZ} fill="#475569" stroke="#1E293B" strokeWidth="1.5" />
      <text x={yToPx(13.25)} y={zToY(10.2)} textAnchor="middle" fontSize="8" fontWeight="700" fill="#0F172A">WEST TENANT GATE</text>
      {/* OHT Screen & Tanks */}
      <rect x={yToPx(1.8)} y={zToY(36.5)} width={4.5 * sY} height={4.5 * sZ} fill="#1E293B" rx="3" />
      <rect x={yToPx(8.0)} y={zToY(36.5)} width={4.5 * sY} height={4.5 * sZ} fill="#1E293B" rx="3" />
      <rect x={yToPx(0.1)} y={zToY(36.5)} width={14.55 * sY} height={5.5 * sZ} fill="none" stroke="#1E293B" strokeWidth="1.8" />
      {Array.from({ length: 7 }).map((_, idx) => (
        <line key={idx} x1={yToPx(0.1)} y1={zToY(31.5 + idx * 0.7)} x2={yToPx(14.65)} y2={zToY(31.5 + idx * 0.7)} stroke="#1E293B" strokeWidth="1.4" />
      ))}

      {/* CENTER + RIGHT VOLUME (y = 14.75..40.0) */}
      <rect x={yToPx(14.75)} y={zToY(22.5)} width={25.25 * sY} height={22.5 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={yToPx(14.75)} y={zToY(2.5)} width={25.25 * sY} height={2.5 * sZ} fill="#44403C" stroke="#0F172A" strokeWidth="1" />

      {/* Ground Floor Openings: Owner West Entry (y=16.75..19.5), Living W1 (20.5..25.5), Master W2 (28.5..32.5) */}
      <rect x={yToPx(16.75)} y={zToY(9.5)} width={2.75 * sY} height={7.0 * sZ} fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
      <text x={yToPx(18.1)} y={zToY(10.3)} textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#78350F">OWNER ENTRY</text>
      <rect x={yToPx(20.5)} y={zToY(10.0)} width={5.0 * sY} height={4.5 * sZ} fill="#93C5FD" fillOpacity="0.55" stroke="#1E293B" strokeWidth="1.5" />
      <rect x={yToPx(20.2)} y={zToY(10.5)} width={5.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(20.2, 25.8, 10.0, 4.5)}
      <rect x={yToPx(28.5)} y={zToY(11.5)} width={4.0 * sY} height={2.5 * sZ} fill="#93C5FD" fillOpacity="0.55" stroke="#1E293B" strokeWidth="1.5" />
      <rect x={yToPx(28.2)} y={zToY(12.0)} width={4.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(28.2, 32.8, 11.5, 2.5)}

      {/* First Floor: Recessed West Balcony (y=17.25..26.25) with WPC Louvers + Glass Rail + Bedroom W2 */}
      <rect x={yToPx(17.25)} y={zToY(22.0)} width={9.0 * sY} height={9.5 * sZ} fill="#E7E2D6" stroke="#334155" />
      <rect x={yToPx(18.75)} y={zToY(19.5)} width={6.0 * sY} height={7.0 * sZ} fill="#93C5FD" fillOpacity="0.5" stroke="#1E293B" strokeWidth="1.5" />
      {renderChajjaShadow(17.25, 26.25, 22.0, 9.5, balconyDropFt)}
      <rect x={yToPx(19.3)} y={zToY(16.0)} width={5.0 * sY} height={3.5 * sZ} fill="#BAE6FD" fillOpacity="0.55" stroke="#0284C7" strokeWidth="1.2" />
      <g>
        {Array.from({ length: 5 }).map((_, idx) => (
          <React.Fragment key={idx}>
            <rect x={yToPx(17.35) + idx * 6} y={zToY(22.0)} width={2.5} height={9.5 * sZ} fill="#B7791F" />
            <rect x={yToPx(24.3) + idx * 6} y={zToY(22.0)} width={2.5} height={9.5 * sZ} fill="#B7791F" />
          </React.Fragment>
        ))}
      </g>
      <text x={yToPx(21.75)} y={zToY(20.6)} textAnchor="middle" fontSize="8" fontWeight="700" fill="#0F172A">1BHK WEST BALCONY (9′-0″)</text>

      {/* FF SW Bedroom W2 + Chajja */}
      <rect x={yToPx(28.5)} y={zToY(21.5)} width={4.0 * sY} height={2.5 * sZ} fill="#93C5FD" fillOpacity="0.55" stroke="#1E293B" strokeWidth="1.5" />
      <rect x={yToPx(28.2)} y={zToY(22.0)} width={4.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(28.2, 32.8, 21.5, 2.5)}

      {/* Terrace Open West Parapet (y=14.75..26.375) */}
      <rect x={yToPx(14.75)} y={zToY(23.7)} width={11.625 * sY} height={1.2 * sZ} fill="#F7F1E6" stroke="#334155" />
      <rect x={yToPx(14.75)} y={zToY(26.0)} width={11.625 * sY} height={2.3 * sZ} fill="#BAE6FD" fillOpacity="0.55" stroke="#0284C7" strokeWidth="1.2" />

      {/* RIGHT: South Terrace Hall / Studio (y=26.375..40, z=22.5..32.5) */}
      <rect x={yToPx(26.375)} y={zToY(32.5)} width={13.625 * sY} height={10.0 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.6" />
      <rect x={yToPx(28.5)} y={zToY(31.5)} width={4.0 * sY} height={2.5 * sZ} fill="#93C5FD" fillOpacity="0.55" stroke="#1E293B" strokeWidth="1.5" />
      <rect x={yToPx(28.2)} y={zToY(32.0)} width={4.6 * sY} height={0.5 * sZ} fill="#1F2937" />
      {renderChajjaShadow(28.2, 32.8, 31.5, 2.5)}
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
          <text
            x={yToPx(20)}
            y={zToY(38.6)}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#B45309"
          >
            AFTERNOON WEST SUN · 2 FT SHADE COVERS {solar?.westChajjaShadePct}% OF SIDE WINDOWS
          </text>
        </g>
      )}

      {/* Bottom Dimension */}
      <line x1={yToPx(0)} y1={gz + 34} x2={yToPx(40)} y2={gz + 34} stroke="#0F172A" strokeWidth="1" />
      <text x={yToPx(20)} y={gz + 52} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        40′-0″ SIDE LENGTH (NORTH FRONT ON LEFT → SOUTH BACK ON RIGHT)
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
      <rect x={yToX(0)} y={zToY(2.5)} width={40 * sY} height={2.5 * sZ} fill="#44403C" fillOpacity="0.25" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={yToX(14.75)} y={zToY(12.5)} width={(40 - 14.75) * sY} height={0.5 * sZ} fill="#334155" />
      <rect x={yToX(14.75)} y={zToY(22.5)} width={(40 - 14.75) * sY} height={0.5 * sZ} fill="#334155" />
      <rect x={yToX(0)} y={zToY(31.0)} width={14.75 * sY} height={0.5 * sZ} fill="#334155" />
      <rect x={yToX(26.375)} y={zToY(32.5)} width={(40 - 26.375) * sY} height={0.5 * sZ} fill="#334155" />
      <rect x={yToX(0)} y={zToY(31.0)} width={0.75 * sY} height={31.0 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={yToX(0)} y={zToY(26.5)} width={0.5 * sY} height={14.0 * sZ} fill="#9A3412" />
      <rect x={yToX(39.25)} y={zToY(32.5)} width={0.75 * sY} height={32.5 * sZ} fill="#0F172A" />
      <rect x={yToX(2.0)} y={zToY(36.5)} width={4.5 * sY} height={4.5 * sZ} fill="#1E293B" rx="3" />
      <rect x={yToX(8.0)} y={zToY(36.5)} width={4.5 * sY} height={4.5 * sZ} fill="#1E293B" rx="3" />
      <rect x={yToX(0.2)} y={zToY(36.5)} width={14.35 * sY} height={5.5 * sZ} fill="none" stroke="#1E293B" strokeWidth="1.5" strokeDasharray="4 2" />
      <rect x={yToX(14.75)} y={zToY(26.0)} width={11.625 * sY} height={3.5 * sZ} fill="#BAE6FD" fillOpacity="0.4" stroke="#0284C7" strokeWidth="1.2" />

      {[2.5, 12.5].map((zBase) => (
        <g key={zBase} stroke="#0F172A" strokeWidth="1.2" fill="#E7E2D6">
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
      ))}

      <g textAnchor="middle" fontSize="9.5" fill="#334155" fontWeight="600">
        <text x={yToX(7.3)} y={zToY(27.0)}>STAIR ROOF</text>
        <text x={yToX(7.3)} y={zToY(16.5)}>STAIR (1F → TERRACE)</text>
        <text x={yToX(7.3)} y={zToY(6.5)}>STAIR (GF → 1F)</text>
        <text x={yToX(20.5)} y={zToY(7.0)}>GF LIVING ROOM</text>
        <text x={yToX(32.0)} y={zToY(7.0)}>GF MASTER SUITE</text>
        <text x={yToX(20.5)} y={zToY(17.0)}>1F LIVING ROOM</text>
        <text x={yToX(32.0)} y={zToY(17.0)}>1F BEDROOM</text>
        <text x={yToX(20.5)} y={zToY(24.5)}>OPEN TERRACE</text>
        <text x={yToX(32.0)} y={zToY(27.5)}>ROOF STUDIO</text>
      </g>

      <line x1={yToX(0)} y1={gz + 34} x2={yToX(40)} y2={gz + 34} stroke="#0F172A" strokeWidth="1" />
      <text x={yToX(20)} y={gz + 50} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        40′-0″ PLOT LENGTH (NORTH FRONT → SOUTH BACK)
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
      <rect x={xToPx(0)} y={zToY(2.5)} width={25 * sX} height={2.5 * sZ} fill="#44403C" fillOpacity="0.25" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={xToPx(7)} y={zToY(12.5)} width={18 * sX} height={0.5 * sZ} fill="#334155" />
      <rect x={xToPx(7)} y={zToY(22.5)} width={18 * sX} height={0.5 * sZ} fill="#334155" />
      <rect x={xToPx(0)} y={zToY(31.0)} width={7 * sX} height={0.5 * sZ} fill="#334155" />
      <rect x={xToPx(0)} y={zToY(31.0)} width={0.75 * sX} height={31.0 * sZ} fill="#F7F1E6" stroke="#0F172A" strokeWidth="1.5" />
      <rect x={xToPx(24.25)} y={zToY(26.0)} width={0.75 * sX} height={26.0 * sZ} fill="#0F172A" />
      <rect x={xToPx(6.8)} y={zToY(31.0)} width={0.4 * sX} height={31.0 * sZ} fill="#CBD5E1" stroke="#0F172A" strokeWidth="1" />
      <rect x={xToPx(1.25)} y={zToY(36.5)} width={4.5 * sX} height={4.5 * sZ} fill="#1E293B" rx="3" />
      <rect x={xToPx(0.1)} y={zToY(36.5)} width={6.8 * sX} height={5.5 * sZ} fill="none" stroke="#1E293B" strokeWidth="1.5" strokeDasharray="4 2" />
      <rect x={xToPx(7)} y={zToY(26.0)} width={17.25 * sX} height={3.5 * sZ} fill="#BAE6FD" fillOpacity="0.4" stroke="#0284C7" strokeWidth="1.2" />

      <g textAnchor="middle" fontSize="9.5" fill="#334155" fontWeight="600">
        <text x={xToPx(3.5)} y={zToY(26.8)}>STAIR ROOF</text>
        <text x={xToPx(3.5)} y={zToY(17.5)}>1F STAIRS</text>
        <text x={xToPx(3.5)} y={zToY(7.5)}>GF STAIRS</text>
        <text x={xToPx(13.0)} y={zToY(7.5)}>{carLabel}</text>
        <text x={xToPx(22.0)} y={zToY(10.5)}>BATH / BIKE BAY</text>
        <text x={xToPx(13.0)} y={zToY(17.5)}>GUEST BEDROOM</text>
        <text x={xToPx(22.75)} y={zToY(17.5)}>GUEST BATH</text>
        <text x={xToPx(16.0)} y={zToY(24.0)}>OPEN TERRACE</text>
      </g>

      <line x1={xToPx(0)} y1={gz + 38} x2={xToPx(25)} y2={gz + 38} stroke="#0F172A" strokeWidth="1" />
      <text x={xToPx(12.5)} y={gz + 54} textAnchor="middle" fontSize="11.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill="#0F172A">
        25′-0″ PLOT WIDTH (WEST LANE → EAST NEIGHBOR)
      </text>
    </svg>
  );
}
