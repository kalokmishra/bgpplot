# Audit: Coding-agent build of Bhagalpur 25′×40′ Rev G

**Audited file:** `bhagalpur_rev_g_google_site.html` (Google Sites portfolio page, Rev G).
**Method:** text and SVG extraction, checks of plan geometry against `geometry_rev_g.json`, and visual review of the six embedded renders (street corner, front road, side lane, GF / FF / terrace cutouts).
**Pillar coordinates** were derived from the SVG frame (16 px per foot, plot origin at px 160, 110). Treat them as accurate to about ±0.1 ft.

---

## 1. Verdict

The build is a credible first pass. Room sizes match the JSON, the tower side is consistent with the plan, the north and west datums are consistent, and no rooms overlap. It is **not ready** for use as a design or a render package. The pillar grid is invented, the stair does not fit its well, the circulation is too tight in places, and the validation tab reports PASS on checks that should fail.

---

## 2. Findings

Severity: **Critical** = wrong or unbuildable; **High** = will cause a real problem in use; **Medium** = quality or deliverable gap; **Low** = presentation.

| # | Sev | Area | Finding | Evidence | Fix |
|---|---|---|---|---|---|
| F1 | Critical | Stair | The stair cannot fit. The well is 7′-0″ wide, and two 3′-6″ flights take all of it, so there is no room for the 9″ walls (0.75 ft each side). Clear width would be about 5′-6″. | Plan label "Staircase 14′-9″ × 7′-0″"; spec flights 3′-6″; V7 marks PASS | Widen the well to at least 8′-6″, or shorten the flights to about 2′-9″ and check against NBC. Alternatively use a straight or L stair. Update plan, elevations, cutouts and V7. |
| F2 | Critical | Pillars | 16 pillars per floor (12 on the terrace) on a 4 × 4 grid at x = 0.38, 7.0, 18.25, 24.62 ft and y = 0.38, 14.75, 26.38, 39.62 ft. No structural design supports this grid. The spec says columns are TODO. Spans are uneven: 6.6 / 11.25 / 6.4 ft in x and 14.4 / 11.6 / 13.2 ft in y. Pillars sit on the external 9″ masonry, so the load path is not defined. | Pillar scan of all three plan SVGs; spec §4 "Columns: TODO" | Remove the grid from the model until the engineer issues a column layout. Then place columns only at structural nodes, with stacking shown between floors and a column schedule. Decide whether the 9″ walls are load-bearing or infill. |
| F3 | Critical | Area reporting | Each floor header claims about 1,000 sq ft, but only 880 / 864 / 908 sq ft are labelled rooms. The rest (118 / 130 / 92 sq ft) is unlabelled residual. The first floor reaches 1,000 with a "+6.0 wall" plug. V4 shows PASS. | Plan headers "Area 998.3", "994.0 (+6.0 wall)"; JSON residual totals | Show labelled and residual areas separately on every plan. Remove the wall plug. Ask the architect to label or remove the residual areas. |
| F4 | High | Entry circulation | North main entry hall is 10′-3″ × 2′-0″. The 1BHK entry is 11′-3″ × 1′-9″. The shared landing is 7′-0″ × 2′-0″. A 3′-0″ door cannot swing into a 1′-9″ or 2′-0″ lobby. | Plan labels; door key "Swinging Wood Door (90° Arc)" | Make each lobby at least 3′-6″ deep, or swing the doors outward. Re-check door clearances. |
| F5 | High | Sliver room | "Living extension 6′-7.5″ × 1′-10.5″" is a 12 sq ft strip that cannot be used. | Plan label | Merge into the dining area or the bedroom, or delete it. |
| F6 | High | Image conflicts not resolved | The build keeps the reduced sizes (owner store 6′-9″ not 8′; west balcony 9′ not 12′; ground living 9′-7.5″ deep not 12′) but gives no client decision. | Spec §12 1a; plan labels | Add a decision log. Get client sign-off on each reduction before the model is final. |
| F7 | High | Plan clutter | "Niche" is repeated 6–7 times per floor with no meaning. | Plan text scan | Delete, or define each niche as a drawn element with a size. |
| F8 | Medium | Render resolution | Renders are 1100–1280 px wide. Spec requires 4000 × 3000 final and 1920 × 1080 previews. | Embedded image sizes | Re-render at spec resolution. |
| F9 | Medium | Camera coverage | Only three exterior views are delivered (street corner, front, side lane). The spec requires aerial corner (view 4) and rear SE (view 5). | Image list | Add views 4 and 5. Add the optional terrace interior view. |
| F10 | Medium | Render defects | (a) A glass balustrade in the first-floor cutout floats outside the slab edge. (b) In the hero view a tree blocks the NW corner, which is the main subject. (c) Cutouts have no orientation label, so the stair position cannot be confirmed. (d) A counter with hob appears in the first-floor cutout where the plan has the guest bedroom. | img0, img4, img3 | Fix the glass to sit on the slab. Move the tree or the camera. Add a north arrow to each cutout. Check the counter against the plan. |
| F11 | Medium | Realism | Renders are flat, low-poly, with little shading and no ambient occlusion. They do not reach the photoreal quality requested, and they do not follow the material palette in spec §7 or the lighting in §8. | Visual review | Implement spec §7 materials (plaster texture, terracotta jaali, WPC louvers, stone plinth) and §8 sun and fill lighting with ambient occlusion. |
| F12 | Medium | Validation honesty | V2 says "All 57 rooms" but only 38 are labelled rooms; 19 are residual or wall items. V4 PASS hides residuals (F3). V7 PASS is wrong (F1). V9 is not verified by a clash check. | Validation tab; JSON counts | Rewrite the checks: labelled and residual counts, stair fit, column clash check, and a true opening check on blank walls. |
| F13 | Medium | Deliverables | V12 claims a GLB export and a model report. Neither is in the upload. Plan and section exports are only present as in-page SVG. | Upload contents | Deliver the GLB, `model_report.md`, plan PDFs at 1/8″ = 1′-0″ with dimensions, and two section PDFs. |
| F14 | Low | Vastu text | The mandir note says "faces West so the worshipper faces East", which contradicts the mandir position on the north side. | Vastu matrix VS-06 | Have the architect rewrite the note and confirm the intended orientation. |
| F15 | Low | Vastu verdicts | Verdicts are mostly honest (NON-COMPLIANT for bath 1, stair, OHT). VS-01 "COMPLIANT" for the plot is generous for a NW corner plot. | Vastu matrix | Mark VS-01 as ADVISORY. |

---

## 3. What was done well (keep)

- Room sizes on the plan match the geometry JSON for the labelled rooms I checked (living, passage, master, guest bedroom, store, common bath).
- No room overlaps (V3 verified).
- The NW stair tower is on the **right** in the front view and on the **left** in the side view. Both are consistent with the plan.
- North and west datums (NGL, plinth, FFL 1, terrace, parapet, mumty, studio, OHT top) match the spec.
- No openings were found on the east or south blank walls in the plan SVGs (V9 holds for the plans).
- Gate positions (car gate 10′-4½″, 2W gate 5′-0″) match the spec.

---

## 4. Scope of improvement (work packages)

**WP1 Structure (F2, F3, F12).** Remove the pillar grid from the model. Wait for the engineer's column layout. Model columns only at structural nodes, show stacking between floors, and add a column schedule. Decide whether the 9″ walls are load-bearing or infill.

**WP2 Stair (F1).** Redesign the well to at least 8′-6″, or shorten the flights to fit with walls. Recheck riser and tread against NBC. Update the plan, elevation, cutouts and V7.

**WP3 Circulation (F4, F5).** Set lobby depth to at least 3′-6″ (north entry, 1BHK entry, shared landing). Remove the living sliver. Re-check door swings.

**WP4 Area reporting (F3).** On every plan header, show labelled area, residual area and total. Remove the +6.0 wall plug. Ask the architect to label each residual area.

**WP5 Client decisions (F6).** Add a decision log for each size reduction (owner store, west balcony, ground living, 1BHK living) and each open Vastu item (stair, OHT, baths, mandir). Mark each as decided or open.

**WP6 Plan clean-up (F7).** Delete the "Niche" labels or draw them properly. Add a window and door schedule that matches the drawn openings.

**WP7 Renders (F8–F11).** Re-render at 4000 × 3000 with previews at 1920 × 1080. Deliver six views: the five in spec §8.1 plus the optional terrace view. Fix the floating glass, the occlusion and the missing orientation labels. Apply spec §7 materials and §8 lighting with ambient occlusion.

**WP8 Validation (F12).** Replace the current checks with these: labelled and residual counts; stair fit (well width ≥ two flights + both walls); column clash check against rooms and furniture; blank-wall opening check; deliverable existence check (GLB, model report, plan PDFs, section PDFs).

**WP9 Deliverables (F13).** Provide the GLB, `model_report.md`, plan PDFs (1/8″ = 1′-0″, dimensioned) and two section PDFs.

**WP10 Text fixes (F14, F15).** Correct the mandir orientation note. Mark VS-01 as ADVISORY.

---

## 5. Acceptance criteria

1. Stair fits its well with both walls and two flights, and V7 is re-run and passes.
2. No columns are shown until the engineer issues a grid; after that, column positions match the schedule and clash-check clean.
3. Each floor's header shows labelled, residual and total areas, and the figures are consistent with the geometry.
4. Every lobby and landing is at least 3′-6″ deep, or the door swing is shown outward.
5. Six renders at 4000 × 3000 plus previews at 1920 × 1080, with no occlusion of the hero subject, no floating elements, and an orientation label on each cutout.
6. Validation shows real checks, with no PASS on a check that fails.
7. All deliverables in spec §1 are present.

---

*This audit covers the build against the Rev G geometry and the build specification. It does not check the design against the Bihar byelaws, BMC requirements or the NBC. Those checks still need the architect and engineer.*
