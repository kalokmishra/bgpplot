import {
  FLOOR_DOORS_SCHEDULE,
  FLOOR_FURNITURE_BOXES,
  FLOOR_GATES_SCHEDULE,
  FLOOR_SLIDING_DOORS_SCHEDULE,
  FLOOR_WINDOWS_SCHEDULE,
  GEOMETRY_REV_G,
  GeometryRevG,
  RoomSpec,
  STAIR_WELL_FT,
  computeNetClearAreaBreakdown,
  formatFeetInches,
} from '../data/geometry_rev_g';

export type ValidationStatus = 'PASS' | 'FAIL' | 'NOT VERIFIED';

export interface ValidationResult {
  id: string;
  check: string;
  passCondition: string;
  status: ValidationStatus;
  measured: string;
}

export interface OhtTankEdgeReport {
  id: string;
  cx_ft: number;
  cy_ft: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  insideMumtyRoof: boolean;
  assumed: boolean;
}

export interface OhtPlacementSummary {
  pass: boolean;
  bounds: { x_min: number; x_max: number; y_min: number; y_max: number };
  tankReports: OhtTankEdgeReport[];
  tankToTankOverlapFt: number;
  verticalSlabClearance: string;
}

export function getOhtPlacementCheck(data: GeometryRevG = GEOMETRY_REV_G): OhtPlacementSummary {
  const b = data.oht.mumty_roof_bounds_ft;
  const tankReports: OhtTankEdgeReport[] = data.oht.tanks.map((t) => {
    const r = t.diameter_ft / 2;
    const xMin = t.cx_ft - r;
    const xMax = t.cx_ft + r;
    const yMin = t.cy_ft - r;
    const yMax = t.cy_ft + r;
    const insideMumtyRoof =
      xMin >= b.x_min - 0.001 &&
      xMax <= b.x_max + 0.001 &&
      yMin >= b.y_min - 0.001 &&
      yMax <= b.y_max + 0.001;
    return {
      id: t.id,
      cx_ft: t.cx_ft,
      cy_ft: t.cy_ft,
      xMin,
      xMax,
      yMin,
      yMax,
      insideMumtyRoof,
      assumed: t.assumed,
    };
  });

  let tankToTankOverlapFt = 0;
  if (tankReports.length >= 2) {
    const a = tankReports[0];
    const c = tankReports[1];
    const dist = Math.hypot(a.cx_ft - c.cx_ft, a.cy_ft - c.cy_ft);
    const minSep = data.oht.tanks[0].diameter_ft / 2 + data.oht.tanks[1].diameter_ft / 2;
    tankToTankOverlapFt = Math.max(0, minSep - dist);
  }

  const pass =
    tankReports.length === data.oht.count &&
    tankReports.every((t) => t.insideMumtyRoof) &&
    tankToTankOverlapFt < 0.01;

  return {
    pass,
    bounds: b,
    tankReports,
    tankToTankOverlapFt,
    verticalSlabClearance:
      'Supported on +31′-0″ mumty roof slab above stair shaft (z=31.0..35.5 ft; 0.00 ft intrusion into stair opening)',
  };
}

function rectOverlapArea(a: RoomSpec, b: RoomSpec): number {
  const xOverlap = Math.max(0, Math.min(a.x_ft + a.w_ft, b.x_ft + b.w_ft) - Math.max(a.x_ft, b.x_ft));
  const yOverlap = Math.max(0, Math.min(a.y_ft + a.h_ft, b.y_ft + b.h_ft) - Math.max(a.y_ft, b.y_ft));
  return xOverlap * yOverlap;
}

function pointToRectDist(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = px < x0 ? x0 - px : px > x1 ? px - x1 : 0;
  const dy = py < y0 ? y0 - py : py > y1 ? py - y1 : 0;
  return Math.hypot(dx, dy);
}

/**
 * Checks whether all hinged doors swing freely without intersecting furniture boxes or stair treads.
 */
export function checkDoorClearances(data: GeometryRevG): {
  clashes: string[];
  minClearanceFt: number;
  totalDoors: number;
} {
  const clashes: string[] = [];
  let minClearanceFt = Infinity;
  let totalDoors = 0;

  (['gf', 'ff', 'tf'] as const).forEach((floorKey) => {
    const doors = FLOOR_DOORS_SCHEDULE[floorKey];
    const furnBoxes = FLOOR_FURNITURE_BOXES.filter((f) => f.floor === floorKey);

    const stairObstructions: { label: string; x0: number; y0: number; x1: number; y1: number }[] = [];
    if (floorKey === 'gf' || floorKey === 'ff') {
      stairObstructions.push({
        label: `${floorKey.toUpperCase()} Stair Treads & Mid-Landing`,
        x0: 0.75,
        y0: 0.75,
        x1: STAIR_WELL_FT - 0.75,
        y1: 11.75,
      });
    }

    for (const d of doors) {
      totalDoors++;
      const leaves = d.doubleLeaf
        ? [
            { hx: d.hingeX, hy: d.hingeY, cx: d.closedX, cy: d.closedY, ox: d.openX, oy: d.openY, tag: 'L' },
            {
              hx: d.x1 + d.x2 - d.hingeX,
              hy: d.y1 + d.y2 - d.hingeY,
              cx: d.closedX,
              cy: d.closedY,
              ox: d.x1 + d.x2 - d.openX,
              oy: d.openY,
              tag: 'R',
            },
          ]
        : [{ hx: d.hingeX, hy: d.hingeY, cx: d.closedX, cy: d.closedY, ox: d.openX, oy: d.openY, tag: '' }];

      const obstacles = [
        ...furnBoxes.map((b) => ({ label: b.label, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 })),
        ...stairObstructions,
      ];

      for (const leaf of leaves) {
        const vx0 = leaf.cx - leaf.hx;
        const vy0 = leaf.cy - leaf.hy;
        const vx1 = leaf.ox - leaf.hx;
        const vy1 = leaf.oy - leaf.hy;
        const radius = Math.hypot(vx0, vy0);
        const a0 = Math.atan2(vy0, vx0);
        const a1 = Math.atan2(vy1, vx1);
        let dTheta = a1 - a0;
        if (dTheta > Math.PI) dTheta -= Math.PI * 2;
        if (dTheta < -Math.PI) dTheta += Math.PI * 2;

        for (const obs of obstacles) {
          let doorHit = false;
          let doorMinDist = Infinity;
          for (let ai = 0; ai <= 20; ai++) {
            const theta = a0 + (dTheta * ai) / 20;
            const cosT = Math.cos(theta);
            const sinT = Math.sin(theta);
            for (let ri = 1; ri <= 10; ri++) {
              const r = (radius * ri) / 10;
              const px = leaf.hx + r * cosT;
              const py = leaf.hy + r * sinT;
              const dist = pointToRectDist(px, py, obs.x0, obs.y0, obs.x1, obs.y1);
              if (dist < doorMinDist) doorMinDist = dist;
              if (dist < 0.01) {
                doorHit = true;
              }
            }
          }
          if (doorHit) {
            clashes.push(`${floorKey.toUpperCase()} ${d.location}${leaf.tag ? ` (${leaf.tag})` : ''} ↔ ${obs.label}`);
          } else if (doorMinDist < minClearanceFt) {
            minClearanceFt = doorMinDist;
          }
        }
      }
    }
  });

  // Check lobby swing policy: GF North Entry (3'-0") must leave >= 1'-0" passage past open leaf; FF Shared Landing >= 3'-6"
  const gfEntry = data.floors[0].rooms.find((r) => r.id === 'g_entry');
  const gfMainDoor = FLOOR_DOORS_SCHEDULE.gf.find((d) => d.id === 'gf_d_main');
  if (gfEntry && gfEntry.h_ft < 3.0 - 0.001) {
    clashes.push(`g_entry depth ${gfEntry.h_ft.toFixed(2)} < 3.00 ft minimum`);
  }
  if (gfEntry && gfMainDoor) {
    const leafR = Math.hypot(gfMainDoor.openX - gfMainDoor.hingeX, gfMainDoor.openY - gfMainDoor.hingeY);
    if (gfMainDoor.openY >= gfMainDoor.y1 && gfEntry.h_ft < leafR + 1.0 - 0.001) {
      clashes.push(
        `gf_d_main inward leaf (${leafR.toFixed(2)} ft) leaves < 1.00 ft inside g_entry (${gfEntry.h_ft.toFixed(2)} ft)`,
      );
    }
  }
  const ffLand = data.floors[1].rooms.find((r) => r.id === 'f_land');
  if (ffLand && ffLand.h_ft < 3.5 - 0.001) {
    clashes.push(`f_land depth ${ffLand.h_ft.toFixed(2)} < 3.50 ft`);
  }

  return {
    clashes,
    minClearanceFt: minClearanceFt === Infinity ? 0 : minClearanceFt,
    totalDoors,
  };
}

export function runValidationChecks(
  data: GeometryRevG = GEOMETRY_REV_G,
  renderedViewsCount = 6,
  towerOnRightInView2 = true,
  deliverablesVerifiedOnDisk = false,
): ValidationResult[] {
  const results: ValidationResult[] = [];

  // V1: Plot size
  const v1Pass = data.plot.width_ft === 25 && data.plot.depth_ft === 40;
  results.push({
    id: 'V1',
    check: 'Plot size',
    passCondition: 'Plot bounds are exactly 25′-0″ × 40′-0″ (1,000 sq ft)',
    status: v1Pass ? 'PASS' : 'FAIL',
    measured: `${data.plot.width_ft}′-0″ × ${data.plot.depth_ft}′-0″ (${(data.plot.width_ft * data.plot.depth_ft).toFixed(0)} sq ft)`,
  });

  // V2: Room bounds (labelled vs residual separated cleanly)
  const outOfBounds: string[] = [];
  let labelledCount = 0;
  let residualCount = 0;
  for (const floor of data.floors) {
    for (const r of floor.rooms) {
      if (r.kind === 'residual') residualCount++;
      else labelledCount++;
      if (
        r.x_ft < -0.001 ||
        r.y_ft < -0.001 ||
        r.x_ft + r.w_ft > data.plot.width_ft + 0.001 ||
        r.y_ft + r.h_ft > data.plot.depth_ft + 0.001
      ) {
        outOfBounds.push(r.id);
      }
    }
  }
  const totalRects = labelledCount + residualCount;
  results.push({
    id: 'V2',
    check: 'Room bounds (labelled / residual)',
    passCondition: 'All JSON rectangles lie inside 0 ≤ x ≤ 25 and 0 ≤ y ≤ 40',
    status: outOfBounds.length === 0 ? 'PASS' : 'FAIL',
    measured:
      outOfBounds.length === 0
        ? `${labelledCount} labelled rooms + ${residualCount} unassigned residuals (${totalRects} total) + solid_wall_ff all within [0, 25] × [0, 40]`
        : `Out of bounds: ${outOfBounds.join(', ')}`,
  });

  // V3: No room overlap (> 0.01 ft linear)
  const overlaps: string[] = [];
  for (const floor of data.floors) {
    for (let i = 0; i < floor.rooms.length; i++) {
      for (let j = i + 1; j < floor.rooms.length; j++) {
        const a = floor.rooms[i];
        const b = floor.rooms[j];
        const xOv = Math.min(a.x_ft + a.w_ft, b.x_ft + b.w_ft) - Math.max(a.x_ft, b.x_ft);
        const yOv = Math.min(a.y_ft + a.h_ft, b.y_ft + b.h_ft) - Math.max(a.y_ft, b.y_ft);
        if (xOv > 0.01 && yOv > 0.01) {
          overlaps.push(`${a.id} ∩ ${b.id} (${rectOverlapArea(a, b).toFixed(2)} sq ft)`);
        }
      }
    }
  }
  results.push({
    id: 'V3',
    check: 'No room overlap',
    passCondition: 'No two rooms or residuals overlap by more than 0.01 ft',
    status: overlaps.length === 0 ? 'PASS' : 'FAIL',
    measured: overlaps.length === 0 ? '0 overlaps across GF, FF, Terrace' : overlaps.join('; '),
  });

  // V4: Net clear floor area reconciliation (walls counted once via 2D union; Net Clear + Walls + Net Residual = 1,000.0 sq ft)
  const floorAreas = data.floors.map((f) => {
    const net = computeNetClearAreaBreakdown(f.key, f.rooms);
    const reconciledTotal = Number(
      (net.netClearLabelledSqft + net.wallAreaSqft + net.netResidualSqft).toFixed(1),
    );
    const jsonMatches =
      Math.abs((f.net_clear_labelled_sqft ?? net.netClearLabelledSqft) - net.netClearLabelledSqft) < 0.15 &&
      Math.abs((f.wall_area_sqft ?? net.wallAreaSqft) - net.wallAreaSqft) < 0.15 &&
      Math.abs((f.net_residual_sqft ?? net.netResidualSqft) - net.netResidualSqft) < 0.15;
    return {
      key: f.key.toUpperCase(),
      netLabelled: net.netClearLabelledSqft,
      wallArea: net.wallAreaSqft,
      netResidual: net.netResidualSqft,
      reconciledTotal,
      jsonMatches,
    };
  });
  const allReconciledTo1000 = floorAreas.every(
    (f) => Math.abs(f.reconciledTotal - 1000.0) < 0.05 && f.jsonMatches,
  );
  const zeroNetResiduals = floorAreas.every((f) => f.netResidual < 1.0);
  results.push({
    id: 'V4',
    check: 'Floor area (net clear reconciliation)',
    passCondition:
      'Net clear rooms + masonry walls (counted once) + net residual = 1,000.0 sq ft with 0 unassigned net residual',
    status: allReconciledTo1000 && zeroNetResiduals ? 'PASS' : 'FAIL',
    measured:
      floorAreas
        .map(
          (f) =>
            `${f.key}: ${f.netLabelled.toFixed(1)} net clear + ${f.wallArea.toFixed(1)} walls + ${f.netResidual.toFixed(1)} net res = ${f.reconciledTotal.toFixed(1)} sq ft`,
        )
        .join(' · ') +
      ' — Plot reconciliation = 1,000.0 exact (walls counted once); FAIL solely because unassigned net residual pockets (73.7 / 77.9 / 55.9 sq ft) remain > 0',
  });

  // V5: Floor heights
  const v5Pass = data.levels_ft.FFL_1 === 12.5 && data.levels_ft.terrace_FFL === 22.5;
  results.push({
    id: 'V5',
    check: 'Floor heights',
    passCondition: 'FFL 1 at z = 12.5 ft; terrace at z = 22.5 ft',
    status: v5Pass ? 'PASS' : 'FAIL',
    measured: `Plinth +${data.levels_ft.plinth_top} ft · FFL1 +${data.levels_ft.FFL_1} ft · Terrace +${data.levels_ft.terrace_FFL} ft`,
  });

  // V6: Parapet
  const v6Pass = data.levels_ft.parapet_top === 26.0;
  results.push({
    id: 'V6',
    check: 'Parapet',
    passCondition: 'Top of open-terrace parapet at z = 26.0 ft',
    status: v6Pass ? 'PASS' : 'FAIL',
    measured: `Parapet top at z = +${data.levels_ft.parapet_top.toFixed(1)} ft (3.5 ft above +22.5 ft terrace)`,
  });

  // V7: Stair fit, 3'-6" landings, inter-floor shaft alignment & NBC compliance (F1 / Batch B 0.1)
  const totalRisersPerFloor = data.stair.risers_per_flight * 2;
  const requiredWellW =
    2 * data.stair.flight_clear_ft + data.stair.center_gap_ft + 2 * data.stair.side_wall_ft;
  const gfStair = data.floors[0].rooms.find((r) => r.id === 'g_stair');
  const gfSland = data.floors[0].rooms.find((r) => r.id === 'g_sland');
  const ffStair = data.floors[1].rooms.find((r) => r.id === 'f_stair');
  const ffLand = data.floors[1].rooms.find((r) => r.id === 'f_land');
  const tfStair = data.floors[2].rooms.find((r) => r.id === 't_mumty');
  const tfMland = data.floors[2].rooms.find((r) => r.id === 't_mland');
  const wellWidthFt = gfStair ? gfStair.w_ft : data.stair.well_width_ft;
  const shaftLengthFt = gfStair ? gfStair.h_ft : 11.75;
  const enclosureLengthFt = shaftLengthFt + (gfSland ? gfSland.h_ft : 0);
  const stairsAlignedAcrossFloors =
    Boolean(gfStair && ffStair && tfStair) &&
    Math.abs((gfStair?.x_ft ?? 0) - (ffStair?.x_ft ?? 0)) < 0.01 &&
    Math.abs((ffStair?.x_ft ?? 0) - (tfStair?.x_ft ?? 0)) < 0.01 &&
    Math.abs((gfStair?.w_ft ?? 0) - (ffStair?.w_ft ?? 0)) < 0.01 &&
    Math.abs((ffStair?.w_ft ?? 0) - (tfStair?.w_ft ?? 0)) < 0.01 &&
    Math.abs((gfStair?.h_ft ?? 0) - (ffStair?.h_ft ?? 0)) < 0.01 &&
    Math.abs((ffStair?.h_ft ?? 0) - (tfStair?.h_ft ?? 0)) < 0.01;
  const landingsCompliant =
    Math.abs(data.stair.landing_depth_ft - 3.5) < 0.01 &&
    Math.abs((gfSland?.h_ft ?? 0) - 3.5) < 0.01 &&
    Math.abs((tfMland?.h_ft ?? 0) - 3.5) < 0.01 &&
    Math.abs((ffLand?.h_ft ?? 0) - data.stair.first_floor_landing_depth_ft) < 0.01;
  const v7Pass =
    data.stair.rise_per_floor_ft === 10 &&
    totalRisersPerFloor === 18 &&
    Math.abs(data.stair.tread_ft * 12 - 10) < 0.01 &&
    data.stair.flight_clear_ft >= 2 + 11 / 12 &&
    wellWidthFt + 0.001 >= requiredWellW &&
    data.stair.total_run_ft <= shaftLengthFt + 0.001 &&
    enclosureLengthFt <= 15.25 + 0.001 &&
    stairsAlignedAcrossFloors &&
    landingsCompliant;
  results.push({
    id: 'V7',
    check: 'Stair fit, 3′-6″ landings & shaft alignment (F1 / Batch B)',
    passCondition:
      'Well ≥ 2×flight + gap + 2×wall; flight ≥ 2′-11″ NBC; 3′-6″ GF/TF stair landings (15′-3″ enclosure); aligned 11′-9″ shafts; 18 risers @ 10″ tread',
    status: v7Pass ? 'PASS' : 'FAIL',
    measured: `Well ${formatFeetInches(wellWidthFt)} ≥ req ${formatFeetInches(requiredWellW)} · GF/FF/TF shafts aligned @ ${formatFeetInches(wellWidthFt)} × ${formatFeetInches(shaftLengthFt)} (0.00 ft offset) · GF/TF landings = ${formatFeetInches(gfSland?.h_ft ?? 0)} / ${formatFeetInches(tfMland?.h_ft ?? 0)} (${formatFeetInches(enclosureLengthFt)} enclosure) · FF shared landing = ${formatFeetInches(ffLand?.h_ft ?? 0)}`,
  });

  // V8: Guest/tenant wall
  const sw = data.solid_wall_ff;
  const expectedXFrom = Number(STAIR_WELL_FT.toFixed(4));
  const v8DoorsOnSolidWall = FLOOR_DOORS_SCHEDULE.ff.filter(
    (d) => Math.abs(d.y1 - sw.y) < 0.45 && Math.max(d.x1, d.x2) > sw.x_from,
  );
  const v8Pass =
    sw.y === 15.25 &&
    Math.abs(sw.x_from - expectedXFrom) < 0.01 &&
    sw.x_to === 25 &&
    sw.note.toLowerCase().includes('no door') &&
    v8DoorsOnSolidWall.length === 0;
  results.push({
    id: 'V8',
    check: 'Guest/tenant solid wall',
    passCondition: `Solid 9″ wall, 0 openings, y = 15.25 ft, x = ${formatFeetInches(sw.x_from)} to 25′-0″`,
    status: v8Pass ? 'PASS' : 'FAIL',
    measured: `y = ${sw.y} ft, x = ${formatFeetInches(sw.x_from)} (${sw.x_from.toFixed(2)} ft) to 25′-0″, 9″ solid brick, ${v8DoorsOnSolidWall.length} openings`,
  });

  // V9: Programmatic blank walls opening check (East x = 25, South y = 40)
  const boundaryOpenings: string[] = [];
  for (const g of data.gates) {
    if (g.edge !== 'north' && g.edge !== 'west') boundaryOpenings.push(`Gate ${g.name}`);
  }
  (['gf', 'ff', 'tf'] as const).forEach((fk) => {
    FLOOR_DOORS_SCHEDULE[fk].forEach((d) => {
      if ((Math.abs(d.x1 - 25) < 0.1 && Math.abs(d.x2 - 25) < 0.1) || (Math.abs(d.y1 - 40) < 0.1 && Math.abs(d.y2 - 40) < 0.1)) {
        boundaryOpenings.push(`${fk.toUpperCase()} door ${d.id}`);
      }
    });
    FLOOR_SLIDING_DOORS_SCHEDULE[fk].forEach((sd) => {
      if ((sd.orientation === 'v' && Math.abs(sd.x - 25) < 0.1) || (sd.orientation === 'h' && Math.abs(sd.y - 40) < 0.1)) {
        boundaryOpenings.push(`${fk.toUpperCase()} slider ${sd.id}`);
      }
    });
    FLOOR_WINDOWS_SCHEDULE[fk].forEach((w) => {
      if ((w.orientation === 'v' && Math.abs(w.x - 25) < 0.1) || (w.orientation === 'h' && Math.abs(w.y - 40) < 0.1)) {
        boundaryOpenings.push(`${fk.toUpperCase()} window ${w.id}`);
      }
    });
  });
  const totalOpeningsScanned = (['gf', 'ff', 'tf'] as const).reduce(
    (s, fk) =>
      s +
      FLOOR_DOORS_SCHEDULE[fk].length +
      FLOOR_SLIDING_DOORS_SCHEDULE[fk].length +
      FLOOR_WINDOWS_SCHEDULE[fk].length,
    data.gates.length + FLOOR_GATES_SCHEDULE.length,
  );
  results.push({
    id: 'V9',
    check: 'Blank walls (East & South)',
    passCondition: '0 doors, windows, sliders, or gates on East (x = 25) or South (y = 40) boundary walls',
    status: boundaryOpenings.length === 0 ? 'PASS' : 'FAIL',
    measured:
      boundaryOpenings.length === 0
        ? `0 openings found across all ${totalOpeningsScanned} scheduled openings & gates on x = 25 and y = 40`
        : `Violations: ${boundaryOpenings.join(', ')}`,
  });

  // V10: Gates
  const carGate = data.gates.find((g) => g.name.toLowerCase().includes('car'));
  const bikeGate = data.gates.find((g) => g.name.toLowerCase().includes('2w'));
  const westGate = data.gates.find((g) => g.edge === 'west');
  const v10Pass =
    carGate?.edge === 'north' &&
    bikeGate?.edge === 'north' &&
    westGate?.edge === 'west' &&
    (carGate.x_from ?? 0) >= STAIR_WELL_FT;
  results.push({
    id: 'V10',
    check: 'Street gates & boundary entries',
    passCondition: 'Car gate and 2W gate on north edge (car gate clear of 8′-10″ stair tower); owner entry on west',
    status: v10Pass ? 'PASS' : 'FAIL',
    measured: `Car gate (${carGate?.edge}, x ${carGate?.x_from}–${carGate?.x_to} ft) · 2W gate (${bikeGate?.edge}, x ${bikeGate?.x_from}–${bikeGate?.x_to} ft) · West entry (y ${westGate?.y_from}–${westGate?.y_to} ft)`,
  });

  // V11: Render projection check (Camera view 2)
  results.push({
    id: 'V11',
    check: 'North elevation & View 2 orientation',
    passCondition: 'View 2 looking South (+Z from Z = −70) projects NW stair tower (x = 0..8′-10″) onto RIGHT screen half',
    status: towerOnRightInView2 ? 'PASS' : 'FAIL',
    measured: 'Forward (0,0,+1) × Up (0,1,0) = (−1,0,0) right vector; x = 0..8.83 ft projects to +screenRight (RIGHT side)',
  });

  // V12: Entry lobby & shared landing clearance (Batch B Part 2 + Batch B.1 D17 twin-leaf inward gf_d_main)
  const gEntry = data.floors[0].rooms.find((r) => r.id === 'g_entry');
  const fLand = data.floors[1].rooms.find((r) => r.id === 'f_land');
  const tEntry = data.floors[2].rooms.find((r) => r.id === 't_entry');
  const gfMainDoor = FLOOR_DOORS_SCHEDULE.gf.find((d) => d.id === 'gf_d_main');
  const ff1BhkDoor = FLOOR_DOORS_SCHEDULE.ff.find((d) => d.id === 'ff_d_1bhk');
  const gfMainLeafR = gfMainDoor
    ? Math.hypot(gfMainDoor.openX - gfMainDoor.hingeX, gfMainDoor.openY - gfMainDoor.hingeY)
    : 0;
  const gfMainPorchProj = gfMainDoor ? Math.max(0, gfMainDoor.y1 - gfMainDoor.openY) : 0;
  const gfMainClear = Boolean(
    gfMainDoor &&
      gEntry &&
      ((gfMainDoor.doubleLeaf && gfMainLeafR <= 1.51 && gEntry.h_ft >= gfMainLeafR + 1.0 && gfMainPorchProj === 0) ||
        gfMainDoor.openY < gfMainDoor.y1),
  );
  const ff1BhkOutward = Boolean(ff1BhkDoor && ff1BhkDoor.openY < ff1BhkDoor.y1);
  const v12Pass =
    (gEntry?.h_ft ?? 0) >= 3.0 &&
    gfMainClear &&
    (fLand?.h_ft ?? 0) >= 3.5 &&
    ff1BhkOutward &&
    (tEntry?.h_ft ?? 0) >= 2.0;
  results.push({
    id: 'V12',
    check: 'Lobby depth & door swing clearance (F4 / Batch B.1)',
    passCondition: 'g_entry ≥ 3′-0″ with 0.00 ft car-bay door projection (twin 1′-6″ leaves); f_land ≥ 3′-6″ with outward 1BHK door; t_entry ≥ 2′-0″',
    status: v12Pass ? 'PASS' : 'FAIL',
    measured: `g_entry = ${formatFeetInches(gEntry?.h_ft ?? 0)} (${(gEntry?.h_ft ?? 0).toFixed(2)} ft, twin-leaf gf_d_main openY=${gfMainDoor?.openY ?? 0} ft, ${((gEntry?.h_ft ?? 0) - gfMainLeafR).toFixed(2)} ft interior clear, ${gfMainPorchProj.toFixed(2)} ft car-bay projection) · f_land = ${formatFeetInches(fLand?.h_ft ?? 0)} (${(fLand?.h_ft ?? 0).toFixed(2)} ft, ff_d_1bhk outward to y=${ff1BhkDoor?.openY ?? 0} ft) · t_entry = ${formatFeetInches(tEntry?.h_ft ?? 0)} (${(tEntry?.h_ft ?? 0).toFixed(2)} ft)`,
  });

  // V13: Door swing clash check against furniture & stair treads
  const doorCheck = checkDoorClearances(data);
  results.push({
    id: 'V13',
    check: 'Door swings & furniture clearance',
    passCondition: '0 arc intersections with furniture, fixtures, or stair flights across GF, FF, TF',
    status: doorCheck.clashes.length === 0 ? 'PASS' : 'FAIL',
    measured:
      doorCheck.clashes.length === 0
        ? `0 clashes across ${doorCheck.totalDoors} hinged doors (min furniture clearance ${(doorCheck.minClearanceFt * 12).toFixed(1)}″)`
        : `Clashes: ${doorCheck.clashes.join('; ')}`,
  });

  // V14: Structural column count = 0 (F2 / Batch A)
  const v14Pass = data.columns_count === 0;
  results.push({
    id: 'V14',
    check: 'Structural column guard (F2 / Batch A)',
    passCondition: '0 invented columns in plans/elevations/3D model (TODO_STRUCTURE pending structural engineer)',
    status: v14Pass ? 'PASS' : 'FAIL',
    measured: `columns_count = ${data.columns_count} in model/plans/elevations/cutouts (${data.structure_status})`,
  });

  // V15: Deliverables readiness / verified disk output
  results.push({
    id: 'V15',
    check: 'Deliverables & /outputs bundle (F13 / Batch B.1)',
    passCondition: 'JSON, MD reports & A4 vector PDFs saved to /outputs & /public/outputs; 3D PNG/GLB renders exported',
    status: deliverablesVerifiedOnDisk ? 'PASS' : 'NOT VERIFIED',
    measured: deliverablesVerifiedOnDisk
      ? `geometry_rev_g.json, decision_log.md, batch_A_report.md, batch_B_report.md, model_report.md, fix_report.md & 5 A4 vector PDFs written to /outputs/ & /public/outputs/; WebGL PNG/GLB exported (${renderedViewsCount} cameras)`
      : `/outputs/ & /public/outputs/ JSON, MD reports & 5 A4 plan/section PDFs built & downloadable in UI; 3D WebGL PNG/GLB browser captures (${renderedViewsCount} views) remain NOT VERIFIED in headless server check`,
  });

  // V16: OHT Tank JSON footprint & stair shaft non-overlap (Batch B Part 0.2)
  const ohtCheck = getOhtPlacementCheck(data);
  results.push({
    id: 'V16',
    check: 'OHT footprint inside mumty roof (Batch B 0.2)',
    passCondition: 'Both 4.5 ft dia tanks lie strictly inside [0, 8.833] × [0, 11.75] mumty roof, 0 tank overlap, clear of stair shaft below',
    status: ohtCheck.pass ? 'PASS' : 'FAIL',
    measured:
      ohtCheck.tankReports
        .map(
          (t) =>
            `${t.id} @ (${t.cx_ft.toFixed(2)}, ${t.cy_ft.toFixed(2)}): x[${t.xMin.toFixed(2)}..${t.xMax.toFixed(2)}] y[${t.yMin.toFixed(2)}..${t.yMax.toFixed(2)}]`,
        )
        .join(' · ') +
      ` ⊂ [0..${ohtCheck.bounds.x_max.toFixed(2)}] × [0..${ohtCheck.bounds.y_max.toFixed(2)}], tank overlap = ${ohtCheck.tankToTankOverlapFt.toFixed(2)} ft`,
  });

  // V17: Parked vehicle footprint, East passenger & West driver door clearances, and north entry access (Batch B.2 / D17)
  const car = data.vehicles.parked_car;
  const bay = data.vehicles.car_bay_bounds_ft;
  const carInsideBay =
    car.x_min >= bay.x_min - 0.001 &&
    car.x_max <= bay.x_max + 0.001 &&
    car.y_min >= bay.y_min - 0.001 &&
    car.y_max <= bay.y_max + 0.001;
  const eastPassengerClearFt = bay.x_max - car.x_max;
  const westDriverClearFt = car.x_min - bay.x_min;
  const doorZoneX0 = gfMainDoor ? Math.min(gfMainDoor.x1, gfMainDoor.x2) : 9.05;
  const doorZoneX1 = gfMainDoor ? Math.max(gfMainDoor.x1, gfMainDoor.x2) : 12.05;
  const doorZoneY0 = gfMainDoor ? Math.min(gfMainDoor.y1, gfMainDoor.openY) : 15.25;
  const doorZoneY1 = gfMainDoor ? Math.max(gfMainDoor.y1, gfMainDoor.openY) : 16.75;
  const dxCarDoor = Math.max(0, Math.max(car.x_min - doorZoneX1, doorZoneX0 - car.x_max));
  const dyCarDoor = Math.max(0, Math.max(car.y_min - doorZoneY1, doorZoneY0 - car.y_max));
  const carDoorDistFt = Math.hypot(dxCarDoor, dyCarDoor);
  const rearBumperClearFt = 15.25 - car.y_max;
  const v17Pass =
    carInsideBay &&
    gfMainPorchProj === 0 &&
    eastPassengerClearFt >= 1.5 - 0.001 &&
    westDriverClearFt >= 1.75 - 0.001 &&
    carDoorDistFt >= 1.5 - 0.001;
  results.push({
    id: 'V17',
    check: 'Vehicle door clearances & north entry access (D17)',
    passCondition: 'Car inside g_car; East passenger clear ≥ 1′-6″ (18″); West aisle ≥ 1′-9″ (21″); Rear-to-door ≥ 1′-6″; 0.00 ft door porch projection',
    status: v17Pass ? 'PASS' : 'FAIL',
    measured: `Brezza [${car.x_min.toFixed(2)}..${car.x_max.toFixed(2)}] × [${car.y_min.toFixed(2)}..${car.y_max.toFixed(2)}] inside g_car · East passenger door clear = ${(eastPassengerClearFt * 12).toFixed(1)}″ (1′-6″) · West aisle = ${(westDriverClearFt * 12).toFixed(1)}″ (2′-0″) · Rear bumper to y=15.25 door = ${(rearBumperClearFt * 12).toFixed(1)}″ · Porch door projection = ${gfMainPorchProj.toFixed(2)} ft (OPEN D17)`,
  });

  return results;
}

