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
    idealVastuZone: 'North / North-East / West Road Frontage',
    status: 'COMPLIANT',
    impact: 'Auspicious corner exposure bringing natural morning light from North and cross-ventilation from West.',
    remedy: 'Keep North and North-East setback/balcony zones open and uncluttered.',
  },
  {
    id: 'VS-02',
    element: 'North Main Entry & Owner West Entry',
    floor: 'Ground Floor',
    actualZone: 'North-Center (Car Porch → g_entry) & West-Center (Owner Entry)',
    idealVastuZone: 'North (Kubera / Soma pada) or West (Varuna / Pushpadanta pada)',
    status: 'COMPLIANT',
    impact: 'Both main entrances fall in positive Vastu padas without facing the South-West corner.',
    remedy: 'Keep North entry threshold well-lit and clear of footwear clutter.',
  },
  {
    id: 'VS-03',
    element: 'Kitchens & Terrace Kitchenette (g_kit, f_kit, t_bar)',
    floor: 'GF / FF / Terrace',
    actualZone: 'South-East (Agneya) — x = 15′-6″ to 22′-9″, y = 26′-4½″ to 37′-4½″',
    idealVastuZone: 'South-East (Agneya — Fire Element)',
    status: 'COMPLIANT',
    impact: 'Ideal placement across all three levels; 4-burner hob sits on East counter facing East.',
    remedy: 'Maintain warm earth/cream kitchen finishes and avoid placing sink directly adjacent to hob.',
  },
  {
    id: 'VS-04',
    element: 'Master & Primary Bedrooms (g_master, f_bed, t_studio)',
    floor: 'GF / FF / Terrace',
    actualZone: 'South-West (Nairutya) — x = 0 to 11′-3″, y = 26′-4½″ to 37′-4½″',
    idealVastuZone: 'South-West (Nairutya — Earth Stability)',
    status: 'COMPLIANT',
    impact: 'Provides stability and grounded rest for homeowners and primary occupants.',
    remedy: 'Sleep with head pointing South or East (South headboard aligned on t_studio & f_bed).',
  },
  {
    id: 'VS-05',
    element: 'Open Terrace & 3′×3′ Skylight Curb',
    floor: 'Terrace / Roof',
    actualZone: 'North & Central Open Terrace (~539 sq ft); Skylight near Brahmasthan (x=12.25, y=19.5)',
    idealVastuZone: 'Open & lower North/East; South/West taller (+32′-6″ Studio)',
    status: 'COMPLIANT',
    impact: 'Open North terrace and south-side covered studio create positive N→S height gradient; skylight brings zenith light.',
    remedy: 'Slope terrace drainage strictly toward North-East.',
  },
  {
    id: 'VS-06',
    element: 'Mandir / Pooja Niche (g_mandir)',
    floor: 'Ground Floor',
    actualZone: 'North-Center (x = 10′-3″ to 13′-3″, y = 14′-9″ to 16′-9″)',
    idealVastuZone: 'North-East (Ishanya Corner)',
    status: 'ADVISORY',
    impact: 'Placed centrally behind the car bay; cabinet is backed against the East niche edge so the Mandir faces West.',
    remedy: 'Mandir faces West so the worshipper faces East while praying (ideal Vastu prayer direction); keep warm brass lighting active.',
  },
  {
    id: 'VS-07',
    element: 'Guest Bedroom (f_guest)',
    floor: 'First Floor',
    actualZone: 'North-Center (x = 7′-0″ to 18′-3″, y = 3′-6″ to 15′-3″)',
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
    impact: 'Stacked cleanly away from both sacred NE and master SW corners; drains keep south edge clean.',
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
    remedy: 'Do NOT place septic/inspection chambers in NE; route soil pipes immediately South/West and use light cool finishes + sea-salt/exhaust discipline.',
  },
  {
    id: 'VS-10',
    element: 'NW Dog-Leg Staircase & Mumty (+31′-0″)',
    floor: 'All Floors',
    actualZone: 'North-West Corner (x = 0 to 7′-0″, y = 0 to 14′-9″)',
    idealVastuZone: 'South, West, or South-West (clockwise ascent)',
    status: 'NON-COMPLIANT',
    impact: 'Stair tower reaches +31′-0″ in the NW corner, heavier than the North-East; flagged in Spec Section 12.2.',
    remedy: 'Verify clockwise ascent direction; terracotta jaali perforation visually lightens the NW tower mass.',
  },
  {
    id: 'VS-11',
    element: 'Overhead Water Tanks (2 × 1,000 L OHT, +36′-6″)',
    floor: 'Roof / Mumty',
    actualZone: 'North-West Mumty Roof (+36′-6″ top)',
    idealVastuZone: 'South-West or West Roof Slab',
    status: 'NON-COMPLIANT',
    impact: 'Highest structural load (+36′-6″) and stored water volume sit in NW instead of SW; flagged in Spec Section 12.2.',
    remedy: 'Architectural Option: relocate twin 1,000 L OHT onto the South Studio Roof (+32′-6″ SW corner) if structural slab permits, or balance with a light pergola/parapet over SW.',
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
  return `# Vastu Shastra Compliance Report — Bhagalpur 25′×40′ NW Corner Residence (Rev G)

**Plot:** 25′-0″ × 40′-0″ (1,000 sq ft) · North-West Corner Plot (North Road, 10 ft West Lane)  
**Coordinate Convention:** North = −Y (top of plan), East = +X (right), South = +Y (bottom), West = −X (left)  
**Summary:** ${s.compliant} Compliant · ${s.advisory} Partial / Advisory · ${s.nonCompliant} Non-Compliant (${s.total} total zone checks)

---

## 1. Executive Vastu Verdict

The **core living zones** of Rev G — South-West Master Bedrooms (\`g_master\`, \`f_bed\`, \`t_studio\`), South-East Kitchens & Terrace Bar (\`g_kit\`, \`f_kit\`, \`t_bar\`), North & West street entrances, and Open North Terrace + Central Skylight — are **strongly Vastu-compliant**.

The **three structural Vastu deviations** (explicitly documented in Section 12 of the build specification) stem from stacking the vertical circulation & plumbing core efficiently on a compact 25′×40′ corner footprint:
1. **NW Staircase & Mumty (+31′-0″)** in the North-West corner instead of South/West.
2. **Twin 1,000 L Overhead Water Tanks (+36′-6″)** atop the NW Mumty instead of South-West.
3. **East / Near-NE Bathrooms (\`g_bath1\`, \`f_gbath\`)** along the East edge near the North-East sector.

---

## 2. Detailed Zone-by-Zone Vastu Matrix

| ID | Element | Floor | Actual Placement | Ideal Vastu Zone | Status | Architectural Remedy / Note |
|---|---|---|---|---|---|---|
${VASTU_AUDIT_ITEMS.map(
  (item) =>
    `| **${item.id}** | ${item.element} | ${item.floor} | ${item.actualZone} | ${item.idealVastuZone} | **${item.status}** | ${item.remedy} |`,
).join('\n')}

---

## 3. Recommended Rev G Architectural Action Items

1. **OHT Relocation Option (High Impact):** If the South Studio Roof (+32′-6″) slab is structurally designed for 2,000 kg water load, shifting \`OHT_01\` and \`OHT_02\` from the NW Mumty (+31′-0″) to the **South-West corner** above \`t_studio\` resolves the single largest Vastu height/weight imbalance while reducing the NW tower silhouette.
2. **NE Bathroom Plumbing Discipline:** Ensure \`g_bath1\` and \`f_gbath\` drainage lines route immediately **South/West** toward the exterior shaft rather than placing inspection manholes in the North-East corner.
3. **Mandir Orientation:** The \`g_mandir\` cabinet sits against the East niche edge facing **West** so prayers face **East** per Vastu.
`;
}
