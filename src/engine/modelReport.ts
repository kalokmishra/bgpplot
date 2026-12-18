import { GEOMETRY_REV_G, STAIR_WELL_FT, computeFloorWallLineAreaSqft, formatFeetInches } from '../data/geometry_rev_g';
import { runValidationChecks } from './validator';

export function generateModelReportMarkdown(): string {
  const validations = runValidationChecks(GEOMETRY_REV_G, 6, true, false);

  const floorBreakdown = GEOMETRY_REV_G.floors.map((f) => {
    const labelled = f.rooms.filter((r) => r.kind !== 'residual').reduce((s, r) => s + r.w_ft * r.h_ft, 0);
    const residual = f.rooms.filter((r) => r.kind === 'residual').reduce((s, r) => s + r.w_ft * r.h_ft, 0);
    const total = labelled + residual;
    const wallLineSqft = computeFloorWallLineAreaSqft(f.key);
    return { label: f.label, labelled, residual, total, wallLineSqft };
  });

  const ohtDesc = GEOMETRY_REV_G.oht.tanks
    .map((t) => `${t.id} at (${t.cx_ft.toFixed(2)}, ${t.cy_ft.toFixed(2)})`)
    .join(', ');

  return `# Model Report — Bhagalpur 25′×40′ NW Corner Residence (Rev G.4)

**Project:** ${GEOMETRY_REV_G.project}  
**Source of Truth:** \`geometry_rev_g.json\` (${GEOMETRY_REV_G.version})  
**Structure Status:** ${GEOMETRY_REV_G.structure_status} (${GEOMETRY_REV_G.columns_count} columns modeled)  
**Status:** Concept & audit-remediated stage (not for permits or construction until engineer issues columns & client signs OPEN items)

---

## 1. Honest Area Breakdown (F3 / Batch B — Wall Lines Computed, Zero Plug)

${floorBreakdown
  .map(
    (b) =>
      `- **${b.label}:** Labelled rooms = **${b.labelled.toFixed(1)} sq ft** · Hatched residual = **${b.residual.toFixed(1)} sq ft** · Total (Labelled + Residual) = **${b.total.toFixed(1)} sq ft** · Drawn masonry wall-line footprint = **${b.wallLineSqft.toFixed(1)} sq ft**`,
  )
  .join('\n')}

> **Note on V4:** Validation check **V4 stays FAIL** honestly because First Floor JSON room rectangles total **994.4 sq ft** (< 995 sq ft without any wall plug) and **117.8 / 126.3 / 92.0 sq ft** across the three levels remain hatched residuals awaiting architect designation.

---

## 2. Structural & Stairwell Remediation (Batch A + Batch B Carry-Over)

1. **Stair Well Widened to ${formatFeetInches(STAIR_WELL_FT)} & Aligned Across Floors (F1 — OPEN D1, D10, D13, D16):**  
   - Two clear flights @ \`3′-6″\` = \`7′-0″\`  
   - Central gap = \`4″\` (\`0.333 ft\`)  
   - Two 9″ enclosing brick walls = \`1′-6″\` (\`1.500 ft\`)  
   - Total well width = **8′-10″ (8.833 ft)**; stair shaft opening aligned identically at **y = 0..11′-9″ (11.75 ft)** across GF (\`g_stair\`), FF (\`f_stair\`), and TF (\`t_mumty\`).  
   - **Landings (Batch B Part 0.1):** GF stair foyer (\`g_sland\`) & TF mumty landing (\`t_mland\`) set to **3′-6″** (\`y = 11′-9″..15′-3″\`); FF shared landing (\`f_land\`) held at **5′-6″** (\`y = 11′-9″..17′-3″\`) as dual-unit guest/1BHK buffer (DECIDED, D16).
   - Side-effects logged: GF car bay narrowed to **9′-5″ × 14′-9″** (D1); FF guest bedroom narrowed to **9′-5″ × 11′-9″ (110.6 sq ft)** and north balcony to **9′-5″ × 3′-6″** (D10).
2. **Zero Invented Pillars (F2 — FIXED):**  
   - All 16 columns/floor (12 terrace) and labels \`P1–P4\`, \`R1–R4\`, \`C1–C4\` removed from plans, elevations, sections, cutouts, and 3D model.  
   - Replaced strictly with \`TODO_STRUCTURE\` note: *"Column layout pending structural engineer."*
3. **Overhead Water Tanks Grounded in JSON (\`oht\`, Batch B Part 0.2):**  
   - Two circular tanks (\`${GEOMETRY_REV_G.oht.diameter_ft.toFixed(1)} ft\` diameter × \`${GEOMETRY_REV_G.oht.height_ft.toFixed(1)} ft\` high, \`ASSUMED\` D14): ${ohtDesc}, seated one behind the other inside mumty roof \`[0..8.833] × [0..11.75]\` ft (zero stair opening clash).

---

## 3. Circulation, Sliver & Plan Clean-Up (F4–F7, Batch B)

- **North Entry Lobby (\`g_entry\`) & Owner West Entry (\`gf_d_wowner\`):** \`g_entry\` shifted to \`y = 15′-3″..18′-3″\` (**3′-0″** deep) with main front door \`D1\` (\`gf_d_main\`) swinging **outward onto the Car Porch** (\`y = 15′-3″ → 12′-3″\`, clearing the parked car; D15); Owner west entry restored to **3′-0″** (\`y = 16′-6″..19′-6″\`, labeled \`OWNER WEST ENTRY 3′-0″\`, D11).
- **FF Shared Landing (\`f_land\`):** **5′-6″** deep separation buffer across \`x = 0..8′-10″\` (D12); 1BHK apartment entry \`D1\` at \`y = 17′-3″\` swings outward onto landing (zero tread or foyer clash).
- **Living Extension Merged (F5 — FIXED):** Eliminated \`g_ext\` strip cleanly into \`g_liv\` (**15′-1½″ × 8′-1½″ = 122.9 sq ft**), retaining the partition wall to Bedroom 1.
- **Plan Clean-Up (F7 — FIXED):** All \`"Niche"\` wording removed; complete opening schedules (\`D1/D2/GT\`, \`G1/G2\`, \`SD1/SD2\`, \`W1/W2/W3\`) rendered per floor matching every drawn opening.

---

## 4. Validation Summary (V1–V16)

| Check | Status | Measured Value |
|---|---|---|
${validations.map((v) => `| **${v.id} ${v.check}** | **${v.status}** | ${v.measured} |`).join('\n')}
`;
}

