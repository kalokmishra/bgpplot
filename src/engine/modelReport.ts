import {
  GEOMETRY_REV_G,
  STAIR_WELL_FT,
  computeNetClearAreaBreakdown,
  formatFeetInches,
} from '../data/geometry_rev_g';
import { runValidationChecks } from './validator';

export function generateModelReportMarkdown(): string {
  const validations = runValidationChecks(GEOMETRY_REV_G, 6, true, false);

  const floorBreakdown = GEOMETRY_REV_G.floors.map((f) => {
    const net = computeNetClearAreaBreakdown(f.key, f.rooms, f.walls);
    return {
      label: f.label,
      grossLabelled: net.grossLabelledSqft,
      netLabelled: net.netClearLabelledSqft,
      wallArea: net.wallAreaSqft,
      netResidual: net.netResidualSqft,
      exactSum: net.exactSumSqft,
      roundedSum: net.roundedSumSqft,
    };
  });

  const ohtDesc = GEOMETRY_REV_G.oht.tanks
    .map((t) => `${t.id} at (${t.cx_ft.toFixed(2)}, ${t.cy_ft.toFixed(2)})`)
    .join(', ');

  return `# Model Report — Bhagalpur 25′×40′ NW Corner Residence (Rev G.7)

**Project:** ${GEOMETRY_REV_G.project}  
**Source of Truth:** \`geometry_rev_g.json\` (${GEOMETRY_REV_G.version})  
**Structure Status:** ${GEOMETRY_REV_G.structure_status} (${GEOMETRY_REV_G.columns_count} columns modeled)  
**Status:** Concept & audit-remediated stage (not for permits or construction until engineer issues columns & client signs OPEN items)

---

## 1. Computed Net Clear Area Breakdown (Derived from JSON \`walls[]\` + \`rooms[]\`, Zero Plug)

${floorBreakdown
  .map(
    (b) =>
      `- **${b.label}:** Net clear rooms = **${b.netLabelled.toFixed(1)} sq ft** + Masonry walls (counted once) = **${b.wallArea.toFixed(1)} sq ft** + Net unassigned residual = **${b.netResidual.toFixed(1)} sq ft** = **${b.exactSum.toFixed(2)} sq ft exact** (${b.roundedSum.toFixed(1)} from 1-decimal parts; gross room boxes = ${b.grossLabelled.toFixed(1)} sq ft)`,
  )
  .join('\n')}

> **Note on V4:** Every level partitions the 25′×40′ plot to **1,000.00 sq ft** directly from \`floors[].walls\` and \`floors[].rooms\` without any \`1000 − a − b\` plug. **V4 remains FAIL** honestly solely because net unassigned setback pockets (**73.8 / 77.9 / 55.9 sq ft**) remain > 0 awaiting architect designation.

---

## 2. Structural & Stairwell Remediation (Batch A + Batch B Carry-Over)

1. **Stair Well Widened to ${formatFeetInches(STAIR_WELL_FT)} & Aligned Across Floors (F1 — OPEN D1, D10, D13, D16):**  
   - Two clear flights @ \`3′-6″\` = \`7′-0″\`  
   - Central gap = \`4″\` (\`0.333 ft\`)  
   - Two 9″ enclosing brick walls = \`1′-6″\` (\`1.500 ft\`)  
   - Total well width = **8′-10″ (8.833 ft)**; stair shaft opening aligned identically at **y = 0..11′-9″ (11.75 ft)** across GF (\`g_stair\`), FF (\`f_stair\`), and TF (\`t_mumty\`).  
   - **Landings (Batch B Part 0.1):** GF bottom stair landing (\`g_sland\`, "Stair bottom landing") & TF mumty landing (\`t_mland\`) set to **3′-6″** (\`y = 11′-9″..15′-3″\`); FF shared landing (\`f_land\`) held at **5′-6″** (\`y = 11′-9″..17′-3″\`) as dual-unit guest/1BHK buffer (DECIDED, D16).
   - Side-effects logged: GF car bay narrowed to **9′-5″ × 14′-9″** (D1); FF guest bedroom narrowed to **9′-5″ × 11′-9″ (110.6 sq ft gross)** and north balcony to **9′-5″ × 3′-6″** (D10).
2. **Zero Invented Pillars (F2 — FIXED):**  
   - All 16 columns/floor (12 terrace) and labels \`P1–P4\`, \`R1–R4\`, \`C1–C4\` removed from plans, elevations, sections, cutouts, and 3D model.  
   - Replaced strictly with \`TODO_STRUCTURE\` note: *"Column layout pending structural engineer."*
3. **Overhead Water Tanks Grounded in JSON (\`oht\`, Batch B Part 0.2):**  
   - Two circular tanks (\`${GEOMETRY_REV_G.oht.diameter_ft.toFixed(1)} ft\` diameter × \`${GEOMETRY_REV_G.oht.height_ft.toFixed(1)} ft\` high, \`ASSUMED\` D14): ${ohtDesc}, seated one behind the other inside mumty roof \`[0..8.833] × [0..11.75]\` ft (zero stair opening clash).

---

## 3. Vehicle Door Clearances, Guest 2′-9″ Door & Plan Clean-Up (Batch B.2 / B.3)

- **Parked Vehicle Footprint & East Passenger Door Clearance (OPEN D17):** Parked Brezza footprint stored in JSON \`vehicles.parked_car\` at \`x = 10.83..16.75 ft, y = 0.25..13.33 ft\`, providing **1′-6″ (18.0″)** East passenger-side door clearance, **2′-0″ (24.0″)** West driver/side aisle, **1′-5″ (17.0″)** rear gap to the \`g_car\` bay south line (\`y = 14.75\`), and **1′-11″ (23.0″)** to the twin-leaf \`gf_d_main\` centerline (\`y = 15.25\`) with \`0.00 ft\` porch intrusion. Client trade-off between West aisle width and East door clearance is logged OPEN in \`D17\`.
- **Guest Bedroom Door (\`ff_d_guest\`, OPEN D18):** Scheduled as **D1a (2′-9″ × 7′-0″)** and logged OPEN against the \`3′-0″\` internal door spec.
- **Owner West Entry (\`gf_d_wowner\`):** Restored to **3′-0″** (\`y = 16′-6″..19′-6″\`, labeled \`OWNER WEST ENTRY 3′-0″\`, D11).
- **FF Shared Landing (\`f_land\`):** **5′-6″** deep separation buffer across \`x = 0..8′-10″\` (D12); 1BHK apartment entry \`D1\` at \`y = 17′-3″\` swings outward onto landing (zero tread or foyer clash).
- **Living Extension Merged (F5 — FIXED):** Eliminated \`g_ext\` strip cleanly into \`g_liv\` (**15′-1½″ × 8′-1½″ = 122.9 sq ft gross**), retaining the partition wall to Bedroom 1.
- **Plan Clean-Up (F7 — FIXED):** \`g_sland\` corrected to \`"Stair bottom landing"\`; all \`"Niche"\` wording removed; floor plans print calculated net clear room areas alongside exact \`floors[].walls\` totals with zero label collisions.

---

## 4. Validation Summary (V1–V17)

| Check | Status | Measured Value |
|---|---|---|
${validations.map((v) => `| **${v.id} ${v.check}** | **${v.status}** | ${v.measured} |`).join('\n')}
`;
}


