# Batch B Report — Landings, OHT Tanks, Areas, Lobbies, Decision Log & Plan Clean-Up

**Project:** Bhagalpur 25′×40′ NW Corner Residence  
**Geometry Version:** `Rev G.4 — Batch B (3′-6″ landings, JSON OHT tanks, area/wall-line rollup, outward main door, D1–D16)`  
**Columns Count:** `0` (`TODO_STRUCTURE — Column layout pending structural engineer.`)  
**Solid FF Separation Wall:** `y = 15.25 ft, x = 8.83..25.00 ft` (`PASS`, 0 doors)

---

## 1. Fix Status Summary

| Work Item | Status | Outcome |
|---|---|---|
| **Part 0.1 — Stair Landing Depth 3′-6″** | **FIXED** (`DECIDED` D13, D16) | `g_sland` & `t_mland` set to `y = 11.75..15.25` (`3.50 ft`); `g_entry` & `g_mandir` shifted to `y = 15.25..18.25` (`3.00 ft`); `t_entry` shifted to `y = 15.25..17.25` (`2.00 ft`); `f_land` retained at `5.50 ft` dual-unit foyer exception. |
| **Part 0.2 — OHT Tank Positions in JSON** | **FIXED** (`ASSUMED` D14) | Stored under `oht` in JSON (`4.5 ft` dia × `4.5 ft` ht) at `(4.42, 3.0)` & `(4.42, 7.5)`; all plans, sections, elevations, and 3D scene read from JSON. |
| **Part 1 — Area Reporting & Wall Lines (F3)** | **FIXED** (`V4 = FAIL` honest) | Plan headers report **Labelled**, **Hatched Residual**, **Total**, and **Wall-Line Masonry Area** separately; all `"+X wall band"` plugs removed. |
| **Part 2 — Lobbies & Outward Swing Clearance (F4)** | **FIXED** (`DECIDED` D15) | `g_entry` (`3′-0″`) main door swings outward North onto Car Porch (`0.7″+` clear of SUV at `x=11.45..17.45`); `f_land` (`5′-6″`) receives outward 1BHK door with 0 clashes. |
| **Part 3 — Living Extension Merge (F5)** | **FIXED** (`DECIDED` D5) | `g_ext` deleted & merged into `g_liv` (`15′-1½″ × 8′-1½″ = 122.9 sq ft`); wall between living and Bedroom 1 kept intact. |
| **Part 4 — Decision Log D1–D16 (F6)** | **FIXED** (`D1–D16`) | Logged `D1–D16` including `D8` mid-north Mandir correction, `D10` guest room shrink, `D11` owner 3′-0″ entry, `D12` shared landing, `D13–D16` Batch B updates. |
| **Part 5 — Plan Clean-Up & Schedules (F7)** | **FIXED** | 0 `"Niche"` labels remaining; Owner West Entry label fixed to `3′-0″`; complete Door, Gate (`G1`/`G2`), Slider & Window Schedules rendered on all 3 plans. |
| **Deliverables Saved to `/outputs/`** | **PARTIAL** (`NOT VERIFIED` WebGL) | `geometry_rev_g.json`, MD reports & A4 vector PDFs (`plan_gf.pdf`, `plan_ff.pdf`, `plan_tf.pdf`, `section_aa.pdf`, `section_bb.pdf`) written to `/outputs/`. 3D PNG/GLB renders require browser WebGL export. |

---

## 2. Measured Verification Values

- **V2 (Plot Bounds):** **PASS** — 39 labelled rooms + 18 unassigned residuals (57 total) + solid_wall_ff all within [0, 25] × [0, 40]
- **V3 (Room Overlaps):** **PASS** — 0 overlaps across GF, FF, Terrace
- **V7 (Stair & Landing Depths):** **PASS** —
  - `stair.landing_depth_ft` = **3.50 ft** (`3′-6″`)
  - `g_sland` = **3.50 ft** (`y = 11.75..15.25`)
  - `t_mland` = **3.50 ft** (`y = 11.75..15.25`)
  - `g_entry` = **3.00 ft** (`y = 15.25..18.25 ≥ 3.00 ft min`)
  - `g_mandir` = **3.00 × 3.00 ft** (`y = 15.25..18.25`)
  - `t_entry` = **2.00 ft** (`y = 15.25..17.25`)
  - `f_land` = **5.50 ft** (`5′-6″` dual-unit foyer exception, `DECIDED D16`)
- **Part 0.2 (OHT Tank Footprint Check):** **PASS** — Mumty roof bounds `x ∈ [0.00, 8.83] ft`, `y ∈ [0.00, 11.75] ft`:
  - `OHT_01` center `(4.42, 3.00)` (dia `4.50 ft`, ht `4.50 ft`, `ASSUMED`): `x ∈ [2.17, 6.67]`, `y ∈ [0.75, 5.25]` — inside mumty roof = **PASS**
  - `OHT_02` center `(4.42, 7.50)` (dia `4.50 ft`, ht `4.50 ft`, `ASSUMED`): `x ∈ [2.17, 6.67]`, `y ∈ [5.25, 9.75]` — inside mumty roof = **PASS**
  - Tank-to-tank horizontal overlap = **0.00 ft**; vertical relation = Supported on +31′-0″ mumty roof slab above stair shaft (z=31.0..35.5 ft; 0.00 ft intrusion into stair opening)
- **Part 1 (Per-Floor Area & Wall-Line Rollup, V4 = FAIL):**

| Floor | Labelled Area | Hatched Residual Area | Total (Labelled + Residual) | Masonry Wall-Line Area |
|---|---|---|---|---|
| **Ground floor** | 880.5 sq ft | 117.8 sq ft | 998.3 sq ft | 120.5 sq ft |
| **First floor** | 868.1 sq ft | 126.3 sq ft | 994.4 sq ft | 125.3 sq ft |
| **Terrace floor** | 908.0 sq ft | 92.0 sq ft | 1000.0 sq ft | 101.6 sq ft |

- **Part 2 & V12/V13 (Lobbies & Door Swings):** **PASS / PASS** — g_entry = 3′-0″ (3.00 ft, gf_d_main outward to y=12.25 ft) · f_land = 5′-6″ (5.50 ft, ff_d_1bhk outward to y=14.25 ft) · t_entry = 2′-0″ (2.00 ft); 0 clashes across 17 hinged doors (min furniture clearance 1.2″)
- **Part 3 (Living Room Area):** `g_liv` = `15′-1½″ × 8′-1½″` = **122.9 sq ft** (`g_ext` removed)
- **V14 (Columns):** **PASS** — `columns_count = 0`
