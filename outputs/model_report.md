# Model Report — Bhagalpur 25′×40′ NW Corner Residence (Rev G.4)

**Project:** 25 x 40 ft NW corner residence, Bhagalpur, Bihar (Rev G.4, Batch B)  
**Source of Truth:** `geometry_rev_g.json` (Rev G.4 — Batch B (3′-6″ landings, JSON OHT tanks, area/wall-line rollup, outward main door, D1–D16))  
**Structure Status:** TODO_STRUCTURE — Column layout pending structural engineer. (0 columns modeled)  
**Status:** Concept & audit-remediated stage (not for permits or construction until engineer issues columns & client signs OPEN items)

---

## 1. Honest Area Breakdown (F3 / Batch B — Wall Lines Computed, Zero Plug)

- **Ground floor:** Labelled rooms = **880.5 sq ft** · Hatched residual = **117.8 sq ft** · Total (Labelled + Residual) = **998.3 sq ft** · Drawn masonry wall-line footprint = **120.5 sq ft**
- **First floor:** Labelled rooms = **868.1 sq ft** · Hatched residual = **126.3 sq ft** · Total (Labelled + Residual) = **994.4 sq ft** · Drawn masonry wall-line footprint = **125.3 sq ft**
- **Terrace floor:** Labelled rooms = **908.0 sq ft** · Hatched residual = **92.0 sq ft** · Total (Labelled + Residual) = **1000.0 sq ft** · Drawn masonry wall-line footprint = **101.6 sq ft**

> **Note on V4:** Validation check **V4 stays FAIL** honestly because First Floor JSON room rectangles total **994.4 sq ft** (< 995 sq ft without any wall plug) and **117.8 / 126.3 / 92.0 sq ft** across the three levels remain hatched residuals awaiting architect designation.

---

## 2. Structural & Stairwell Remediation (Batch A + Batch B Carry-Over)

1. **Stair Well Widened to 8′-10″ & Aligned Across Floors (F1 — OPEN D1, D10, D13, D16):**  
   - Two clear flights @ `3′-6″` = `7′-0″`  
   - Central gap = `4″` (`0.333 ft`)  
   - Two 9″ enclosing brick walls = `1′-6″` (`1.500 ft`)  
   - Total well width = **8′-10″ (8.833 ft)**; stair shaft opening aligned identically at **y = 0..11′-9″ (11.75 ft)** across GF (`g_stair`), FF (`f_stair`), and TF (`t_mumty`).  
   - **Landings (Batch B Part 0.1):** GF stair foyer (`g_sland`) & TF mumty landing (`t_mland`) set to **3′-6″** (`y = 11′-9″..15′-3″`); FF shared landing (`f_land`) held at **5′-6″** (`y = 11′-9″..17′-3″`) as dual-unit guest/1BHK buffer (DECIDED, D16).
   - Side-effects logged: GF car bay narrowed to **9′-5″ × 14′-9″** (D1); FF guest bedroom narrowed to **9′-5″ × 11′-9″ (110.6 sq ft)** and north balcony to **9′-5″ × 3′-6″** (D10).
2. **Zero Invented Pillars (F2 — FIXED):**  
   - All 16 columns/floor (12 terrace) and labels `P1–P4`, `R1–R4`, `C1–C4` removed from plans, elevations, sections, cutouts, and 3D model.  
   - Replaced strictly with `TODO_STRUCTURE` note: *"Column layout pending structural engineer."*
3. **Overhead Water Tanks Grounded in JSON (`oht`, Batch B Part 0.2):**  
   - Two circular tanks (`4.5 ft` diameter × `4.5 ft` high, `ASSUMED` D14): OHT_01 at (4.42, 3.00), OHT_02 at (4.42, 7.50), seated one behind the other inside mumty roof `[0..8.833] × [0..11.75]` ft (zero stair opening clash).

---

## 3. Circulation, Sliver & Plan Clean-Up (F4–F7, Batch B)

- **North Entry Lobby (`g_entry`) & Owner West Entry (`gf_d_wowner`):** `g_entry` shifted to `y = 15′-3″..18′-3″` (**3′-0″** deep) with main front door `D1` (`gf_d_main`) swinging **outward onto the Car Porch** (`y = 15′-3″ → 12′-3″`, clearing the parked car; D15); Owner west entry restored to **3′-0″** (`y = 16′-6″..19′-6″`, labeled `OWNER WEST ENTRY 3′-0″`, D11).
- **FF Shared Landing (`f_land`):** **5′-6″** deep separation buffer across `x = 0..8′-10″` (D12); 1BHK apartment entry `D1` at `y = 17′-3″` swings outward onto landing (zero tread or foyer clash).
- **Living Extension Merged (F5 — FIXED):** Eliminated `g_ext` strip cleanly into `g_liv` (**15′-1½″ × 8′-1½″ = 122.9 sq ft**), retaining the partition wall to Bedroom 1.
- **Plan Clean-Up (F7 — FIXED):** All `"Niche"` wording removed; complete opening schedules (`D1/D2/GT`, `G1/G2`, `SD1/SD2`, `W1/W2/W3`) rendered per floor matching every drawn opening.

---

## 4. Validation Summary (V1–V16)

| Check | Status | Measured Value |
|---|---|---|
| **V1 Plot size** | **PASS** | 25′-0″ × 40′-0″ (1000 sq ft) |
| **V2 Room bounds (labelled / residual)** | **PASS** | 39 labelled rooms + 18 unassigned residuals (57 total) + solid_wall_ff all within [0, 25] × [0, 40] |
| **V3 No room overlap** | **PASS** | 0 overlaps across GF, FF, Terrace |
| **V4 Floor area (honest audit)** | **FAIL** | GF: 880.5 labelled + 117.8 residual = 998.3 sq ft (wall lines: 120.5 sq ft) · FF: 868.1 labelled + 126.3 residual = 994.4 sq ft (wall lines: 125.3 sq ft) · TF: 908.0 labelled + 92.0 residual = 1000.0 sq ft (wall lines: 101.6 sq ft) — FAIL: FF total 994.4 < 995 & unassigned residuals remain |
| **V5 Floor heights** | **PASS** | Plinth +2.5 ft · FFL1 +12.5 ft · Terrace +22.5 ft |
| **V6 Parapet** | **PASS** | Parapet top at z = +26.0 ft (3.5 ft above +22.5 ft terrace) |
| **V7 Stair fit, 3′-6″ landings & shaft alignment (F1 / Batch B)** | **PASS** | Well 8′-10″ ≥ req 8′-10″ · GF/FF/TF shafts aligned @ 8′-10″ × 11′-9″ (0.00 ft offset) · GF/TF landings = 3′-6″ / 3′-6″ (15′-3″ enclosure) · FF shared landing = 5′-6″ |
| **V8 Guest/tenant solid wall** | **PASS** | y = 15.25 ft, x = 8′-10″ (8.83 ft) to 25′-0″, 9″ solid brick, 0 openings |
| **V9 Blank walls (East & South)** | **PASS** | 0 openings found across all 31 scheduled openings & gates on x = 25 and y = 40 |
| **V10 Street gates & boundary entries** | **PASS** | Car gate (north, x 9–18 ft) · 2W gate (north, x 19–24.5 ft) · West entry (y 16.5–19.5 ft) |
| **V11 North elevation & View 2 orientation** | **PASS** | Forward (0,0,+1) × Up (0,1,0) = (−1,0,0) right vector; x = 0..8.83 ft projects to +screenRight (RIGHT side) |
| **V12 Lobby depth & outward door swing clearance (F4 / Batch B)** | **PASS** | g_entry = 3′-0″ (3.00 ft, gf_d_main outward to y=12.25 ft) · f_land = 5′-6″ (5.50 ft, ff_d_1bhk outward to y=14.25 ft) · t_entry = 2′-0″ (2.00 ft) |
| **V13 Door swings & furniture clearance** | **PASS** | 0 clashes across 17 hinged doors (min furniture clearance 1.2″) |
| **V14 Structural column guard (F2 / Batch A)** | **PASS** | columns_count = 0 in model/plans/elevations/cutouts (TODO_STRUCTURE — Column layout pending structural engineer.) |
| **V15 Deliverables & /outputs bundle (F13 / Batch B)** | **NOT VERIFIED** | /outputs/ JSON, MD reports & A4 plan/section PDFs built by script; 3D WebGL PNG/GLB browser captures (6 views) remain NOT VERIFIED in headless server check |
| **V16 OHT footprint inside mumty roof (Batch B 0.2)** | **PASS** | OHT_01 @ (4.42, 3.00): x[2.17..6.67] y[0.75..5.25] · OHT_02 @ (4.42, 7.50): x[2.17..6.67] y[5.25..9.75] ⊂ [0..8.83] × [0..11.75], tank overlap = 0.00 ft |
