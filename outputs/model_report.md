# Model Report — Bhagalpur 25′×40′ NW Corner Residence (Rev G.7)

**Project:** 25 x 40 ft NW corner residence, Bhagalpur, Bihar (Rev G.7, Batch B.3)  
**Source of Truth:** `geometry_rev_g.json` (Rev G.7 — Batch B.3 (JSON Wall Geometry & Unplugged Net Clear Area Reconciliation))  
**Structure Status:** TODO_STRUCTURE — Column layout pending structural engineer. (0 columns modeled)  
**Status:** Concept & audit-remediated stage (not for permits or construction until engineer issues columns & client signs OPEN items)

---

## 1. Computed Net Clear Area Breakdown (Derived from JSON `walls[]` + `rooms[]`, Zero Plug)

- **Ground floor:** Net clear rooms = **793.5 sq ft** + Masonry walls (counted once) = **132.8 sq ft** + Net unassigned residual = **73.8 sq ft** = **1000.00 sq ft exact** (1000.1 from 1-decimal parts; gross room boxes = 880.5 sq ft)
- **First floor:** Net clear rooms = **778.9 sq ft** + Masonry walls (counted once) = **143.2 sq ft** + Net unassigned residual = **77.9 sq ft** = **1000.00 sq ft exact** (1000.0 from 1-decimal parts; gross room boxes = 868.1 sq ft)
- **Terrace floor:** Net clear rooms = **814.8 sq ft** + Masonry walls (counted once) = **129.3 sq ft** + Net unassigned residual = **55.9 sq ft** = **1000.00 sq ft exact** (1000.0 from 1-decimal parts; gross room boxes = 908.0 sq ft)

> **Note on V4:** Every level partitions the 25′×40′ plot to **1,000.00 sq ft** directly from `floors[].walls` and `floors[].rooms` without any `1000 − a − b` plug. **V4 remains FAIL** honestly solely because net unassigned setback pockets (**73.8 / 77.9 / 55.9 sq ft**) remain > 0 awaiting architect designation.

---

## 2. Structural & Stairwell Remediation (Batch A + Batch B Carry-Over)

1. **Stair Well Widened to 8′-10″ & Aligned Across Floors (F1 — OPEN D1, D10, D13, D16):**  
   - Two clear flights @ `3′-6″` = `7′-0″`  
   - Central gap = `4″` (`0.333 ft`)  
   - Two 9″ enclosing brick walls = `1′-6″` (`1.500 ft`)  
   - Total well width = **8′-10″ (8.833 ft)**; stair shaft opening aligned identically at **y = 0..11′-9″ (11.75 ft)** across GF (`g_stair`), FF (`f_stair`), and TF (`t_mumty`).  
   - **Landings (Batch B Part 0.1):** GF bottom stair landing (`g_sland`, "Stair bottom landing") & TF mumty landing (`t_mland`) set to **3′-6″** (`y = 11′-9″..15′-3″`); FF shared landing (`f_land`) held at **5′-6″** (`y = 11′-9″..17′-3″`) as dual-unit guest/1BHK buffer (DECIDED, D16).
   - Side-effects logged: GF car bay narrowed to **9′-5″ × 14′-9″** (D1); FF guest bedroom narrowed to **9′-5″ × 11′-9″ (110.6 sq ft gross)** and north balcony to **9′-5″ × 3′-6″** (D10).
2. **Zero Invented Pillars (F2 — FIXED):**  
   - All 16 columns/floor (12 terrace) and labels `P1–P4`, `R1–R4`, `C1–C4` removed from plans, elevations, sections, cutouts, and 3D model.  
   - Replaced strictly with `TODO_STRUCTURE` note: *"Column layout pending structural engineer."*
3. **Overhead Water Tanks Grounded in JSON (`oht`, Batch B Part 0.2):**  
   - Two circular tanks (`4.5 ft` diameter × `4.5 ft` high, `ASSUMED` D14): OHT_01 at (4.42, 3.00), OHT_02 at (4.42, 7.50), seated one behind the other inside mumty roof `[0..8.833] × [0..11.75]` ft (zero stair opening clash).

---

## 3. Vehicle Door Clearances, Guest 2′-9″ Door & Plan Clean-Up (Batch B.2 / B.3)

- **Parked Vehicle Footprint & East Passenger Door Clearance (OPEN D17):** Parked Brezza footprint stored in JSON `vehicles.parked_car` at `x = 10.83..16.75 ft, y = 0.25..13.33 ft`, providing **1′-6″ (18.0″)** East passenger-side door clearance, **2′-0″ (24.0″)** West driver/side aisle, **1′-5″ (17.0″)** rear gap to the `g_car` bay south line (`y = 14.75`), and **1′-11″ (23.0″)** to the twin-leaf `gf_d_main` centerline (`y = 15.25`) with `0.00 ft` porch intrusion. Client trade-off between West aisle width and East door clearance is logged OPEN in `D17`.
- **Guest Bedroom Door (`ff_d_guest`, OPEN D18):** Scheduled as **D1a (2′-9″ × 7′-0″)** and logged OPEN against the `3′-0″` internal door spec.
- **Owner West Entry (`gf_d_wowner`):** Restored to **3′-0″** (`y = 16′-6″..19′-6″`, labeled `OWNER WEST ENTRY 3′-0″`, D11).
- **FF Shared Landing (`f_land`):** **5′-6″** deep separation buffer across `x = 0..8′-10″` (D12); 1BHK apartment entry `D1` at `y = 17′-3″` swings outward onto landing (zero tread or foyer clash).
- **Living Extension Merged (F5 — FIXED):** Eliminated `g_ext` strip cleanly into `g_liv` (**15′-1½″ × 8′-1½″ = 122.9 sq ft gross**), retaining the partition wall to Bedroom 1.
- **Plan Clean-Up (F7 — FIXED):** `g_sland` corrected to `"Stair bottom landing"`; all `"Niche"` wording removed; floor plans print calculated net clear room areas alongside exact `floors[].walls` totals with zero label collisions.

---

## 4. Validation Summary (V1–V17)

| Check | Status | Measured Value |
|---|---|---|
| **V1 Plot size** | **PASS** | 25′-0″ × 40′-0″ (1000 sq ft) |
| **V2 Room bounds (labelled / residual)** | **PASS** | 39 labelled rooms + 18 unassigned residuals (57 total) + solid_wall_ff all within [0, 25] × [0, 40] |
| **V3 No room overlap** | **PASS** | 0 overlaps across GF, FF, Terrace |
| **V4 Floor area (net clear reconciliation)** | **FAIL** | GF: 793.5 net + 132.8 walls + 73.8 res = 1000.00 exact · FF: 778.9 net + 143.2 walls + 77.9 res = 1000.00 exact · TF: 814.8 net + 129.3 walls + 55.9 res = 1000.00 exact — Derived from JSON walls[]+rooms[] without subtraction plug; FAIL solely because unassigned net residual pockets (73.8 / 77.9 / 55.9 sq ft) remain > 0 |
| **V5 Floor heights** | **PASS** | Plinth +2.5 ft · FFL1 +12.5 ft · Terrace +22.5 ft |
| **V6 Parapet** | **PASS** | Parapet top at z = +26.0 ft (3.5 ft above +22.5 ft terrace) |
| **V7 Stair fit, 3′-6″ landings & shaft alignment (F1 / Batch B)** | **PASS** | Well 8′-10″ ≥ req 8′-10″ · GF/FF/TF shafts aligned @ 8′-10″ × 11′-9″ (0.00 ft offset) · GF/TF landings = 3′-6″ / 3′-6″ (15′-3″ enclosure) · FF shared landing = 5′-6″ |
| **V8 Guest/tenant solid wall** | **PASS** | y = 15.25 ft, x = 8′-10″ (8.83 ft) to 25′-0″, 9″ solid brick, 0 openings |
| **V9 Blank walls (East & South)** | **PASS** | 0 openings found across all 31 scheduled openings & gates on x = 25 and y = 40 |
| **V10 Street gates & boundary entries** | **PASS** | Car gate (north, x 9–18 ft) · 2W gate (north, x 19–24.5 ft) · West entry (y 16.5–19.5 ft) |
| **V11 North elevation & View 2 orientation** | **PASS** | Forward (0,0,+1) × Up (0,1,0) = (−1,0,0) right vector; x = 0..8.83 ft projects to +screenRight (RIGHT side) |
| **V12 Lobby depth & door swing clearance (F4 / Batch B.1)** | **PASS** | g_entry = 3′-0″ (3.00 ft, twin-leaf gf_d_main openY=16.75 ft, 1.50 ft interior clear, 0.00 ft car-bay projection) · f_land = 5′-6″ (5.50 ft, ff_d_1bhk outward to y=14.25 ft) · t_entry = 2′-0″ (2.00 ft) |
| **V13 Door swings & furniture clearance** | **PASS** | 0 clashes across 17 hinged doors (min furniture clearance 1.2″) |
| **V14 Structural column guard (F2 / Batch A)** | **PASS** | columns_count = 0 in model/plans/elevations/cutouts (TODO_STRUCTURE — Column layout pending structural engineer.) |
| **V15 Deliverables & /outputs bundle (F13 / Batch B.1)** | **NOT VERIFIED** | /outputs/ & /public/outputs/ JSON, MD reports & 5 A4 plan/section PDFs built & downloadable in UI; 3D WebGL PNG/GLB browser captures (6 views) remain NOT VERIFIED in headless server check |
| **V16 OHT footprint inside mumty roof (Batch B 0.2)** | **PASS** | OHT_01 @ (4.42, 3.00): x[2.17..6.67] y[0.75..5.25] · OHT_02 @ (4.42, 7.50): x[2.17..6.67] y[5.25..9.75] ⊂ [0..8.83] × [0..11.75], tank overlap = 0.00 ft |
| **V17 Vehicle door clearances & north entry access (D17)** | **PASS** | Brezza [10.83..16.75] × [0.25..13.33] inside g_car · East passenger clear = 18.0″ (1′-6″) · West aisle = 24.0″ (2′-0″) · Rear gap: 17.0″ (1′-5″) to g_car line (y=14.75) / 23.0″ (1′-11″) to door centerline (y=15.25) · Porch projection = 0.00 ft (OPEN D17) |

