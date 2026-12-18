# Build Specification: Bhagalpur 25′×40′ NW Corner Residence (Rev G)

**Purpose.** Build a realistic 3D model and photoreal renders of the residence from this specification. The model must match the 2D plans in `Bhagalpur_25x40_Rev_G_Image_Design.html`. Geometry data is in `geometry_rev_g.json` in the same folder; that file is the source of truth for every room rectangle. If this document and the JSON disagree, the JSON wins and you must note the conflict.

**Status.** Concept stage. Not a construction drawing. Several items are unresolved and are listed in section 12. Do not invent values for them. Use the default listed, mark it `ASSUMED` in the model metadata, and report it.

---

## 1. Deliverables

1. **3D model** (`.skp` or `.blend` or `.rvt`, one file), with every element grouped and named per section 10.
2. **Still renders**, 5 views (section 8), each at 4000 × 3000 px, PNG, sRGB, plus a 1920 × 1080 preview of each.
3. **Plan and section exports** from the model: one plan per floor at 1/8″ = 1′-0″ with dimensions, and two sections (A–A north–south, B–B east–west) through the stair.
4. **Model report** (`model_report.md`): list of assumptions, unresolved items, and any deviation from this spec with a reason.
5. **Validation output** (section 11) as a pass/fail table.

---

## 2. Units, coordinate system and reference frame

- Model units: **feet** internally. Export and display in feet-inches (`25′-0″`).
- Origin: **north-west plot corner, at NGL (z = 0)**.
- **+x = east**, **+y = south**, **+z = up**.
- The plot occupies x ∈ [0, 25], y ∈ [0, 40].
- North road is at **y = 0** (north edge). West lane is at **x = 0** (west edge, 10 ft wide, outside the plot).
- The true north arrow in the render scene points to **−y**.

---

## 3. Site and levels

| Item | Value | Source / status |
|---|---|---|
| Plot | 25′-0″ × 40′-0″ (1,000 sq ft), corner | Plans |
| North road | at north edge, width to confirm | Concept says 3.7 m (~12 ft); unverified |
| West lane | 10 ft wide | Plans |
| Neighbours | blank party walls on east and south | Plans |
| Ground level (NGL) | z = 0 | |
| Plinth top | z = 2.5 ft (+2′-6″) | Plans |
| First floor level (FFL 1) | z = 12.5 ft (+12′-6″) | Plans |
| Terrace level | z = 22.5 ft (+22′-6″) | Plans |
| Parapet top | z = 26.0 ft (+26′-0″) | Elevation |
| Stair mumty top | z = 31.0 ft (+31′-0″) | Elevation |
| Hall roof (south studio) | z = 32.5 ft (+32′-6″) | Elevation |
| OHT top | z = 36.5 ft (+36′-6″) | Elevation |

Floor-to-floor height is **10′-0″** (ground to first and first to terrace).

---

## 4. Wall system

| Wall type | Thickness | Material (default) | Used for |
|---|---|---|---|
| External | 9″ (0.75 ft) | Fly-ash brick, plastered | All plot-boundary walls |
| Internal | 4½″ (0.375 ft) | Brick or AAC, plastered | Partitions |
| Guest/tenant separation | 9″ solid, **no door** | Solid brick, plastered | First floor, line y = 15.25 ft, x = 7 to 25 ft |

- Plot-boundary walls on the east and south are **blank** (no openings).
- Wall heights come from the JSON `wall_height_ft` field: 9.5 ft for rooms, 3.5 ft parapets for open and balcony areas.
- Height from the slab to the underside of the next floor is 9.5 ft (10 ft floor-to-floor less 0.5 ft slab).

---

## 5. Floor plans (room schedule)

Rooms are sized to the dimensions printed on the Rev E images. Where the printed sizes cannot fit inside the 25 × 40 ft plot, the size is shortened and the conflict is listed in section 12. `residual` rows are areas the images do not label; they keep each floor's total near 1,000 sq ft and should be modelled as walls or circulation until the architect labels them.

### Ground floor (Plinth +2′-6″, FFL ±0′-0″ NGL) — total 998 sq ft, unlabelled residual 118 sq ft

| ID | Room | x (ft) | y (ft) | Length × breadth | Area (sq ft) | Kind | Wall ht (ft) | Source |
|---|---|---|---|---|---|---|---|---|
| g_stair | Staircase (NW) | 0 | 0 | 14′-9″ × 7′-0″ | 103 | stair | 9.5 | 7′-0″ × 14′-9″ on image |
| g_car | Brezza car bay | 7 | 0 | 14′-9″ × 11′-3″ | 166 | car | 9.5 | 11′-3″ × 14′-9″ on image |
| g_bike | Bullet + Activa bay | 19.125 | 0 | 7′-8″ × 5′-10″ | 45 | car | 9.5 | 5′-10.5″ × 7′-7.5″ on image |
| g_bath1 | Attached bath 1 | 20.5 | 7.625 | 6′-9″ × 4′-6″ | 30 | wet | 9.5 | 4′-6″ × 6′-9″ on image |
| g_entry | North main entry hall | 0 | 14.75 | 10′-3″ × 2′-0″ | 20 | circ | 9.5 | North main entry 3′-0″ |
| g_mandir | Mandir (NE) | 10.25 | 14.75 | 3′-0″ × 2′-0″ | 6 | pooja | 9.5 | 3′-0″ × 2′-0″ on image |
| g_liv | Living + dining | 0 | 16.75 | 13′-3″ × 9′-8″ | 128 | living | 9.5 | 13′-3″ wide; image says 12′-0″ deep, only 9′-7.5″ fits |
| g_ext | Living extension | 13.25 | 16.75 | 6′-8″ × 1′-10″ | 12 | living | 9.5 | Gap between living and bedroom 1 |
| g_bed1 | Bedroom 1 (queen) | 15.125 | 14.75 | 9′-10″ × 8′-8″ | 85 | bed | 9.5 | 9′-10.5″ × 8′-7.5″ on image |
| g_pass | Passage | 13.25 | 23.375 | 11′-9″ × 3′-0″ | 35 | circ | 9.5 | 3′-0″ passage on image |
| g_master | Master bedroom SW (king) | 0 | 26.375 | 11′-3″ × 11′-0″ | 124 | bed | 9.5 | 11′-3″ × 11′-0″ on image |
| g_bath2 | Common bath 2 | 11.25 | 26.375 | 7′-8″ × 4′-3″ | 32 | wet | 9.5 | 4′-3″ × 7′-7.5″ on image |
| g_ots | OTS wash shaft | 11.25 | 34 | 4′-3″ × 3′-0″ | 13 | vent | 9.5 | 4′-3″ × 3′-0″ on image |
| g_kit | Kitchen (SE) | 15.5 | 26.375 | 11′-0″ × 7′-3″ | 80 | wet | 9.5 | 7′-3″ × 11′-0″ on image |
| g_res_s | Unassigned (south of master) | 0 | 37.375 | 11′-3″ × 2′-8″ | 30 | residual | 0 | not labelled |
| g_res_k | Unassigned (south of kitchen) | 15.5 | 37.375 | 7′-3″ × 2′-8″ | 19 | residual | 0 | not labelled |
| g_res_e | Unassigned (kitchen east) | 22.75 | 26.375 | 13′-8″ × 2′-3″ | 31 | residual | 0 | not labelled |
| g_res_o | Unassigned (south of OTS) | 11.25 | 37 | 4′-3″ × 3′-0″ | 13 | residual | 0 | not labelled |
| g_res_c | Unassigned (north gap) | 13.25 | 14.75 | 2′-0″ × 1′-10″ | 4 | residual | 0 | not labelled |
| g_res_w | Unassigned (car/bike wall) | 18.25 | 0 | 7′-8″ × 0′-10″ | 7 | residual | 0 | not labelled |
| g_res_b | Unassigned (bath 1 west) | 18.25 | 7.625 | 7′-2″ × 2′-3″ | 16 | residual | 0 | not labelled |

### First floor (FFL +12′-6″) — total 994 sq ft, unlabelled residual 130 sq ft

| ID | Room | x (ft) | y (ft) | Length × breadth | Area (sq ft) | Kind | Wall ht (ft) | Source |
|---|---|---|---|---|---|---|---|---|
| f_stair | Staircase (NW) | 0 | 0 | 14′-9″ × 7′-0″ | 103 | stair | 9.5 | Top of GF→FF flights |
| f_land | Shared landing | 0 | 14.75 | 7′-0″ × 2′-0″ | 14 | circ | 9.5 | Guest and 1BHK entries |
| f_nbal | North balcony | 7 | 0 | 11′-3″ × 3′-6″ | 39 | bal | 3.5 | 11′-3″ × 3′-6″ on image |
| f_ac | AC / utility nook | 18.25 | 0 | 4′-6″ × 3′-6″ | 16 | util | 9.5 | 4′-6″ × 3′-6″ on image |
| f_guest | Guest bedroom (king) | 7 | 3.5 | 11′-9″ × 11′-3″ | 132 | bed | 9.5 | 11′-3″ × 11′-10.5″ on image |
| f_gbath | Attached guest bath | 20.5 | 3.5 | 7′-0″ × 4′-6″ | 32 | wet | 9.5 | 4′-6″ × 7′-0″ on image |
| f_tea | Tea / wardrobe | 18.25 | 10.5 | 4′-6″ × 4′-6″ | 20 | store | 9.5 | 4′-6″ × 4′-6″ on image |
| f_tentry | 1BHK entry | 7 | 15.5 | 11′-3″ × 1′-9″ | 20 | circ | 9.5 | Tenant entry from landing |
| f_store | Owner store room | 18.25 | 15.5 | 7′-8″ × 6′-9″ | 51 | store | 9.5 | Image says 8′-0″ × 7′-7.5″; only 6′-9″ fits |
| f_wbal | Recessed west balcony | 0 | 17.25 | 9′-0″ × 3′-3″ | 29 | bal | 3.5 | Image says 3′-3″ × 12′-0″; only 9′-0″ fits |
| f_tliv | 1BHK living + dining | 3.25 | 17.25 | 15′-0″ × 9′-2″ | 137 | living | 9.5 | Image says 11′-6″ × 11′-0″ (154 sq ft incl. throat); dimensions as fitted |
| f_throat | Kitchen throat (3′-0″) | 18.25 | 23.125 | 6′-9″ × 3′-3″ | 22 | circ | 9.5 | 3′-0″ throat on image |
| f_bed | 1BHK bedroom SW (king) | 0 | 26.375 | 11′-3″ × 11′-0″ | 124 | bed | 9.5 | 11′-3″ × 11′-0″ on image |
| f_bath | 1BHK bath | 11.25 | 26.375 | 7′-8″ × 4′-3″ | 32 | wet | 9.5 | 4′-3″ × 7′-7.5″ on image |
| f_ots | OTS wash shaft | 11.25 | 34 | 4′-3″ × 3′-0″ | 13 | vent | 9.5 | 4′-3″ × 3′-0″ on image |
| f_kit | 1BHK kitchen (SE) | 15.5 | 26.375 | 11′-0″ × 7′-3″ | 80 | wet | 9.5 | 7′-3″ × 11′-0″ on image |
| f_res_s | Unassigned (south of bedroom) | 0 | 37.375 | 11′-3″ × 2′-8″ | 30 | residual | 0 | not labelled |
| f_res_k | Unassigned (south of kitchen) | 15.5 | 37.375 | 7′-3″ × 2′-8″ | 19 | residual | 0 | not labelled |
| f_res_e | Unassigned (kitchen east) | 22.75 | 26.375 | 13′-8″ × 2′-3″ | 31 | residual | 0 | not labelled |
| f_res_o | Unassigned (south of OTS) | 11.25 | 37 | 4′-3″ × 3′-0″ | 13 | residual | 0 | not labelled |
| f_res_a | Unassigned (AC nook east) | 22.75 | 0 | 3′-6″ × 2′-3″ | 8 | residual | 0 | not labelled |
| f_res_g | Unassigned (guest bath west) | 18.25 | 3.5 | 7′-0″ × 2′-3″ | 16 | residual | 0 | not labelled |
| f_res_t | Unassigned (tea east) | 22.75 | 10.5 | 4′-9″ × 2′-3″ | 11 | residual | 0 | not labelled |
| f_res_l | Unassigned (landing gap) | 0 | 16.75 | 7′-0″ × 0′-6″ | 4 | residual | 0 | not labelled |

### Terrace floor (FFL +22′-6″) — total 1000 sq ft, unlabelled residual 92 sq ft

| ID | Room | x (ft) | y (ft) | Length × breadth | Area (sq ft) | Kind | Wall ht (ft) | Source |
|---|---|---|---|---|---|---|---|---|
| t_mumty | Stair mumty (NW) + OHT | 0 | 0 | 14′-9″ × 7′-0″ | 103 | stair | 9.5 | Two 1,000 L tanks on roof, top +36′-6″ |
| t_entry | Terrace entry | 0 | 14.75 | 7′-0″ × 2′-6″ | 18 | open | 3.5 | Open landing |
| t_open | Open north & central terrace | 7 | 0 | 26′-4″ × 18′-0″ | 475 | open | 3.5 | Image: ~511 sq ft; geometry gives ~475 sq ft here |
| t_west | Open west terrace | 0 | 17.25 | 9′-2″ × 7′-0″ | 64 | open | 3.5 | Planters, open to sky |
| t_studio | Terrace hall / studio SW (queen) | 0 | 26.375 | 11′-3″ × 11′-0″ | 124 | bed | 9.5 | 11′-3″ × 11′-0″ on image |
| t_bath | Terrace bath | 11.25 | 26.375 | 7′-8″ × 4′-3″ | 32 | wet | 9.5 | 4′-3″ × 7′-7.5″ on image |
| t_ots | OTS shaft hood | 11.25 | 34 | 4′-3″ × 3′-0″ | 13 | vent | 9.5 | 4′-3″ × 3′-0″ on image |
| t_bar | Bar / future kitchenette SE | 15.5 | 26.375 | 11′-0″ × 7′-3″ | 80 | wet | 9.5 | 7′-3″ × 11′-0″ on image |
| t_res_s | Unassigned (south of studio) | 0 | 37.375 | 11′-3″ × 2′-8″ | 30 | residual | 0 | not labelled |
| t_res_k | Unassigned (south of bar) | 15.5 | 37.375 | 7′-3″ × 2′-8″ | 19 | residual | 0 | not labelled |
| t_res_e | Unassigned (bar east) | 22.75 | 26.375 | 13′-8″ × 2′-3″ | 31 | residual | 0 | not labelled |
| t_res_o | Unassigned (south of OTS) | 11.25 | 37 | 4′-3″ × 3′-0″ | 13 | residual | 0 | not labelled |

**Notes on the schedule**

- The 9″ solid guest/tenant wall is in the JSON as `solid_wall_ff`. It is a wall, not a room. Draw it at y = 15.25 ft, x = 7 to 25 ft.
- `residual` rows are unlabelled. Model them as plain floor, not as rooms with furniture.
- Skylight curb (3′×3′, raised ~9 in) is in the JSON as `skylight_tf`. Its position on the terrace is approximate.

---

## 6. Openings, doors, gates and windows

Openings are only partly defined in the source drawings. Place the items below where stated. For the rest, use the default in the table and mark it `ASSUMED`.

### 6.1 Gates (defined)

| Gate | Edge | Position (ft) | Size | Type |
|---|---|---|---|---|
| Car gate | north | x 7.4 to 17.6 | 10′-4½″ wide × 5′-6″ high | Sliding MS, slatted, powder-coated dark grey |
| 2W gate | north | x 19.0 to 24.5 | 5′-0″ wide × 5′-6″ high | Swing or sliding MS |
| Owner west entry gate | west | y 16.75 to 19.5 | 3′-0″ wide | Metal gate to the door |

### 6.2 Doors (default unless stated)

| Tag | Size (W × H) | Type | Location |
|---|---|---|---|
| Main entry (north) | 3′-0″ × 7′-0″ | Teak-finish wood, side panel optional | North foyer, from car porch |
| Owner west entry | 3′-0″ × 7′-0″ | Wood | Ground living, west wall |
| Internal door | 3′-0″ × 7′-0″ | Flush, painted | Bedrooms, guest, store |
| Bath door | 2′-6″ × 7′-0″ | UPVC or painted wood | All baths (see elder note in section 12) |
| 1BHK entry | 3′-0″ × 7′-0″ | Wood | First floor, from shared landing |
| Guest entry | 3′-0″ × 7′-0″ | Wood | First floor, from landing |
| Terrace door | 3′-0″ × 7′-0″ | Wood | Mumty to open terrace |

Door swings: swing inward into rooms, except bath doors which swing outward (`ASSUMED`).

### 6.3 Windows and sliding doors (default)

| Tag | Size (W × H) | Type | Location |
|---|---|---|---|
| Sliding door (SD1) | 6′-0″ × 7′-0″ | Aluminium or UPVC sliding | North balcony, west balcony, terrace hall |
| Window (W1) | 5′-0″ × 4′-6″ | UPVC casement | Living, west wall |
| High-sill window (W2) | 4′-0″ × 2′-6″, sill at 6′-6″ | Frosted | Bedroom north or west |
| Ventilator (V1) | 2′-0″ × 2′-0″ | Louvered | Each bath, high on the outer wall |

Windows on the west façade (lane side) get a **24″ deep horizontal chajja** above. Put the same on the north façade above the car gate and the guest balcony.

---

## 7. Materials and colour

Use these as the default palette. Colours are hex in sRGB.

| Element | Material | Colour (hex) | Finish / notes |
|---|---|---|---|
| External walls | Plaster on brick | `#F7F1E6` | Warm off-white, weathered texture, low gloss |
| Internal walls | Plaster | `#FFFFFF` | Matte |
| Plinth | Dark stone cladding | `#44403C` | Irregular stone slab, hint of grey |
| Terracotta jaali panels | Fired clay screen | `#9A3412` with `#FED7AA` pattern | Circular pattern cut-outs, see section 9 |
| WPC louvers | Wood-plastic composite | `#B7791F` | Vertical slats, 2″ pitch |
| Car and 2W gates | Powder-coated MS | `#475569` / `#334155` | Vertical slats |
| Glass railings | Clear glass, frameless | `#BAE6FD` at 55% opacity | Thin black or none for frameless |
| Window frames | UPVC / aluminium | `#1E293B` | Dark grey |
| Chajja (projecting sun shade) | Concrete | `#1F2937` | Flat soffit |
| Roof tiles (terrace) | Cool-roof tile | `#D6D3D1` | Light, high solar reflectance |
| Terrace parapet cap | Concrete | `#CBD5E1` | |
| OHT screen | Louvered MS | `#1E293B` | Horizontal slats |
| Floor, living and bedroom | Vitrified tile 600×600 | `#F5F0E6` | Matt |
| Floor, bath and kitchen | Anti-skid tile | `#E0E7EE` | |
| Floor, terrace | Outdoor tile | `#E7E5E4` | |
| Furniture: fabric | Sofa | `#E7E5E4` / `#57534E` frame | |
| Furniture: wood | Beds, wardrobes, dining | `#78350F` / `#B45309` | Teak-tone |
| Bed linen | Beds | `#DDEFD9` with `#166534` headboard | |
| Kitchen counter | Granite | `#E5E7EB` | |
| Sanitary | Ceramic | `#FFFFFF` | |
| Greenery | Planters, trees | `#166534` / `#86EFAC` | |
| Skylight curb | Glass | `#BAE6FD` at 50% | |

**Room tints in the 2D plans** (for consistency in the plan export): living `#FBEFD2`, bedroom `#DDEFD9`, bath `#CFE6F0`, kitchen `#F8D3BC`, store `#E9E3F3`, balcony `#F3E2C7`, stair `#E7E2D6`, car `#E5E7EB`, open `#FFFFFF`, vent `#BFE3F2`, pooja `#FCD9A8`, utility `#E2E8F0`.

---

## 8. Camera views, lighting and render settings

### 8.1 Camera views (match the five reference images)

| # | Name | Position (ft) | Target (ft) | Lens | Notes |
|---|---|---|---|---|---|
| 1 | NW street eye-level | x = −40, y = −60, z = 5.5 | x = 12, y = 20, z = 12 | 35 mm equivalent | Shows north front and west lane |
| 2 | North front | x = 12.5, y = −70, z = 6 | x = 12.5, y = 20, z = 14 | 50 mm | Frontal, orthographic-like |
| 3 | West lane | x = −60, y = 20, z = 6 | x = 0, y = 20, z = 14 | 35 mm | Shows west façade and balcony |
| 4 | Aerial corner | x = −45, y = −45, z = 110 | x = 12, y = 20, z = 14 | 35 mm, tilt 45° | Roof and terrace layout |
| 5 | Rear SE check | x = 80, y = 60, z = 45 | x = 12, y = 20, z = 14 | 35 mm | Blank east and south walls, OHT |

Add a sixth view, **terrace interior** (camera at x = 15, y = 5, z = 6, looking south-west), if time allows. It shows the open terrace and skylight curb.

### 8.2 Lighting

- **Sun / time of day:** 10:30 a.m. in Bhagalpur (latitude ~25.2°N, longitude ~87.0°E) on a clear day. Use an HDRI or physical sun; set the orientation with north at −y.
- **Sky:** clear blue sky, low haze, ground bounce low.
- **Fill:** a soft area light at about 40% of sun intensity from the north-east to lift the shadow side.
- **Exposure:** match the reference images' warm, bright tone. Avoid blown highlights on plaster.

### 8.3 Render settings

- Renderer: path tracing or equivalent physically based renderer.
- Resolution: 4000 × 3000 px final; 1920 × 1080 preview.
- Samples: enough for noise below a visible threshold.
- Denoise: on.
- Colour: sRGB, filmic tone mapping, no lens distortion beyond 35 mm.
- Output: PNG, lossless.

---

## 9. Facade detail

- **NW stair tower** (x 0 to 7, y 0 to 14.75, height to 31 ft): plaster with a terracotta jaali panel. The panel is 4.6 ft wide, 14 ft high, and set on the north face at x 1.2 to 5.8. Use a repeating circular pattern, 0.9 ft pitch, 0.24 ft radius cut-outs. Put a louvered OHT screen on top, from z 31 to 36.5.
- **Chajjas:** 24″ deep, 6″ thick, on the north face above the car gate (z ≈ 8.6), above the guest balcony (z ≈ 17.6), and on the west face above the ground and first-floor windows.
- **WPC louvers:** on the first-floor north-east (AC nook) and on the recessed west balcony, vertical slats.
- **Glass balustrades:** north balcony at first floor (z 15.5 to 17.5), and the open terrace parapet (z 22.5 to 26). Frameless glass, mullion-free.
- **Plinth:** stone cladding, z 0 to 2.5, all around.
- **Recessed west balcony:** at first floor, x 0 to 3.25, y 17.25 to 26.25, set inside the outer wall (no cantilever).

---

## 10. Model organisation

Name and group every element as follows:

```
RESIDENCE
  SITE
    Plot_Boundary
    Road_North
    Lane_West
    Neighbour_East_Wall
    Neighbour_South_Wall
  GROUND_FLOOR
    Walls
    Slabs
    Openings
    Furniture
    Rooms  (one group per JSON room id, e.g. g_liv)
  FIRST_FLOOR   (same sub-groups)
  TERRACE       (same sub-groups)
  ROOF_AND_TANKS
    OHT_01, OHT_02
    OHT_Screen
    Mumty_Roof
  FACADE
    Plinth, Jaali, Louvers, Chajjas, Glass, Gates
  LANDSCAPE
    Planters, Trees (no trees within the plot footprint)
```

Use the JSON `id` as the object name. This lets a reviewer match any model element back to the plan.

---

## 11. Validation (must pass before rendering)

| # | Check | Pass condition |
|---|---|---|
| V1 | Plot size | Plot bounds are exactly 25 × 40 ft |
| V2 | Room bounds | Every JSON room lies inside 0 ≤ x ≤ 25 and 0 ≤ y ≤ 40 |
| V3 | No room overlap | No two rooms overlap by more than 0.01 ft (rooms only; ignore `wall` items) |
| V4 | Floor area | Each floor's rooms sum to 995–1,000 sq ft |
| V5 | Floor heights | FFL 1 at z = 12.5 ft; terrace at z = 22.5 ft |
| V6 | Parapet | Top of open-terrace parapet at z = 26 ft |
| V7 | Stair | Stair rises 10 ft per floor, 18 risers, 10″ treads, 3′-6″ clear flights |
| V8 | Guest/tenant wall | Solid, no door, at y = 15.25 ft, x 7 to 25 ft |
| V9 | Blank walls | No openings on the east (x = 25) or south (y = 40) plot-boundary walls |
| V10 | Gates | Car gate and 2W gate on the north edge only |
| V11 | Render check | Camera view 2 (north front) shows the NW tower on the right side when looking south |
| V12 | Exports | All 5 renders, plans and sections exist at the specified resolution |

---

## 12. Unresolved items (use default and mark ASSUMED)

1. **North elevation tower side.** The source elevation draws the NW stair tower on the **left** (east side). The plan puts the stair in the north-west, which appears on the **right** when viewed from the road. Both cannot be true. This spec keeps the plan (tower on the right in the model). To match the image exactly, the stair would have to move to the north-east, which changes the plan. Decision needed.

1a. **Image dimension conflicts** (the printed sizes do not all fit the plot; see `image_conflicts` in the JSON):
   - Owner store room printed 8′-0″ × 7′-7.5″; only 6′-9″ fits. Model 6′-9″ × 7′-7.5″.
   - West balcony printed 3′-3″ × 12′-0″; only 9′-0″ fits. Model 3′-3″ × 9′-0″.
   - Ground living printed 13′-3″ × 12′-0″; only 9′-7.5″ deep fits. Model 13′-3″ × 9′-7.5″ plus a 1′-10.5″ living extension.
   - 1BHK living printed 11′-6″ × 11′-0″ (154 sq ft incl. foyer and throat). Model 15′-0″ × 9′-1″ incl. dining.
   - Open north terrace printed ~511 sq ft; geometry gives ~539 sq ft incl. west terrace.
   - Unlabelled residual areas: ~118 sq ft ground, ~130 sq ft first, ~92 sq ft terrace. Architect to label.
2. **Stair and tank positions** do not meet Vastu (stair and overhead tanks are north-west). Build as drawn; flag the Vastu deviation in the model report.
3. **Bath 1 and guest bath** sit on the east edge, not in the north-east corner. Build as drawn; flag.
4. **Entry plinth** is 2′-6″, so the entry is not step-free. Build as drawn with a 1:12 ramp option noted; do not add a ramp without a decision.
5. **Bath door width** is 2′-6″ on the drawings. Elder use suggests 2′-9″. Build 2′-6″ and flag.
6. **Columns** are not defined in the source drawings. Do not model structural columns. Leave a `TODO_STRUCTURE` marker where they will go.
7. **Foundations, slab thickness and roof structure** are not defined. Model as slabs at the levels in section 3 only.
8. **Tank count and size:** 2 × 1,000 L is in the source. Model two cylinders, diameter 4.5 ft, height 4.5 ft (`ASSUMED`).
9. **Solar PV:** not in the Rev G plan. Do not add.
10. **Trees and context:** no neighbour buildings are defined. Add a generic 3-storey neighbour across the west lane only if the render needs context; mark ASSUMED.
11. **Skylight:** 3 × 3 ft curb over the 1BHK dining, raised 9 in. Confirm glazing type.

---

## 13. Build steps (suggested order)

1. Load `geometry_rev_g.json`. Run validation V1 to V4. Stop and report any failure.
2. Build the site: plot boundary, roads, neighbour walls, and the ground plane at z = 0.
3. Build each floor slab at its level (section 3). Cut openings for the stair well and the mumty.
4. Extrude walls from the room rectangles to the heights in section 4. Build the 9″ solid wall on the first floor.
5. Place doors, windows and gates from section 6.
6. Build the stair as 2 flights of 9 risers each, 6⅔″ risers, 10″ treads, with rails both sides.
7. Build the facade features (section 9) and roof features (OHT, screen, parapet).
8. Assign materials (section 7). Apply texture scale: plaster 4 ft repeat, tile 600 mm (≈2 ft).
9. Place furniture by room, using sizes in section 14.
10. Set up cameras, lighting and render settings (section 8). Run validation V5 to V12.
11. Render and export. Write `model_report.md`.

---

## 14. Furniture sizes (standard Indian sizes, from the source sheets)

| Item | Size (L × W, ft) | Notes |
|---|---|---|
| King bed | 6′-6″ × 6′-0″ | Headboard against a wall; 18″ nightstands on each side |
| Queen bed | 6′-6″ × 5′-0″ | Same arrangement |
| Sofa (L-shape or 3-seat) | 6′-0″ × 2′-6″ | |
| Dining table | 4′-0″ × 2′-9″ | 4 chairs |
| Wardrobe / almirah | depth 2′-0″ | Sliding; back-to-back almirahs at the guest/tenant wall |
| Kitchen counter | depth 2′-0″ | L-shape along east and south; hob 4 burners |
| WC | 1′-6″ × 2′-6″ | Wall-hung or floor |
| Basin | 1′-6″ × 1′-6″ | |
| Shower | 3′-0″ × 3′-0″ | |
| Car (Maruti Brezza) | 13′-1″ × 5′-11″ | Facing north in the car bay |
| Motorcycle (Royal Enfield Bullet) | 6′-11″ × 2′-7″ | |
| Scooter (Honda Activa) | 6′-0″ × 2′-3″ | |
| Planter | 2′-0″ diameter | |

---

## 15. Reference images

The source images are the Rev E set: 2D plans for each floor, 3D cutaways, North and West elevations, and the north-west corner 3D exterior. Match their composition, room sizes and material feel as closely as the dimension conflicts in section 12 allow. Where a render disagrees with this spec, follow this spec and note the difference.

---

## 16. Hand-off checklist

- [ ] JSON loaded and validated (V1–V4)
- [ ] All 5 renders exported (4000 × 3000)
- [ ] Plans and sections exported with dimensions
- [ ] Model report lists every ASSUMED item and every deviation
- [ ] Model organisation (section 10) followed
- [ ] Architect and structural engineer have reviewed the open items in section 12

The renders are for design communication only. They are not for permits or construction. Verify dimensions against the architect's and engineer's drawings and the current Bihar building byelaws and BMC requirements before any construction.
