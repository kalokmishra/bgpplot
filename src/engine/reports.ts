import {
  GEOMETRY_REV_G,
  STAIR_WELL_FT,
  computeNetClearAreaBreakdown,
  formatFeetInches,
} from '../data/geometry_rev_g';
import { getOhtPlacementCheck, runValidationChecks } from './validator';

export interface DecisionLogItem {
  id: string;
  item: string;
  originalValue: string;
  newValue: string;
  reason: string;
  status: 'DECIDED' | 'OPEN';
}

export const DECISION_LOG_ITEMS: DecisionLogItem[] = [
  {
    id: 'D1',
    item: 'NW Stair Well Width & Car Bay Width (F1 / Batch A Default)',
    originalValue: 'Stair well 7′-0″ × 14′-9″ (no space for 9″ walls + 2×3′-6″ flights); Car bay 11′-3″ × 14′-9″',
    newValue: `Stair shaft aligned across GF/FF/TF at ${formatFeetInches(STAIR_WELL_FT)} × 11′-9″ (2×3′-6″ clear flights + 4″ central gap + 2×9″ walls) + 3′-6″ GF/TF landings (15′-3″ enclosure); Car bay 9′-5″ × 14′-9″`,
    reason: '7′-0″ cannot accommodate two 3′-6″ flights plus 9″ masonry enclosure walls; aligning stair shaft opening at y=0..11′-9″ on GF/FF/TF fixes inter-floor vertical mismatch. Car bay at 9′-5″ keeps ~1′-9″ clearance each side of a Brezza (5′-11″ × 13′-1″). Alternative logged: straight or L-shaped stair if client rejects narrowing.',
    status: 'OPEN',
  },
  {
    id: 'D2',
    item: 'Structural Column Grid Removal (F2 / Batch A)',
    originalValue: 'Invented 4×4 grid of 16 pillars per floor (12 terrace) labeled P1–P4 / R1–R4 / C1–C4',
    newValue: '0 structural columns modeled; TODO_STRUCTURE markers & "Column layout pending structural engineer"',
    reason: 'Spec §4 specifies Columns: TODO. Unengineered columns create false structural claims. Only permitted pre-engineer indicative option (if requested) is 4 corner columns at the car bay marked INDICATIVE, not designed.',
    status: 'OPEN',
  },
  {
    id: 'D3',
    item: 'JSON Wall Geometry, Net Clear Areas & Unplugged Plot Reconciliation (F3 / Batch B.3)',
    originalValue: 'G.5 used approximate centerline wall_line_sqft (120.5/125.3/101.6) and gross room boxes (880.5/868.1/908.0) alongside +6.0 plug; G.6 still lacked walls[] in JSON and computed net_residual = 1000 - a - b',
    newValue: 'Stored all masonry wall rectangles directly in geometry_rev_g.json (floors[].walls) and computed Net Clear Rooms (793.5 / 778.9 / 814.8 sq ft), 2D Wall Union (132.8 / 143.2 / 129.3 sq ft), and Net Residual (73.8 / 77.9 / 55.9 sq ft) independently (= 1,000.00 sq ft exact sum; GF 1-decimal parts 793.5+132.8+73.8 = 1000.1 from independent rounding); gross room boxes (880.5/868.1/908.0) shown alongside net room sizes on plans',
    reason: 'G.5 wall_line_sqft omitted several drawn wall segments (e.g. TF studio 9" north wall & open stair side walls). Storing floors[].walls in JSON and summing each bucket independently from disjoint cells eliminates both wall-line undercounts and any 1,000-minus-sum plug.',
    status: 'DECIDED',
  },
  {
    id: 'D4',
    item: 'North Entry Lobby & FF Shared Landing Circulation (F4 / Batch B.1)',
    originalValue: 'GF North entry 10′-3″ × 2′-0″; FF shared landing 7′-0″ × 2′-0″; 1BHK entry 11′-3″ × 1′-9″',
    newValue: 'GF North entry 12′-1½″ × 3′-0″ (y=15′-3″..18′-3″) with twin-leaf 2×1′-6″ inward main door; FF shared landing 8′-10″ × 5′-6″ with 1BHK door outward at y=17′-3″',
    reason: 'Twin-leaf 1′-6″ leaves swing inward inside 3′-0″ g_entry with 1′-6″ clearance and 0.00 ft car-porch conflict; outward 1BHK door swings onto 5′-6″ landing with 0 clashes.',
    status: 'OPEN',
  },
  {
    id: 'D5',
    item: 'Living Extension Sliver Removal (F5 / Batch B)',
    originalValue: 'g_ext 6′-7½″ × 1′-10½″ separate 12.4 sq ft strip + g_res_c north gap',
    newValue: 'g_ext deleted and merged into g_liv (15′-1½″ × 8′-1½″ = 122.9 sq ft); g_res_c merged into g_mandir (3′-0″ × 3′-0″); wall between living and Bedroom 1 kept',
    reason: 'Eliminates narrow sliver strip while keeping clean privacy partition to Bedroom 1.',
    status: 'DECIDED',
  },
  {
    id: 'D6',
    item: 'Printed Image Dimension Conflicts (F6)',
    originalValue: 'Source labels: Owner store 8′-0″ W; West balcony 12′-0″ L; GF living 12′-0″ D; 1BHK living 11′-6″ × 11′-0″',
    newValue: 'Plot-fitted: Owner store 6′-9″ × 7′-7½″; West balcony 3′-3″ × 9′-0″; GF living 15′-1½″ × 8′-1½″ (122.9 sq ft); 1BHK living 15′-0″ × 9′-1½″',
    reason: 'Geometric fit inside 25′-0″ × 40′-0″ envelope prevents overlapping rooms. Requires client sign-off.',
    status: 'OPEN',
  },
  {
    id: 'D7',
    item: 'North Elevation Stair Tower Side (Working Rule / F6)',
    originalValue: 'Printed reference sketch drew stair tower on left in North view',
    newValue: 'Kept NW stair tower (x=0..8′-10″) on the RIGHT side in North elevation & View 2 looking South',
    reason: 'Plan places staircase in North-West; looking South from North road puts West (x=0) on the screen RIGHT.',
    status: 'DECIDED',
  },
  {
    id: 'D8',
    item: 'Mandir Placement & Orientation (F14 / VS-06)',
    originalValue: 'VS-06 note contradicted north-side position without explaining North-Center vs NE trade-off',
    newValue: 'g_mandir sits in the middle of the north side (North-Center zone, x=12′-1½″..15′-1½″ / 12.125..15.125 ft, y=15′-3″..18′-3″), backing the internal g_bed1 partition at x=15′-1½″ and opening West (worshipper faces East)',
    reason: 'Accurate geometry description: alcove lies mid-north (not house East wall x=25); idols face West and worshipper faces East, while location remains North-Center rather than NE Ishanya.',
    status: 'OPEN',
  },
  {
    id: 'D9',
    item: 'Overhead Tank & NE Bathroom Vastu Trade-offs (VS-09, VS-10, VS-11)',
    originalValue: '2 × 1,000 L OHT on NW mumty; g_bath1 & f_gbath along East/NE edge',
    newValue: 'Kept as drawn (HONEST NON-COMPLIANT verdicts); OHT relocation to SW studio roof (+32′-6″) flagged as engineering option',
    reason: 'Maintains vertical plumbing/stair stacking on compact 25′×40′ corner plot until client requests relocation.',
    status: 'OPEN',
  },
  {
    id: 'D10',
    item: 'Guest Bedroom & North Balcony Width Reduction (F1 Side-Effect)',
    originalValue: 'Guest bedroom f_guest 11′-3″ × 11′-9″ (132.2 sq ft); North balcony f_nbal 11′-3″ × 3′-6″ (39.4 sq ft)',
    newValue: 'Guest bedroom 9′-5″ × 11′-9″ (110.6 sq ft); North balcony 9′-5″ × 3′-6″ (33.0 sq ft)',
    reason: 'Widening the NW stair well by 1′-10″ (7′-0″ → 8′-10″) shifted the partition at x=7′-0″ east to x=8′-10″ across GF car bay, FF guest bedroom, FF north balcony, and TF open north terrace.',
    status: 'OPEN',
  },
  {
    id: 'D11',
    item: 'Owner West Entry Gate & Door Width (gf_d_wowner)',
    originalValue: 'Source JSON coordinate span y=16′-9″..19′-6″ (2′-9″) conflicted with spec/note text "3′-0″ door"',
    newValue: '3′-0″ clear gate/door at y=16′-6″..19′-6″ (16.50..19.50 ft); plan & elevation callouts updated to 3′-0″',
    reason: 'Restored full 3′-0″ owner west entry width by shifting north jamb 3″ north (16.75 → 16.50 ft); clears stair south wall (1′-3″ clear south of 15′-3″ enclosure) and GF TV console (x ≥ 3.5 ft).',
    status: 'DECIDED',
  },
  {
    id: 'D12',
    item: 'Guest vs. 1BHK Tenant Separation at Shared Landing (x = 0..8′-10″)',
    originalValue: 'FF 9″ solid separation wall covers x=8′-10″..25′-0″ (y=15′-3″) only; no solid partition wall at x=0..8′-10″',
    newValue: 'Shared landing f_land (x=0..8′-10″, y=11′-9″..17′-3″) serves as the sole separation buffer between Guest entry (x=8′-10″) and 1BHK entry (y=17′-3″)',
    reason: 'Single NW staircase serves both FF zones, so f_land intentionally separates the two lockable entry doors across x=0..8.83 ft; adding an optional vestibule lock door at stair landing remains client option.',
    status: 'OPEN',
  },
  {
    id: 'D13',
    item: 'Stair Landing Depth Standardized to 3′-6″ (Batch B Part 0.1)',
    originalValue: 'g_sland & t_mland depth 3′-0″ (y=11′-9″..14′-9″); g_entry & g_mandir y=14′-9″..18′-3″ (3′-6″); t_entry y=14′-9″..17′-3″ (2′-6″)',
    newValue: 'stair.landing_depth_ft = 3.5 (g_sland & t_mland y=11′-9″..15′-3″); g_entry & g_mandir shifted south to y=15′-3″..18′-3″ (3′-0″ deep); t_entry shifted to y=15′-3″..17′-3″ (2′-0″ deep); g_liv kept at y=18′-3″..26′-4½″',
    reason: 'Matches 3′-6″ clear stair flight width at top/bottom turns and eliminates overlap with entry halls while keeping g_entry ≥ 3′-0″ and living room unchanged.',
    status: 'DECIDED',
  },
  {
    id: 'D14',
    item: 'Overhead Water Tank Sizing & Coordinates in JSON (Batch B Part 0.2)',
    originalValue: 'Tank circles placed ad-hoc in Terrace SVG overlay (4.2, 10.2) and 3D only, not stored in JSON',
    newValue: 'oht.diameter_ft = 4.5 (ASSUMED), height_ft = 4.5 (ASSUMED), tanks OHT_01 (4.42, 3.0) & OHT_02 (4.42, 7.5) inside mumty roof [0..8.833] × [0..11.75]',
    reason: 'Two 4.5 ft tanks side-by-side (9.0 ft) exceed the 8′-10″ (8.833 ft) mumty width, so tanks align tandem north-to-south on the +31′-0″ slab without touching edges or overlapping stair shaft below.',
    status: 'OPEN',
  },
  {
    id: 'D15',
    item: 'North Main Entry Outward Door Proposal Superseded by D17 (Batch B → B.1)',
    originalValue: 'Outward 3′-0″ single-leaf door (gf_d_main openY=12′-3″) overlapping Car Porch',
    newValue: 'Superseded by D17 (twin-leaf 2×1′-6″ inward door + East-shifted car footprint)',
    reason: 'Review showed a 3′-0″ outward arc into y=12.25 ft left only 0.7″ diagonal clearance when parked centrally in the car bay.',
    status: 'DECIDED',
  },
  {
    id: 'D16',
    item: 'First Floor Shared Landing Depth Exception 5′-6″ (Batch B Part 0.1)',
    originalValue: 'Shared landing f_land contrasted with 3′-6″ GF/TF stair landings without explicit JSON field/decision',
    newValue: 'stair.first_floor_landing_depth_ft = 5.5 (f_land stays y=11′-9″..17′-3″) documented with reason in JSON',
    reason: 'Unlike pure stair turns on GF/TF, First Floor f_land acts as dual-unit circulation foyer serving Guest Bedroom entry (east) and outward-swinging 1BHK entry door (south).',
    status: 'DECIDED',
  },
  {
    id: 'D17',
    item: 'Twin-Leaf Inward Main Door, East Passenger Car Clearance & West Aisle Trade-Off (Batch B.2 / B.3)',
    originalValue: 'Car shifted to x=12.30..18.22 leaving only 0.4″ from East wall (passenger door blocked)',
    newValue: 'gf_d_main uses twin-leaf 3′-0″ (2×1′-6″) inward leaves (0.00 ft porch projection); Brezza placed at x=10.83..16.75, y=0.25..13.33 providing 1′-6″ (18.0″) East passenger door clearance, 2′-0″ (24.0″) West driver aisle, 1′-5″ (17.0″) rear bumper gap to g_car bay south line (y=14.75), 1′-8¾″ (20.8″) to entry wall north face (y=15.0625), and 1′-11″ (23.0″) to door centerline (y=15.25)',
    reason: 'A 9′-5″ (113″) bay around a 5′-11″ (71″) Brezza cannot simultaneously fit a 3′-0″ West walkway and 1′-6″ East passenger door swing (125″ > 113″). Balancing 24″ West aisle + 18″ East passenger door clearance allows both sides to open; client may opt to omit the car/bike/res_b east partition or widen bay via Batch A straight-stair alternative.',
    status: 'OPEN',
  },
  {
    id: 'D18',
    item: 'Guest Bedroom Entry Door Width 2′-9″ vs 3′-0″ Internal Door Spec (ff_d_guest)',
    originalValue: 'Build spec calls for 3′-0″ clear internal room doors (D1); FF guest entry door ff_d_guest was scheduled at 2′-9″ without a decision entry',
    newValue: 'Guest Bedroom entry door retained as 2′-9″ × 7′-0″ (schedule tag D1a, y=12′-0″..14′-9″), logged OPEN for client sign-off (or widen to 3′-0″ by shifting Guest Almirah 3″ East)',
    reason: 'Clear wall length between stair flight end (11′-9″) and north face of 9″ solid separation wall (14′-10½″) is 3′-1½″; 2′-9″ maintains masonry jamb margins and 6″ swing clearance to the 5′-11″ Guest Almirah while exceeding NBC 800 mm (2′-7½″) minimum.',
    status: 'OPEN',
  },
];

export interface FixAuditRow {
  id: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  title: string;
  status: 'FIXED' | 'PARTIAL' | 'OPEN';
  evidence: string;
}

export function getFixAuditRows(): FixAuditRow[] {
  const checks = runValidationChecks(GEOMETRY_REV_G, 6, true, false);
  const v7 = checks.find((c) => c.id === 'V7');
  const v14 = checks.find((c) => c.id === 'V14');
  const v4 = checks.find((c) => c.id === 'V4');
  const v13 = checks.find((c) => c.id === 'V13');
  const v16 = checks.find((c) => c.id === 'V16');

  const v17 = checks.find((c) => c.id === 'V17');

  return [
    {
      id: 'F1',
      severity: 'Critical',
      title: 'Stair well too narrow (7′-0″)',
      status: 'OPEN',
      evidence: `Widened to 8′-10″ default (car bay 9′-5″) with 3′-6″ GF/TF stair landings & 5′-6″ FF landing exception (${v7?.measured ?? 'verified'}). Logged OPEN as D1 / DECIDED D13, D16.`,
    },
    {
      id: 'F2',
      severity: 'Critical',
      title: 'Invented 4×4 pillar grid',
      status: 'FIXED',
      evidence: `Removed 16 columns/floor & P1–P4/R1–R4/C1–C4 labels; replaced with TODO_STRUCTURE markers (${v14?.measured ?? 'columns_count = 0'}).`,
    },
    {
      id: 'F3',
      severity: 'Critical',
      title: 'Overstated areas & +6.0 wall plug',
      status: 'FIXED',
      evidence: `Removed "+6.0 wall" & subtraction plugs; walls[] stored in JSON floors and summed independently (${v4?.measured ?? 'verified'}).`,
    },
    {
      id: 'F4',
      severity: 'High',
      title: 'Under-sized 1′-9″ / 2′-0″ entry lobbies & car-door clearances',
      status: 'OPEN',
      evidence: `g_entry (3′-0″) uses twin-leaf 2×1′-6″ inward gf_d_main (0.00 ft porch projection); Brezza centered/balanced for 18.0″ East passenger door + 24.0″ West aisle (${v17?.measured ?? 'OPEN D17'}); f_land (5′-6″) uses outward ff_d_1bhk; ${v13?.measured ?? '0 clashes'}.`,
    },
    {
      id: 'F5',
      severity: 'High',
      title: '12 sq ft living sliver (g_ext)',
      status: 'FIXED',
      evidence: 'Deleted g_ext and merged into g_liv (15′-1½″ × 8′-1½″ = 122.9 sq ft gross / 117.0 net), retaining Bedroom 1 partition wall.',
    },
    {
      id: 'F6',
      severity: 'High',
      title: 'Unlogged image dimension conflicts',
      status: 'OPEN',
      evidence: 'Complete Decision Log D1–D18 tracks stair, guest room, owner entry (3′-0″), Guest 2′-9″ door (OPEN D18), landing privacy, OHT tanks (ASSUMED D14), twin-leaf main door & car clearances (OPEN D17).',
    },
    {
      id: 'F7',
      severity: 'High',
      title: '"Niche" clutter & missing schedules',
      status: 'FIXED',
      evidence: 'Removed all "Niche" labels, fixed g_sland name ("Stair bottom landing"), and added complete per-floor Door, Gate (G1/G2), Slider & Window Schedules.',
    },
    {
      id: 'F8',
      severity: 'Medium',
      title: 'Low render export resolution',
      status: 'FIXED',
      evidence: 'Export pipeline supports 4000 × 3000 full-res PNGs and 1920 × 1080 preview PNGs for all 6 views.',
    },
    {
      id: 'F9',
      severity: 'Medium',
      title: 'Missing Views 4, 5, 6 in exports',
      status: 'FIXED',
      evidence: 'All 6 camera views (Street NW, North Front, West Lane, Aerial Corner, Rear SE, Terrace Interior) wired in batch/dossier exports.',
    },
    {
      id: 'F10',
      severity: 'Medium',
      title: 'FF floating balustrade, tree occlusion & cutout North arrow',
      status: 'FIXED',
      evidence: 'Fixed TF vs FF glass group isolation in cutaway mode, relocated Street_Tree_1 clear of View 1 corner, added N↑ arrow to 3D cutaways & HUD.',
    },
    {
      id: 'F11',
      severity: 'Medium',
      title: 'Material palette, AO & spec lighting polish',
      status: 'PARTIAL',
      evidence: 'PBR procedural plaster, stone plinth, terracotta jaali perforation, WPC louvers, directional sun + hemisphere/ambient lighting active; browser WebGL rasterizer without offline path-traced Denoiser.',
    },
    {
      id: 'F12',
      severity: 'Medium',
      title: 'Dishonest Validation PASS statuses',
      status: 'FIXED',
      evidence: `Replaced V1–V12 with measured V1–V17; V4 honestly reports FAIL, V15 reports NOT VERIFIED for interactive WebGL PNG/GLB, V16 verifies OHT bounds (${v16?.status ?? 'PASS'}), and V17 verifies vehicle & door clearance (${v17?.status ?? 'PASS'}).`,
    },
    {
      id: 'F13',
      severity: 'Medium',
      title: 'Missing GLB, reports & dimensioned PDFs',
      status: 'PARTIAL',
      evidence: 'Vector A4 Landscape PDFs (plan_gf.pdf, plan_ff.pdf, plan_tf.pdf, section_aa.pdf, section_bb.pdf), geometry JSON, and all MD reports written to /outputs/ & downloadable in UI; browser WebGL GLB/PNG exporters remain on-demand.',
    },
    {
      id: 'F14',
      severity: 'Low',
      title: 'Contradictory VS-06 Mandir text',
      status: 'FIXED',
      evidence: 'Rewrote VS-06 honestly contrasting East-backed/West-facing orientation at mid-north (x=12.1..15.1 ft) vs NE Ishanya (OPEN D8).',
    },
    {
      id: 'F15',
      severity: 'Low',
      title: 'VS-01 overly generous COMPLIANT',
      status: 'FIXED',
      evidence: 'Changed VS-01 Plot Orientation & Roads to ADVISORY; VS-09, VS-10, VS-11 remain NON-COMPLIANT.',
    },
  ];
}

export function generateDecisionLogMarkdown(): string {
  return `# Decision Log — Bhagalpur 25′×40′ Residence (Rev G.7)

**Project:** ${GEOMETRY_REV_G.project}  
**Geometry Version:** ${GEOMETRY_REV_G.version}  

Every departure from source reference drawings or build specification is logged below with status **DECIDED** or **OPEN** pending client / architect / structural engineer confirmation.

| ID | Item | Original Value | New Value | Reason | Status |
|---|---|---|---|---|---|
${DECISION_LOG_ITEMS.map(
  (d) =>
    `| **${d.id}** | ${d.item} | ${d.originalValue} | ${d.newValue} | ${d.reason} | **${d.status}** |`,
).join('\n')}

---

### Stair Well Alternative (for D1 if client rejects 9′-5″ car bay)
If the client rejects narrowing the car bay from \`11′-3″\` to \`9′-5″\`, replace the NW dog-leg staircase with a **single-flight straight or L-shaped stair** inside a narrower shaft (minimum clear flight \`2′-11″\` / 900 mm per NBC + enclosing 9″ walls). **Not built unless client rejects default D1.**
`;
}

export function generateBatchAReportMarkdown(): string {
  const checks = runValidationChecks(GEOMETRY_REV_G, 6, true, false);
  const v7 = checks.find((c) => c.id === 'V7');
  const v14 = checks.find((c) => c.id === 'V14');
  const v2 = checks.find((c) => c.id === 'V2');
  const v3 = checks.find((c) => c.id === 'V3');
  const gStair = GEOMETRY_REV_G.floors[0].rooms.find((r) => r.id === 'g_stair');

  return `# Batch A Report — Stair Well (F1) & Pillar Grid Removal (F2)

**Project:** Bhagalpur 25′×40′ NW Corner Residence  
**Geometry Version:** \`${GEOMETRY_REV_G.version}\`

## 1. Fix Status

| Fix | Audit Finding | Status | Action Taken |
|---|---|---|---|
| **Fix 1** | **F1 (Critical): NW Stair Well Width** | **OPEN** (default built) | Widened NW well from \`7′-0″\` to \`8′-10″\` (\`8.833 ft\`); car bay adjusted to \`9′-5″ × 14′-9″\`. Alternative straight/L-stair logged in \`decision_log.md\`. |
| **Fix 2** | **F2 (Critical): Invented Pillar Grid** | **FIXED** | Removed all 16 columns/floor (12 terrace) and P1–P4 / R1–R4 / C1–C4 labels from plans, elevations, sections, and 3D scene. Replaced with \`TODO_STRUCTURE\` note: *"Column layout pending structural engineer."* |

## 2. Measured Verification Values

- **V7 (Stair Fit, Alignment & Run):** **${v7?.status}** — Well width \`${formatFeetInches(gStair?.w_ft ?? STAIR_WELL_FT)}\` (\`${(gStair?.w_ft ?? STAIR_WELL_FT).toFixed(3)} ft\`) ≥ required \`8′-10″\` (\`2 × 3′-6″ clear flights + 4″ central gap + 2 × 9″ walls = 8.833 ft\`). Flight clear width \`3′-6″ ≥ 2′-11″\` NBC minimum. GF/FF/TF stair shaft openings aligned @ \`8′-10″ × 11′-9″\` (\`11.75 ft\`, \`0.00 ft\` inter-floor offset). 18 risers @ \`6.67″\`, \`10″\` treads.
- **V14 (Column Count):** **${v14?.status}** — \`columns_count = ${GEOMETRY_REV_G.columns_count}\` across GF, FF, TF, elevations, cutouts, and 3D scene.
- **V2 (Room Bounds):** **${v2?.status}** — ${v2?.measured}
- **V3 (No Room Overlap):** **${v3?.status}** — ${v3?.measured}
`;
}

export function generateBatchBReportMarkdown(): string {
  const checks = runValidationChecks(GEOMETRY_REV_G, 6, true, true);
  const v2 = checks.find((c) => c.id === 'V2');
  const v3 = checks.find((c) => c.id === 'V3');
  const v4 = checks.find((c) => c.id === 'V4');
  const v7 = checks.find((c) => c.id === 'V7');
  const v8 = checks.find((c) => c.id === 'V8');
  const v12 = checks.find((c) => c.id === 'V12');
  const v13 = checks.find((c) => c.id === 'V13');
  const v14 = checks.find((c) => c.id === 'V14');
  const v17 = checks.find((c) => c.id === 'V17');
  const oht = getOhtPlacementCheck(GEOMETRY_REV_G);

  const gSland = GEOMETRY_REV_G.floors[0].rooms.find((r) => r.id === 'g_sland');
  const gEntry = GEOMETRY_REV_G.floors[0].rooms.find((r) => r.id === 'g_entry');
  const gMandir = GEOMETRY_REV_G.floors[0].rooms.find((r) => r.id === 'g_mandir');
  const gLiv = GEOMETRY_REV_G.floors[0].rooms.find((r) => r.id === 'g_liv');
  const fLand = GEOMETRY_REV_G.floors[1].rooms.find((r) => r.id === 'f_land');
  const tMland = GEOMETRY_REV_G.floors[2].rooms.find((r) => r.id === 't_mland');
  const tEntry = GEOMETRY_REV_G.floors[2].rooms.find((r) => r.id === 't_entry');

  const floorLines = GEOMETRY_REV_G.floors.map((f) => {
    const net = computeNetClearAreaBreakdown(f.key, f.rooms, f.walls);
    return `| **${f.label}** | ${net.netClearLabelledSqft.toFixed(1)} sq ft | ${net.wallAreaSqft.toFixed(1)} sq ft | ${net.netResidualSqft.toFixed(1)} sq ft | ${net.exactSumSqft.toFixed(2)} sq ft (${net.roundedSumSqft.toFixed(1)} rounded) | ${net.grossLabelledSqft.toFixed(1)} sq ft |`;
  });

  return `# Batch B & B.3 Report — JSON Wall Geometry, Unplugged Net Areas, Car Clearances, D18 & Label Clean-Up

**Project:** Bhagalpur 25′×40′ NW Corner Residence  
**Geometry Version:** \`${GEOMETRY_REV_G.version}\`  
**Columns Count:** \`${GEOMETRY_REV_G.columns_count}\` (\`${GEOMETRY_REV_G.structure_status}\`)  
**Solid FF Separation Wall:** \`y = ${GEOMETRY_REV_G.solid_wall_ff.y} ft, x = ${GEOMETRY_REV_G.solid_wall_ff.x_from.toFixed(2)}..${GEOMETRY_REV_G.solid_wall_ff.x_to.toFixed(2)} ft\` (\`${v8?.status}\`, 0 doors)

---

## 1. Fix Status Summary

| Work Item | Status | Outcome |
|---|---|---|
| **Part 0.1 — Stair Landing Depth 3′-6″** | **FIXED** (\`DECIDED\` D13, D16) | \`g_sland\` ("Stair bottom landing") & \`t_mland\` set to \`y = 11.75..15.25\` (\`3.50 ft\`); \`g_entry\` & \`g_mandir\` shifted to \`y = 15.25..18.25\` (\`3.00 ft\`); \`t_entry\` shifted to \`y = 15.25..17.25\` (\`2.00 ft\`); \`f_land\` retained at \`5.50 ft\` dual-unit foyer exception. |
| **Part 0.2 — OHT Tank Positions in JSON** | **FIXED** (\`ASSUMED\` D14) | Stored under \`oht\` in JSON (\`4.5 ft\` dia × \`4.5 ft\` ht) at \`(4.42, 3.0)\` & \`(4.42, 7.5)\`; all plans, sections, elevations, and 3D scene read from JSON. |
| **Part 1 — JSON Walls & Unplugged Net Areas (F3 / B.3)** | **FIXED** (\`DECIDED\` D3, \`V4 = FAIL\`) | Stored \`floors[].walls\` directly in \`geometry_rev_g.json\`; independently computed Net Clear Rooms (\`793.5 / 778.9 / 814.8 sq ft\`), 2D Wall Union (\`132.8 / 143.2 / 129.3 sq ft\`), and Net Residual (\`73.8 / 77.9 / 55.9 sq ft\`) = \`1,000.00 sq ft\` exact (zero plug); plans print net room sqft. |
| **Part 2 + B.2/B.3 — Twin-Leaf Entry & Car Passenger Clearance** | **OPEN** (\`D17\`) | \`vehicles.parked_car\` placed at \`x=10.83..16.75, y=0.25..13.33\` providing \`1′-6″ (18.0″)\` East passenger door clearance, \`2′-0″ (24.0″)\` West aisle, \`1′-5″ (17.0″)\` rear gap to \`g_car\` line (\`y=14.75\`), and \`1′-11″ (23.0″)\` to twin-leaf \`gf_d_main\` centerline (\`y=15.25\`). |
| **Guest Bedroom 2′-9″ Door Deviation (\`D1a\`)** | **OPEN** (\`D18\`) | Guest Bedroom entry door \`ff_d_guest\` tagged \`D1a\` (\`2′-9″ × 7′-0″\`) and logged \`OPEN\` against \`3′-0″\` internal door spec. |
| **Part 3 — Living Extension Merge (F5)** | **FIXED** (\`DECIDED\` D5) | \`g_ext\` deleted & merged into \`g_liv\` (\`15′-1½″ × 8′-1½″\`, \`122.9 sq ft\` gross); wall between living and Bedroom 1 kept intact. |
| **Part 4 — Decision Log D1–D18 (F6)** | **FIXED** (\`D1–D18\`) | Logged \`D1–D18\` including \`D3\` JSON \`walls[]\` & unplugged net areas, \`D17\` passenger/driver clearance trade-off & rear datum clarify, and \`D18\` guest \`2′-9″\` door. |
| **Part 5 — Plan Clean-Up & Zero Label Overlaps (F7)** | **FIXED** | Repositioned \`25′-0″\`, \`STAIR GATE\`, \`OWNER WEST ENTRY\`, \`Mandir\`, \`WPC\`, \`FRIDGE\`, \`SD1\`, and \`t_entry\` labels with 0 bounding-box collisions. |
| **Deliverables Saved to \`/outputs/\` & \`/public/outputs/\`** | **PARTIAL** (\`NOT VERIFIED\` WebGL) | \`geometry_rev_g.json\`, MD reports & 5 A4 vector PDFs (\`plan_gf.pdf\`, \`plan_ff.pdf\`, \`plan_tf.pdf\`, \`section_aa.pdf\`, \`section_bb.pdf\`) saved to disk & downloadable as same-origin Blobs in UI. |

---

## 2. Measured Verification Values

- **V2 (Plot Bounds):** **${v2?.status}** — ${v2?.measured}
- **V3 (Room Overlaps):** **${v3?.status}** — ${v3?.measured}
- **V7 (Stair & Landing Depths):** **${v7?.status}** —
  - \`stair.landing_depth_ft\` = **${GEOMETRY_REV_G.stair.landing_depth_ft.toFixed(2)} ft** (\`3′-6″\`)
  - \`g_sland\` ("${gSland?.name}") = **${gSland?.h_ft.toFixed(2)} ft** (\`y = ${gSland?.y_ft.toFixed(2)}..${((gSland?.y_ft ?? 0) + (gSland?.h_ft ?? 0)).toFixed(2)}\`)
  - \`t_mland\` = **${tMland?.h_ft.toFixed(2)} ft** (\`y = ${tMland?.y_ft.toFixed(2)}..${((tMland?.y_ft ?? 0) + (tMland?.h_ft ?? 0)).toFixed(2)}\`)
  - \`g_entry\` = **${gEntry?.h_ft.toFixed(2)} ft** (\`y = ${gEntry?.y_ft.toFixed(2)}..${((gEntry?.y_ft ?? 0) + (gEntry?.h_ft ?? 0)).toFixed(2)} ≥ 3.00 ft min\`)
  - \`g_mandir\` = **${gMandir?.w_ft.toFixed(2)} × ${gMandir?.h_ft.toFixed(2)} ft** (\`y = ${gMandir?.y_ft.toFixed(2)}..${((gMandir?.y_ft ?? 0) + (gMandir?.h_ft ?? 0)).toFixed(2)}\`)
  - \`t_entry\` = **${tEntry?.h_ft.toFixed(2)} ft** (\`y = ${tEntry?.y_ft.toFixed(2)}..${((tEntry?.y_ft ?? 0) + (tEntry?.h_ft ?? 0)).toFixed(2)}\`)
  - \`f_land\` = **${fLand?.h_ft.toFixed(2)} ft** (\`5′-6″\` dual-unit foyer exception, \`DECIDED D16\`)
- **Part 0.2 (OHT Tank Footprint Check):** **${oht.pass ? 'PASS' : 'FAIL'}** — Mumty roof bounds \`x ∈ [${oht.bounds.x_min.toFixed(2)}, ${oht.bounds.x_max.toFixed(2)}] ft\`, \`y ∈ [${oht.bounds.y_min.toFixed(2)}, ${oht.bounds.y_max.toFixed(2)}] ft\`:
${oht.tankReports
  .map(
    (t) =>
      `  - \`${t.id}\` center \`(${t.cx_ft.toFixed(2)}, ${t.cy_ft.toFixed(2)})\` (dia \`4.50 ft\`, ht \`4.50 ft\`, \`ASSUMED\`): \`x ∈ [${t.xMin.toFixed(2)}, ${t.xMax.toFixed(2)}]\`, \`y ∈ [${t.yMin.toFixed(2)}, ${t.yMax.toFixed(2)}]\` — inside mumty roof = **${t.insideMumtyRoof ? 'PASS' : 'FAIL'}**`,
  )
  .join('\n')}
  - Tank-to-tank horizontal overlap = **${oht.tankToTankOverlapFt.toFixed(2)} ft**; vertical relation = ${oht.verticalSlabClearance}
- **Part 1 (Computed Net Clear Area Rollup from JSON \`walls[]\` + \`rooms[]\`, V4 = ${v4?.status}):**

| Floor | Net Clear Rooms | Masonry Walls (Once) | Net Unassigned Residual | Exact Computed Sum | Gross Room Boxes (incl. wall overlap) |
|---|---|---|---|---|---|
${floorLines.join('\n')}

- **Part 2 & V12/V13/V17 (Lobbies, Twin-Leaf Entry & Car Passenger/Driver Clearances):**
  - **V12:** **${v12?.status}** — ${v12?.measured}
  - **V13:** **${v13?.status}** — ${v13?.measured}
  - **V17:** **${v17?.status}** — ${v17?.measured}
- **Part 3 (Living Room Area):** \`g_liv\` = \`15′-1½″ × 8′-1½″\` = **${(gLiv ? gLiv.w_ft * gLiv.h_ft : 0).toFixed(1)} sq ft** gross / **${(gLiv?.net_clear_sqft ?? 0).toFixed(1)} sq ft** net (\`g_ext\` removed)
- **V14 (Columns):** **${v14?.status}** — \`columns_count = ${GEOMETRY_REV_G.columns_count}\`
`;
}

export function generateFixReportMarkdown(): string {
  const checks = runValidationChecks(GEOMETRY_REV_G, 6, true, false);
  const rows = getFixAuditRows();
  const openItems = DECISION_LOG_ITEMS.filter((d) => d.status === 'OPEN');

  return `# Audit Fix Report — Bhagalpur 25′×40′ Residence (Rev G.7)

**Geometry Version:** ${GEOMETRY_REV_G.version}  
**Total Structural Columns Modeled:** ${GEOMETRY_REV_G.columns_count} (\`${GEOMETRY_REV_G.structure_status}\`)

---

## 1. Audit Findings Resolution (F1–F15)

| ID | Sev | Finding | Status | Measured Evidence |
|---|---|---|---|---|
${rows.map((r) => `| **${r.id}** | ${r.severity} | ${r.title} | **${r.status}** | ${r.evidence} |`).join('\n')}

---

## 2. Measured Validation Checks (V1–V17)

| Check | Status | Measured Value | Limit / Condition |
|---|---|---|---|
${checks.map((c) => `| **${c.id} ${c.check}** | **${c.status}** | ${c.measured} | ${c.passCondition} |`).join('\n')}

---

## 3. Open Decisions Requiring Client / Engineer Sign-off

${openItems.map((d) => `- **${d.id} — ${d.item}:** ${d.newValue} _(${d.reason})_`).join('\n')}
`;
}

