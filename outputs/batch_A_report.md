# Batch A Report — Stair Well (F1) & Pillar Grid Removal (F2)

**Project:** Bhagalpur 25′×40′ NW Corner Residence  
**Geometry Version:** `Rev G.6 — Batch B.2 (Net Clear Area Reconciliation to 1,000.0 sq ft, East Car Passenger Clearance 1′-6″, D18 Guest Door 2′-9″, Overlap-Free Plan Labels)`

## 1. Fix Status

| Fix | Audit Finding | Status | Action Taken |
|---|---|---|---|
| **Fix 1** | **F1 (Critical): NW Stair Well Width** | **OPEN** (default built) | Widened NW well from `7′-0″` to `8′-10″` (`8.833 ft`); car bay adjusted to `9′-5″ × 14′-9″`. Alternative straight/L-stair logged in `decision_log.md`. |
| **Fix 2** | **F2 (Critical): Invented Pillar Grid** | **FIXED** | Removed all 16 columns/floor (12 terrace) and P1–P4 / R1–R4 / C1–C4 labels from plans, elevations, sections, and 3D scene. Replaced with `TODO_STRUCTURE` note: *"Column layout pending structural engineer."* |

## 2. Measured Verification Values

- **V7 (Stair Fit, Alignment & Run):** **PASS** — Well width `8′-10″` (`8.833 ft`) ≥ required `8′-10″` (`2 × 3′-6″ clear flights + 4″ central gap + 2 × 9″ walls = 8.833 ft`). Flight clear width `3′-6″ ≥ 2′-11″` NBC minimum. GF/FF/TF stair shaft openings aligned @ `8′-10″ × 11′-9″` (`11.75 ft`, `0.00 ft` inter-floor offset). 18 risers @ `6.67″`, `10″` treads.
- **V14 (Column Count):** **PASS** — `columns_count = 0` across GF, FF, TF, elevations, cutouts, and 3D scene.
- **V2 (Room Bounds):** **PASS** — 39 labelled rooms + 18 unassigned residuals (57 total) + solid_wall_ff all within [0, 25] × [0, 40]
- **V3 (No Room Overlap):** **PASS** — 0 overlaps across GF, FF, Terrace
