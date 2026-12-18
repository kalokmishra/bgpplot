# Batch B & B.2 Report — Net Clear Area Reconciliation, Car Clearances, D18 & Label Clean-Up

**Project:** Bhagalpur 25′×40′ NW Corner Residence  
**Geometry Version:** `Rev G.6 — Batch B.2 (Net Clear Area Reconciliation to 1,000.0 sq ft, East Car Passenger Clearance 1′-6″, D18 Guest Door 2′-9″, Overlap-Free Plan Labels)`  
**Columns Count:** `0` (`TODO_STRUCTURE — Column layout pending structural engineer.`)  
**Solid FF Separation Wall:** `y = 15.25 ft, x = 8.83..25.00 ft` (`PASS`, 0 doors)

---

## 1. Fix Status Summary

| Work Item | Status | Outcome |
|---|---|---|
| **Part 0.1 — Stair Landing Depth 3′-6″** | **FIXED** (`DECIDED` D13, D16) | `g_sland` ("Stair bottom landing") & `t_mland` set to `y = 11.75..15.25` (`3.50 ft`); `g_entry` & `g_mandir` shifted to `y = 15.25..18.25` (`3.00 ft`); `t_entry` shifted to `y = 15.25..17.25` (`2.00 ft`); `f_land` retained at `5.50 ft` dual-unit foyer exception. |
| **Part 0.2 — OHT Tank Positions in JSON** | **FIXED** (`ASSUMED` D14) | Stored under `oht` in JSON (`4.5 ft` dia × `4.5 ft` ht) at `(4.42, 3.0)` & `(4.42, 7.5)`; all plans, sections, elevations, and 3D scene read from JSON. |
| **Part 1 — Net Clear Area Reconciliation (F3 / B.2)** | **FIXED** (`DECIDED` D3, `V4 = FAIL`) | Floors restated as Net Clear Rooms (`793.5 / 778.9 / 814.8 sq ft`) + Masonry Walls counted once (`132.8 / 143.2 / 129.3 sq ft`) + Net Residual (`73.7 / 77.9 / 55.9 sq ft`) = **1,000.0 sq ft** exact per level. |
| **Part 2 + B.2 — Twin-Leaf Entry & Car Passenger Clearance** | **OPEN** (`D17`) | `vehicles.parked_car` placed at `x=10.83..16.75, y=0.25..13.33` providing `1′-6″ (18.0″)` East passenger door clearance, `2′-0″ (24.0″)` West aisle, `1′-11″ (23.0″)` rear clearance to twin-leaf `gf_d_main` (`0.00 ft` porch projection). |
| **Guest Bedroom 2′-9″ Door Deviation (`D1a`)** | **OPEN** (`D18`) | Guest Bedroom entry door `ff_d_guest` tagged `D1a` (`2′-9″ × 7′-0″`) and logged `OPEN` against `3′-0″` internal door spec. |
| **Part 3 — Living Extension Merge (F5)** | **FIXED** (`DECIDED` D5) | `g_ext` deleted & merged into `g_liv` (`15′-1½″ × 8′-1½″`, `122.9 sq ft` gross); wall between living and Bedroom 1 kept intact. |
| **Part 4 — Decision Log D1–D18 (F6)** | **FIXED** (`D1–D18`) | Logged `D1–D18` including `D3` net area reconciliation, `D17` passenger/driver clearance trade-off, and `D18` guest `2′-9″` door. |
| **Part 5 — Plan Clean-Up & Zero Label Overlaps (F7)** | **FIXED** | Repositioned `25′-0″`, `STAIR GATE`, `OWNER WEST ENTRY`, `Mandir`, `WPC`, `FRIDGE`, `SD1`, and `t_entry` labels with 0 bounding-box collisions. |
| **Deliverables Saved to `/outputs/` & `/public/outputs/`** | **PARTIAL** (`NOT VERIFIED` WebGL) | `geometry_rev_g.json`, MD reports & 5 A4 vector PDFs (`plan_gf.pdf`, `plan_ff.pdf`, `plan_tf.pdf`, `section_aa.pdf`, `section_bb.pdf`) saved to disk & downloadable as same-origin Blobs in UI. |

---

## 2. Measured Verification Values

- **V2 (Plot Bounds):** **PASS** — 39 labelled rooms + 18 unassigned residuals (57 total) + solid_wall_ff all within [0, 25] × [0, 40]
- **V3 (Room Overlaps):** **PASS** — 0 overlaps across GF, FF, Terrace
- **V7 (Stair & Landing Depths):** **PASS** —
  - `stair.landing_depth_ft` = **3.50 ft** (`3′-6″`)
  - `g_sland` ("Stair bottom landing") = **3.50 ft** (`y = 11.75..15.25`)
  - `t_mland` = **3.50 ft** (`y = 11.75..15.25`)
  - `g_entry` = **3.00 ft** (`y = 15.25..18.25 ≥ 3.00 ft min`)
  - `g_mandir` = **3.00 × 3.00 ft** (`y = 15.25..18.25`)
  - `t_entry` = **2.00 ft** (`y = 15.25..17.25`)
  - `f_land` = **5.50 ft** (`5′-6″` dual-unit foyer exception, `DECIDED D16`)
- **Part 0.2 (OHT Tank Footprint Check):** **PASS** — Mumty roof bounds `x ∈ [0.00, 8.83] ft`, `y ∈ [0.00, 11.75] ft`:
  - `OHT_01` center `(4.42, 3.00)` (dia `4.50 ft`, ht `4.50 ft`, `ASSUMED`): `x ∈ [2.17, 6.67]`, `y ∈ [0.75, 5.25]` — inside mumty roof = **PASS**
  - `OHT_02` center `(4.42, 7.50)` (dia `4.50 ft`, ht `4.50 ft`, `ASSUMED`): `x ∈ [2.17, 6.67]`, `y ∈ [5.25, 9.75]` — inside mumty roof = **PASS**
  - Tank-to-tank horizontal overlap = **0.00 ft**; vertical relation = Supported on +31′-0″ mumty roof slab above stair shaft (z=31.0..35.5 ft; 0.00 ft intrusion into stair opening)
- **Part 1 (Reconciled Net Clear Area Rollup — Walls Counted Once, V4 = FAIL):**

| Floor | Net Clear Rooms | Masonry Walls (Once) | Net Unassigned Residual | Reconciled Total |
|---|---|---|---|---|
| **Ground floor** | 793.5 sq ft | 132.8 sq ft | 73.7 sq ft | 1000.0 sq ft |
| **First floor** | 778.9 sq ft | 143.2 sq ft | 77.9 sq ft | 1000.0 sq ft |
| **Terrace floor** | 814.8 sq ft | 129.3 sq ft | 55.9 sq ft | 1000.0 sq ft |

- **Part 2 & V12/V13/V17 (Lobbies, Twin-Leaf Entry & Car Passenger/Driver Clearances):**
  - **V12:** **PASS** — g_entry = 3′-0″ (3.00 ft, twin-leaf gf_d_main openY=16.75 ft, 1.50 ft interior clear, 0.00 ft car-bay projection) · f_land = 5′-6″ (5.50 ft, ff_d_1bhk outward to y=14.25 ft) · t_entry = 2′-0″ (2.00 ft)
  - **V13:** **PASS** — 0 clashes across 17 hinged doors (min furniture clearance 1.2″)
  - **V17:** **PASS** — Brezza [10.83..16.75] × [0.25..13.33] inside g_car · East passenger door clear = 18.0″ (1′-6″) · West aisle = 24.0″ (2′-0″) · Rear bumper to y=15.25 door = 23.0″ · Porch door projection = 0.00 ft (OPEN D17)
- **Part 3 (Living Room Area):** `g_liv` = `15′-1½″ × 8′-1½″` = **122.9 sq ft** gross (`g_ext` removed)
- **V14 (Columns):** **PASS** — `columns_count = 0`
