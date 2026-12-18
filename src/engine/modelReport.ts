import { GEOMETRY_REV_G } from '../data/geometry_rev_g';
import { runValidationChecks } from './validator';

export function generateModelReportMarkdown(): string {
  const validations = runValidationChecks(GEOMETRY_REV_G);
  const gfSum = GEOMETRY_REV_G.floors[0].rooms.reduce((s, r) => s + r.w_ft * r.h_ft, 0);
  const ffSum = GEOMETRY_REV_G.floors[1].rooms.reduce((s, r) => s + r.w_ft * r.h_ft, 0);
  const tfSum = GEOMETRY_REV_G.floors[2].rooms.reduce((s, r) => s + r.w_ft * r.h_ft, 0);

  return `# Model Report — Bhagalpur 25′×40′ NW Corner Residence (Rev G)

**Project:** ${GEOMETRY_REV_G.project}  
**Source of Truth:** \`geometry_rev_g.json\` (${GEOMETRY_REV_G.version})  
**Status:** Concept stage (not for permits or construction)

---

## 1. JSON vs Specification Discrepancies & Findings

1. **First Floor Total Area (V4 Warning):**  
   The specification table (Section 5) and JSON \`total_sqft\` report **994.0 sq ft** for the First Floor, whereas Validation Check V4 requires \`995–1,000 sq ft\`. Summing exact \`w_ft × h_ft\` across all First Floor rooms yields **${ffSum.toFixed(2)} sq ft**. The missing **6.00 sq ft** corresponds to the unallocated partition gap along \`y = 15.0..15.5 ft\` (between \`f_tea\`, \`f_res_t\`, \`f_guest\`, and \`f_tentry\`/\`f_store\`, where the 9″ solid guest/tenant wall \`solid_wall_ff\` sits). Ground Floor sums to **${gfSum.toFixed(2)} sq ft** and Terrace Floor sums to **${tfSum.toFixed(2)} sq ft**.
2. **Table Label Rounding vs JSON Exact Values:**  
   - \`g_ext\`: Spec table lists \`6′-8″ × 1′-10″\`; JSON specifies \`w_ft = 1.875\` (\`1′-10.5″\`) × \`h_ft = 6.625\` (\`6′-7.5″\`). JSON followed.
   - \`f_tliv\`: Spec table lists \`15′-0″ × 9′-2″\`; JSON specifies \`w_ft = 15.0\` × \`h_ft = 9.125\` (\`9′-1.5″\`). JSON followed.
   - \`f_store\`: Spec table lists \`7′-8″ × 6′-9″\`; JSON specifies \`w_ft = 6.75\` × \`h_ft = 7.625\` (\`6′-9″ × 7′-7.5″\`). JSON followed.
3. **Camera View 6 (Terrace Interior) Z-Coordinate:**  
   Section 8.1 specifies View 6 at \`x = 15, y = 5, z = 6\` looking south-west. Because Terrace FFL is \`+22.5 ft\`, \`z = 6 ft\` above NGL would place the camera inside the First Floor. Modeled as \`z = 22.5 + 6.0 = 28.5 ft\` (6 ft eye-level above Terrace FFL) so it cleanly frames the open terrace, 3′×3′ skylight curb, and south studio.
4. **Solid Guest/Tenant Wall Placement (\`solid_wall_ff\`):**  
   JSON defines \`y = 15.25 ft, x = 7 to 25 ft\`. Since \`f_guest\` ends at \`y = 15.25\` and \`f_tentry\`/\`f_store\` start at \`y = 15.5\`, the 9″ (\`0.75 ft\`) solid wall is modeled spanning \`y = 14.875..15.625 ft\` centered on \`y = 15.25 ft\` with zero doors.

---

## 2. ASSUMED Items (Section 12 & Section 6 Defaults)

Every unresolved or partially specified architectural item uses the spec default and is tagged \`ASSUMED\` in model metadata:

| Item | Assumed Default Applied | Status |
|---|---|---|
| North road width | 12.14 ft (3.7 m concept claim) | \`ASSUMED\` — unverified |
| Door swings | Inward into rooms; outward for all bathrooms | \`ASSUMED\` |
| Door hardware & frames | 3′-0″ × 7′-0″ teak/flush wood; 2′-6″ × 7′-0″ UPVC/wood bath doors | \`ASSUMED\` |
| Windows (W1, W2, SD1, V1) | Placed on north & west exterior walls (zero openings on east/south) | \`ASSUMED\` |
| Overhead Tanks (OHT_01, OHT_02) | Two vertical cylinders, Ø 4′-6″ × 4′-6″ H (1,000 L each) on mumty roof | \`ASSUMED\` |
| Structural columns & slab depth | Columns omitted; \`TODO_STRUCTURE\` markers placed at 25′×40′ grid bays; 0.5 ft (6″) slab thickness | \`ASSUMED\` |
| Skylight glazing | Clear/tinted tempered glass on 9″ raised masonry curb (3′×3′) over 1BHK dining | \`ASSUMED\` |
| Context neighbour | Generic 3-storey muted massing across the 10 ft west lane for shadow/street framing | \`ASSUMED\` |
| Bath door width (elder access) | Modeled at 2′-6″ as drawn; 2′-9″ recommended for wheelchair/elder access | \`ASSUMED\` / Flagged |
| Entry plinth access | 2′-6″ plinth with steps; 1:12 ramp option NOT added pending owner decision | \`ASSUMED\` / Flagged |

---

## 3. Architectural, Elevation Alignment & Vastu Flags

1. **North & West Elevation Mirroring Fixes (Rev E → Rev G Final):**  
   - **North (Front) Elevation:** Rev E erroneously drew the NW Stair Tower on the left (east). Looking South from the North road, West (\`x = 0\`) is on the **right** and East (\`x = 25\`) is on the **left**. Rev G fixes the North Elevation so the NW Stair Tower + Terracotta Jaali + OHT Screen appear on the **right**, and the Car Gate, 2W Gate, North Balcony, and AC WPC Louvers appear on the **left**.
   - **West (Side) Elevation:** Rev E erroneously drew the Stair Tower on the right (south). Looking East from the 10 ft West lane, North (\`y = 0\`) is on the **left** and South (\`y = 40\`) is on the **right**. Rev G fixes the West Elevation so the NW Stair Tower + Terracotta Jaali + West Tenant Gate appear on the **left**, and the Owner West Entry, Living \`W1\`, Recessed 1BHK West Balcony, and South Studio Hall appear on the **right**.
2. **Vastu Compliance Summary:**  
   - **Compliant:** SW Master Suites, SE Kitchens/Bar, North/West entries, Open North Terrace + Central Skylight.
   - **Deviations (built as drawn):** NW Staircase & twin 1,000 L OHT (+36′-6″); East-edge \`g_bath1\` and \`f_gbath\`. See the full **Vastu Compliance Report** tab or \`vastu_compliance_report.md\`.
3. **Printed Image Dimension Conflicts:**  
   All 7 conflicts from \`image_conflicts\` in \`geometry_rev_g.json\` (store room 6′-9″ fit, west balcony 9′-0″ fit, ground living 9′-7.5″ depth + extension, 1BHK living fitted to 15′-0″×9′-1.5″, open terrace ~539 sq ft combined, residual unlabelled zones) are preserved exactly per JSON, with all dimensions rendered in \`L × B\` format strictly inside the outer 25′×40′ boundary.

---

## 4. Validation Summary (V1–V12)

| Check | Status | Measured Value |
|---|---|---|
${validations.map((v) => `| **${v.id} ${v.check}** | **${v.status}** | ${v.measured} |`).join('\n')}
`;
}
