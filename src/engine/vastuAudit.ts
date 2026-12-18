import { formatFeetInches, STAIR_WELL_FT } from '../data/geometry_rev_g';

export type VastuStatus = 'COMPLIANT' | 'ADVISORY' | 'NON-COMPLIANT';

export interface VastuCheckItem {
  id: string;
  element: string;
  floor: string;
  actualZone: string;
  idealVastuZone: string;
  status: VastuStatus;
  impact: string;
  remedy: string;
}

export const VASTU_AUDIT_ITEMS: VastuCheckItem[] = [
  {
    id: 'VS-01',
    element: 'Plot Orientation & Roads',
    floor: 'Site',
    actualZone: 'NW Corner Plot (North Road + 10 ft West Lane)',
    idealVastuZone: 'North-East (Ishanya) Corner Plot (optimal); NW corner is acceptable with N/W frontage',
    status: 'ADVISORY',
    impact: 'North road and 10 ft West lane give strong daylight and cross-ventilation, though NW corner plots require extra care not to make the NW heavier than the SW.',
    remedy: 'Keep North and North-East setbacks/balcony uncluttered and mitigate the taller NW stair/OHT mass (OPEN decision).',
  },
  {
    id: 'VS-02',
    element: 'North Main Entry & Owner West Entry',
    floor: 'Ground Floor',
    actualZone: 'North-Center (Car Porch → g_entry, y = 15′-3″, twin-leaf inward door) & West-Center (Owner Entry 3′-0″)',
    idealVastuZone: 'North (Kubera / Soma pada) or West (Varuna / Pushpadanta pada)',
    status: 'COMPLIANT',
    impact: 'Both main entrances fall in positive Vastu padas without facing the South-West corner.',
    remedy: 'Keep the 2′-0″ West driver walkway, 1′-6″ East passenger aisle, and 3′-0″ deep North entry hall well-lit and uncluttered.',
  },
  {
    id: 'VS-03',
    element: 'Kitchens & Terrace Kitchenette (g_kit, f_kit, t_bar)',
    floor: 'GF / FF / Terrace',
    actualZone: 'South-East (Agneya) — x = 15′-6″ to 22′-9″, y = 26′-4½″ to 37′-4½″',
    idealVastuZone: 'South-East (Agneya — Fire Element)',
    status: 'COMPLIANT',
    impact: 'Ideal placement across all three levels; 4-burner hob sits on East counter facing East.',
    remedy: 'Maintain warm earth/cream kitchen finishes and keep sink separated from hob.',
  },
  {
    id: 'VS-04',
    element: 'Master & Primary Bedrooms (g_master, f_bed, t_studio)',
    floor: 'GF / FF / Terrace',
    actualZone: 'South-West (Nairutya) — x = 0 to 11′-3″, y = 26′-4½″ to 37′-4½″',
    idealVastuZone: 'South-West (Nairutya — Earth Stability)',
    status: 'COMPLIANT',
    impact: 'Provides stability and grounded rest for homeowners and primary occupants.',
    remedy: 'Sleep with head pointing South or East.',
  },
  {
    id: 'VS-05',
    element: 'Open Terrace & 3′×3′ Skylight Curb',
    floor: 'Terrace / Roof',
    actualZone: 'North & Central Open Terrace (~426 sq ft North + West sit-out); Skylight near Brahmasthan (x=12.25, y=19.5)',
    idealVastuZone: 'Open & lower North/East; South/West taller (+32′-6″ Studio)',
    status: 'COMPLIANT',
    impact: 'Open North terrace and south-side covered studio create positive N→S height gradient; skylight brings zenith light.',
    remedy: 'Slope terrace drainage strictly toward North-East.',
  },
  {
    id: 'VS-06',
    element: 'Mandir / Pooja Alcove (g_mandir)',
    floor: 'Ground Floor',
    actualZone: 'North-Center (x = 12′-1½″ to 15′-1½″, y = 15′-3″ to 18′-3″) — behind car bay, not NE corner',
    idealVastuZone: 'North-East (Ishanya Corner)',
    status: 'ADVISORY',
    impact: 'Placed in the middle of the north side (North-Center zone, x = 12′-1½″ to 15′-1½″ / 12.125..15.125 ft) rather than North-East (occupied by g_bike / g_bath1). Cabinet backs the internal g_bed1 partition at x = 15′-1½″ (15.125 ft) and opens West so a worshipper standing in front faces East.',
    remedy: 'OPEN architect/client decision (D8): confirm whether to retain North-Center West-facing alcove (east-facing prayer) or shift Mandir into a dedicated NE zone.',
  },
  {
    id: 'VS-07',
    element: 'Guest Bedroom (f_guest)',
    floor: 'First Floor',
    actualZone: `North-Center (x = ${formatFeetInches(STAIR_WELL_FT)} to 18′-3″, y = 3′-6″ to 15′-3″)`,
    idealVastuZone: 'North-West (Vayavya)',
    status: 'ADVISORY',
    impact: 'Occupies North-Center because the NW quadrant houses the staircase shaft.',
    remedy: 'Keep lighter neutral tones and ensure North balcony stays bright and ventilated.',
  },
  {
    id: 'VS-08',
    element: 'Common / 1BHK / Terrace Baths & OTS Shaft',
    floor: 'GF / FF / Terrace',
    actualZone: 'South-Central (x = 11′-3″ to 15′-6″, y = 26′-4½″ to 37′-0″)',
    idealVastuZone: 'West or North-West (away from NE & SW)',
    status: 'ADVISORY',
    impact: 'Stacked cleanly away from both sacred NE and master SW corners; OTS keeps ventilation positive.',
    remedy: 'Keep OTS shaft open to sky for constant exhaust and negative-pressure ventilation.',
  },
  {
    id: 'VS-09',
    element: 'Attached Bath 1 & Guest Bath (g_bath1, f_gbath)',
    floor: 'GF / First Floor',
    actualZone: 'East / Near North-East Edge (x = 20′-6″ to 25′-0″, y = 3′-6″ to 14′-4½″)',
    idealVastuZone: 'North-West or West-Center (strictly avoid NE)',
    status: 'NON-COMPLIANT',
    impact: 'Plumbing & WC zones sit close to the sacred Ishanya (NE) sector; flagged in Spec Section 12.3.',
    remedy: 'Do NOT place septic/inspection chambers in NE; route soil pipes immediately South/West and use mechanical exhaust.',
  },
  {
    id: 'VS-10',
    element: 'NW Dog-Leg Staircase & Mumty (+31′-0″)',
    floor: 'All Floors',
    actualZone: `North-West Corner (x = 0 to ${formatFeetInches(STAIR_WELL_FT)}, y = 0 to 15′-3″)`,
    idealVastuZone: 'South, West, or South-West (clockwise ascent)',
    status: 'NON-COMPLIANT',
    impact: 'Stair tower reaches +31′-0″ in the NW corner, taller than the North-East terrace; flagged in Spec Section 12.2.',
    remedy: 'Verify clockwise ascent direction; terracotta jaali perforation visually lightens the NW tower mass.',
  },
  {
    id: 'VS-11',
    element: 'Overhead Water Tanks (2 × 1,000 L OHT, +36′-6″)',
    floor: 'Roof / Mumty',
    actualZone: 'North-West Mumty Roof (+31′-0″ slab, tanks at (4.42, 3.0) & (4.42, 7.5), top +35′-6″, screen +36′-6″)',
    idealVastuZone: 'South-West or West Roof Slab',
    status: 'NON-COMPLIANT',
    impact: 'Highest structural load and stored water volume sit in NW instead of SW; flagged in Spec Section 12.2.',
    remedy: 'Architectural Option (OPEN): relocate twin 1,000 L OHT onto the South Studio Roof (+32′-6″ SW corner) once structural engineer designs slab load.',
  },
];

export function getVastuScoreSummary() {
  const compliant = VASTU_AUDIT_ITEMS.filter((i) => i.status === 'COMPLIANT').length;
  const advisory = VASTU_AUDIT_ITEMS.filter((i) => i.status === 'ADVISORY').length;
  const nonCompliant = VASTU_AUDIT_ITEMS.filter((i) => i.status === 'NON-COMPLIANT').length;
  return {
    total: VASTU_AUDIT_ITEMS.length,
    compliant,
    advisory,
    nonCompliant,
  };
}

export function generateVastuReportMarkdown(): string {
  const s = getVastuScoreSummary();
  return `# Vastu Shastra Compliance Report — Bhagalpur 25′×40′ NW Corner Residence (Rev G.7)

**Plot:** 25′-0″ × 40′-0″ (1,000 sq ft) · North-West Corner Plot (North Road, 10 ft West Lane)  
**Coordinate Convention:** North = −Y (top of plan), East = +X (right), South = +Y (bottom), West = −X (left)  
**Summary:** ${s.compliant} Compliant · ${s.advisory} Advisory · ${s.nonCompliant} Non-Compliant (${s.total} total zone checks)

---

## 1. Executive Vastu Verdict

The **South-West Master Bedrooms (\`g_master\`, \`f_bed\`, \`t_studio\`)**, **South-East Kitchens & Terrace Bar (\`g_kit\`, \`f_kit\`, \`t_bar\`)**, **North & West street entries**, and **Open North Terrace + Central Skylight** comply cleanly with Vastu zones.

- **Plot Exposure (\`VS-01\`, ADVISORY):** As a NW corner plot rather than an Ishanya (NE) corner plot, the building requires deliberate height/weight management.
- **Mandir (\`VS-06\`, ADVISORY / OPEN):** Placed in the middle of the north side (\`x = 12′-1½″ to 15′-1½″, y = 15′-3″ to 18′-3″\`). Its unit backs the internal \`g_bed1\` partition facing West (so prayers face East), which remains an OPEN item with the client because the room sits in North-Center rather than NE Ishanya.
- **Three NON-COMPLIANT Elements (Honest Verdict):**
  1. **NW Staircase & Mumty (+31′-0″)** in the North-West corner (\`8′-10″ × 15′-3″\` enclosure, \`8′-10″ × 11′-9″\` shaft).
  2. **Twin 1,000 L Overhead Water Tanks (+35′-6″ / screen +36′-6″)** atop the NW Mumty instead of South-West.
  3. **East / Near-NE Bathrooms (\`g_bath1\`, \`f_gbath\`)** along the East edge near the North-East sector.

---

## 2. Detailed Zone-by-Zone Vastu Matrix

| ID | Element | Floor | Actual Placement | Ideal Vastu Zone | Status | Architectural Remedy / Note |
|---|---|---|---|---|---|---|
${VASTU_AUDIT_ITEMS.map(
  (item) =>
    `| **${item.id}** | ${item.element} | ${item.floor} | ${item.actualZone} | ${item.idealVastuZone} | **${item.status}** | ${item.remedy} |`,
).join('\n')}
`;
}
