import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Globe,
  Printer,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { GEOMETRY_REV_G } from '../data/geometry_rev_g';
import { VASTU_AUDIT_ITEMS, getVastuScoreSummary } from '../engine/vastuAudit';
import { runValidationChecks } from '../engine/validator';
import { CAR_OPTIONS, CarOption } from '../three/furniture';
import {
  FloorPlanSvg,
  NorthElevationSvg,
  SectionAASvg,
  SectionBBSvg,
  WestElevationSvg,
} from './BlueprintSvgs';
import { DossierRenderBundle } from './ResidenceViewport';

interface PresentationAndExportProps {
  carOption?: CarOption;
  onCapture3DRenders: () => Promise<DossierRenderBundle | null>;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function serializeSvg(svgEl: SVGSVGElement | null): string {
  if (!svgEl) return '';
  const serializer = new XMLSerializer();
  return serializer.serializeToString(svgEl);
}

export function PresentationAndExport({
  carOption = 'brezza',
  onCapture3DRenders,
}: PresentationAndExportProps) {
  const [renders, setRenders] = useState<DossierRenderBundle | null>(null);
  const [capturing, setCapturing] = useState(false);
  const selectedCarLabel =
    CAR_OPTIONS.find((c) => c.id === carOption)?.label ?? 'Maruti Brezza (Compact SUV)';

  const gfSvgRef = useRef<SVGSVGElement | null>(null);
  const ffSvgRef = useRef<SVGSVGElement | null>(null);
  const tfSvgRef = useRef<SVGSVGElement | null>(null);
  const elevNSvgRef = useRef<SVGSVGElement | null>(null);
  const elevWSvgRef = useRef<SVGSVGElement | null>(null);
  const secAASvgRef = useRef<SVGSVGElement | null>(null);
  const secBBSvgRef = useRef<SVGSVGElement | null>(null);

  const captureRenders = async () => {
    setCapturing(true);
    try {
      const bundle = await onCapture3DRenders();
      if (bundle) setRenders(bundle);
    } finally {
      setCapturing(false);
    }
  };

  useEffect(() => {
    if (!renders) {
      void captureRenders();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validations = runValidationChecks(GEOMETRY_REV_G);
  const vastuSummary = getVastuScoreSummary();

  const handleDownloadGoogleSiteHtml = () => {
    const gfSvg = serializeSvg(gfSvgRef.current);
    const ffSvg = serializeSvg(ffSvgRef.current);
    const tfSvg = serializeSvg(tfSvgRef.current);
    const elevNSvg = serializeSvg(elevNSvgRef.current);
    const elevWSvg = serializeSvg(elevWSvgRef.current);
    const secAASvg = serializeSvg(secAASvgRef.current);
    const secBBSvg = serializeSvg(secBBSvgRef.current);

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Bhagalpur 25'x40' NW Corner Residence (Rev G) — Architecture Portfolio</title>
  <style>
    :root { --bg:#f8f9fa; --card:#ffffff; --ink:#0f172a; --muted:#475569; --line:#e2e8f0; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background:var(--bg); color:var(--ink); line-height:1.5; }
    header { background:#0f172a; color:#fff; padding:28px 24px; }
    header h1 { margin:0; font-size:24px; letter-spacing:-0.01em; }
    header p { margin:6px 0 0; color:#cbd5e1; font-size:14px; }
    main { max-width:1180px; margin:0 auto; padding:24px; display:grid; gap:24px; }
    .tabs { display:flex; flex-wrap:wrap; gap:8px; background:#fff; padding:10px; border:1px solid var(--line); border-radius:10px; position:sticky; top:8px; z-index:10; }
    .tab-btn { border:1px solid var(--line); background:#fff; color:var(--muted); padding:8px 14px; border-radius:7px; font-size:13px; font-weight:600; cursor:pointer; }
    .tab-btn.active { background:#0f172a; color:#fff; border-color:#0f172a; }
    .section-card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:22px; display:none; }
    .section-card.active { display:block; }
    .grid-3 { display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:16px; }
    .grid-2 { display:grid; grid-template-columns:repeat(auto-fit, minmax(420px, 1fr)); gap:18px; }
    figure { margin:0; border:1px solid var(--line); border-radius:10px; overflow:hidden; background:#fff; }
    figure img { width:100%; height:auto; display:block; }
    figcaption { padding:10px 14px; font-size:12px; color:var(--muted); border-top:1px solid var(--line); }
    .svg-box { border:1px solid var(--line); border-radius:10px; padding:12px; background:#fff; overflow:auto; margin-bottom:18px; }
    .svg-box svg { width:100%; height:auto; display:block; }
    table { width:100%; border-collapse:collapse; font-size:13px; }
    th, td { padding:10px 12px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; }
    th { background:#f8fafc; color:var(--muted); font-size:12px; }
    .badge-ok { color:#047857; font-weight:700; }
    .badge-warn { color:#b45309; font-weight:700; }
    .badge-bad { color:#be123c; font-weight:700; }
    @page { size: A4 landscape; margin: 8mm; }
    @media print {
      .tabs, header { display:none; }
      main { padding:0; max-width:none; }
      .section-card { display:block !important; border:none; padding:0; }
      .grid-3 { grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; break-after:page; }
      .grid-2 { grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; }
      figure img { max-height:105mm; object-fit:contain; background:#f8fafc; }
      .svg-box { break-inside:avoid; break-after:page; padding:4px; margin-bottom:0; border:none; }
      .svg-box svg { max-height:162mm; width:auto; max-width:100%; margin:0 auto; }
    }
  </style>
</head>
<body>
  <header>
    <h1>Bhagalpur 25′-0″ × 40′-0″ Corner Residence — Complete Home Portfolio</h1>
    <p>Bhagalpur, Bihar · 3D Views · Floor-by-Floor Cutouts · Room Plans (L × B) · Front &amp; Side Elevations · Vastu Check</p>
  </header>
  <main>
    <div class="tabs">
      <button class="tab-btn active" onclick="showTab('persp', this)">3D Views &amp; Cutouts</button>
      <button class="tab-btn" onclick="showTab('plans', this)">Floor Plans</button>
      <button class="tab-btn" onclick="showTab('elevs', this)">Front &amp; Side Views</button>
      <button class="tab-btn" onclick="showTab('vastu', this)">Vastu Check (${vastuSummary.compliant}/${vastuSummary.total})</button>
      <button class="tab-btn" onclick="showTab('val', this)">Room Size Verification</button>
    </div>

    <section id="tab-persp" class="section-card active">
      <h2>3D Exterior Views &amp; Floor Cutouts</h2>
      <div class="grid-3" style="margin-bottom:20px;">
        ${
          renders?.nwExterior
            ? `<figure><img src="${renders.nwExterior}" alt="Street Corner View" /><figcaption><strong>Street Corner View</strong> · Dual front gates, side entries, and clay screen tower.</figcaption></figure>`
            : ''
        }
        ${
          renders?.northFront
            ? `<figure><img src="${renders.northFront}" alt="Front Road View" /><figcaption><strong>Front Road View</strong> · Bike gate and louvers on Left, Stair Tower &amp; Water Tanks on Right.</figcaption></figure>`
            : ''
        }
        ${
          renders?.westLane
            ? `<figure><img src="${renders.westLane}" alt="West Lane View" /><figcaption><strong>Side Lane View</strong> · Stair Tower on Left, Recessed Balcony &amp; Roof Studio on Right.</figcaption></figure>`
            : ''
        }
      </div>
      <div class="grid-3">
        ${
          renders?.isoGf
            ? `<figure><img src="${renders.isoGf}" alt="Ground Floor 3D Cutout" /><figcaption><strong>Ground Floor 3D Cutout</strong> · ${escapeHtml(selectedCarLabel)} + Two-Wheeler Bay, Pooja Corner, Living + 2 Bedrooms.</figcaption></figure>`
            : ''
        }
        ${
          renders?.isoFf
            ? `<figure><img src="${renders.isoFf}" alt="First Floor 3D Cutout" /><figcaption><strong>First Floor 3D Cutout</strong> · Guest Suite, Solid Separation Wall, Store Room, 1BHK Rental Apartment.</figcaption></figure>`
            : ''
        }
        ${
          renders?.isoTf
            ? `<figure><img src="${renders.isoTf}" alt="Terrace Floor 3D Cutout" /><figcaption><strong>Terrace Floor 3D Cutout</strong> · Open North Terrace, 3′×3′ Skylight, South Studio, Covered Roof Bar &amp; Water Tanks.</figcaption></figure>`
            : ''
        }
      </div>
    </section>

    <section id="tab-plans" class="section-card">
      <h2>Floor Plans (Every Room Size Shown Inside Walls)</h2>
      <div class="svg-box">${gfSvg}</div>
      <div class="svg-box">${ffSvg}</div>
      <div class="svg-box">${tfSvg}</div>
    </section>

    <section id="tab-elevs" class="section-card">
      <h2>Front &amp; Side Exterior Views + Side Cross-Cuts</h2>
      <div class="svg-box">${elevNSvg}</div>
      <div class="svg-box">${elevWSvg}</div>
      <div class="grid-2">
        <div class="svg-box">${secAASvg}</div>
        <div class="svg-box">${secBBSvg}</div>
      </div>
    </section>

    <section id="tab-vastu" class="section-card">
      <h2>Vastu Shastra Compliance Matrix (${vastuSummary.compliant} Compliant · ${vastuSummary.advisory} Advisory · ${vastuSummary.nonCompliant} Non-Compliant)</h2>
      <table>
        <thead><tr><th>ID</th><th>Element</th><th>Floor</th><th>Actual vs Ideal</th><th>Verdict</th><th>Remedy</th></tr></thead>
        <tbody>
          ${VASTU_AUDIT_ITEMS.map(
            (v) => `<tr>
              <td><strong>${escapeHtml(v.id)}</strong></td>
              <td>${escapeHtml(v.element)}</td>
              <td>${escapeHtml(v.floor)}</td>
              <td><strong>Actual:</strong> ${escapeHtml(v.actualZone)}<br/><strong>Ideal:</strong> ${escapeHtml(v.idealVastuZone)}</td>
              <td class="${v.status === 'COMPLIANT' ? 'badge-ok' : v.status === 'ADVISORY' ? 'badge-warn' : 'badge-bad'}">${escapeHtml(v.status)}</td>
              <td>${escapeHtml(v.remedy)}</td>
            </tr>`,
          ).join('')}
        </tbody>
      </table>
    </section>

    <section id="tab-val" class="section-card">
      <h2>Rev G Geometry Validation (V1–V12)</h2>
      <table>
        <thead><tr><th>ID</th><th>Check</th><th>Pass Condition</th><th>Measured Value</th><th>Status</th></tr></thead>
        <tbody>
          ${validations
            .map(
              (r) => `<tr>
                <td><strong>${escapeHtml(r.id)}</strong></td>
                <td>${escapeHtml(r.check)}</td>
                <td>${escapeHtml(r.passCondition)}</td>
                <td>${escapeHtml(r.measured)}</td>
                <td class="${r.status === 'PASS' ? 'badge-ok' : r.status === 'WARN' ? 'badge-warn' : 'badge-bad'}">${escapeHtml(r.status)}</td>
              </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </section>
  </main>
  <script>
    function showTab(id, btn) {
      document.querySelectorAll('.section-card').forEach(function(el){ el.classList.remove('active'); });
      document.querySelectorAll('.tab-btn').forEach(function(el){ el.classList.remove('active'); });
      document.getElementById('tab-' + id).classList.add('active');
      if (btn) btn.classList.add('active');
    }
  </script>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bhagalpur_rev_g_google_site.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8 print-booklet">
      {/* Control Header (Hidden during PDF print) */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Print-Ready Home Booklet + Single-File Website Package
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Printable PDF &amp; Google Sites Kit
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => void captureRenders()}
            disabled={capturing}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${capturing ? 'animate-spin' : ''}`} />
            {capturing ? 'Capturing 3D Photos…' : 'Refresh 3D Photos'}
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-900 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save as PDF
          </button>

          <button
            onClick={handleDownloadGoogleSiteHtml}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5" />
            Download Website File (.html)
          </button>
        </div>
      </div>

      {/* Google Sites Usage Tip (Hidden during print) */}
      <div className="no-print bg-slate-100 border border-slate-200 rounded-xl px-5 py-3.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>How to share on Google Sites:</strong> Open{' '}
          <span className="font-mono-tabular">bhagalpur_rev_g_google_site.html</span> in your browser or paste its contents in Google Sites via{' '}
          <span className="font-medium text-slate-900">Insert → Embed → Embed Code</span>.
        </span>
        <span className="font-mono-tabular text-slate-500">
          {renders ? '6 / 6 3D Photos Ready' : 'Capturing 3D Photos…'}
        </span>
      </div>

      {/* SHEET 1: 3D Exterior Perspectives */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 print-sheet print-sheet-single print-page-break">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              1. 3D Exterior Perspectives — Bhagalpur 25′-0″ × 40′-0″ (Rev G)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              NW Corner Plot · Seismic Zone IV · Photorealistic Daylight Lighting (10:30 AM, Bhagalpur)
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500">Sheet 01 / 08</span>
        </div>

        {!renders ? (
          <div className="py-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Camera className="w-4 h-4" />
            Capturing 3D perspectives from interactive WebGL viewport…
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print-grid-3">
            <figure className="border border-slate-200 rounded-lg overflow-hidden">
              <img src={renders.nwExterior} alt="NW Corner Exterior View 1" className="w-full h-auto block print-render-img" />
              <figcaption className="p-3 text-xs text-slate-600 border-t border-slate-100">
                <strong className="text-slate-900">View 1 · NW Corner Perspective</strong> — Dual North gates, West tenant &amp; owner entries, Terracotta Jaali tower.
              </figcaption>
            </figure>
            <figure className="border border-slate-200 rounded-lg overflow-hidden">
              <img src={renders.northFront} alt="Front Road Elevation View 2" className="w-full h-auto block print-render-img" />
              <figcaption className="p-3 text-xs text-slate-600 border-t border-slate-100">
                <strong className="text-slate-900">View 2 · North Road (Looking South)</strong> — East 2W/AC Nook on Left, NW Stair Tower + OHT on Right.
              </figcaption>
            </figure>
            <figure className="border border-slate-200 rounded-lg overflow-hidden">
              <img src={renders.westLane} alt="West Lane Perspective View 3" className="w-full h-auto block print-render-img" />
              <figcaption className="p-3 text-xs text-slate-600 border-t border-slate-100">
                <strong className="text-slate-900">View 3 · 10 ft West Lane (Looking East)</strong> — NW Tower on Left, 1BHK West Balcony &amp; South Studio on Right.
              </figcaption>
            </figure>
          </div>
        )}
      </section>

      {/* SHEET 2: 3D Isometric Cutaways */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 print-sheet print-sheet-single print-page-break">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              2. Floor-by-Floor 3D Cutouts (Ground, First &amp; Terrace)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              To-scale furniture, {selectedCarLabel} + two-wheeler parking, West-facing Pooja corner, Living + 2 Bedrooms
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500">Sheet 02 / 08</span>
        </div>

        {renders && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print-grid-3">
            <figure className="border border-slate-200 rounded-lg overflow-hidden">
              <img src={renders.isoGf} alt="Ground Floor 3D Cutout" className="w-full h-auto block print-render-img" />
              <figcaption className="p-3 text-xs text-slate-600 border-t border-slate-100">
                <strong className="text-slate-900">Ground Floor Cutout</strong> — Parking porch, West-facing Pooja space, Living + Dining, Kitchen &amp; 2 Bedrooms.
              </figcaption>
            </figure>
            <figure className="border border-slate-200 rounded-lg overflow-hidden">
              <img src={renders.isoFf} alt="First Floor 3D Cutout" className="w-full h-auto block print-render-img" />
              <figcaption className="p-3 text-xs text-slate-600 border-t border-slate-100">
                <strong className="text-slate-900">First Floor Cutout</strong> — Guest Suite + North Balcony, Solid Wall, Store Room, 1BHK West Balcony.
              </figcaption>
            </figure>
            <figure className="border border-slate-200 rounded-lg overflow-hidden">
              <img src={renders.isoTf} alt="Terrace Floor 3D Cutout" className="w-full h-auto block print-render-img" />
              <figcaption className="p-3 text-xs text-slate-600 border-t border-slate-100">
                <strong className="text-slate-900">Terrace Floor Cutout</strong> — Open North Terrace, 3′×3′ Skylight, South Studio &amp; Covered Roof Bar.
              </figcaption>
            </figure>
          </div>
        )}
      </section>

      {/* SHEETS 3–5: To-Scale 2D Floor Plans (Each scaled to 1 A4 Landscape page) */}
      {GEOMETRY_REV_G.floors.map((fl, idx) => (
        <section
          key={fl.key}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 print-sheet print-sheet-single print-page-break"
        >
          <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
            <div className="text-sm font-semibold text-slate-900">
              {3 + idx}. {fl.label} Plan — Room Sizes (L × B), Door Swings &amp; RCC Pillars Inside 25′×40′ Plot
            </div>
            <span className="font-mono-tabular text-xs text-slate-500">Sheet 0{3 + idx} / 08</span>
          </div>
          <div className="print-svg-plan">
            <FloorPlanSvg
              floor={fl}
              showColumns
              carOption={carOption}
              svgRef={fl.key === 'gf' ? gfSvgRef : fl.key === 'ff' ? ffSvgRef : tfSvgRef}
            />
          </div>
        </section>
      ))}

      {/* SHEET 6: Front (North) & Side (West) Elevations */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 print-sheet print-sheet-single print-page-break">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              6. Front (North) &amp; Side (West) Exterior Elevations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Includes P1–P4 &amp; R1–R4 RCC pillar structural grid, chajja overhangs, terracotta jaali &amp; OHT screen
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500">Sheet 06 / 08</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print-grid-2">
          <div className="border border-slate-200 rounded-lg p-3 print-svg-pair">
            <NorthElevationSvg svgRef={elevNSvgRef} carOption={carOption} />
          </div>
          <div className="border border-slate-200 rounded-lg p-3 print-svg-pair">
            <WestElevationSvg svgRef={elevWSvgRef} />
          </div>
        </div>
      </section>

      {/* SHEET 7: Structural Cross-Cuts A–A & B–B */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 print-sheet print-sheet-single print-page-break">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              7. Structural Cross-Cuts (Section A–A &amp; Section B–B)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Shows 10′-0″ floor-to-floor levels, 2-flight dog-leg staircase, RCC columns, and footing pads
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500">Sheet 07 / 08</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print-grid-2">
          <div className="border border-slate-200 rounded-lg p-3 print-svg-pair">
            <SectionAASvg svgRef={secAASvgRef} />
          </div>
          <div className="border border-slate-200 rounded-lg p-3 print-svg-pair">
            <SectionBBSvg svgRef={secBBSvgRef} carOption={carOption} />
          </div>
        </div>
      </section>

      {/* SHEET 8: Vastu Compliance Matrix (no trailing page break -> zero trailing blank page) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 print-sheet">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              8. Vastu Shastra Compliance Matrix (VS-01 to VS-11)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Vastu Summary: {vastuSummary.compliant} Compliant · {vastuSummary.advisory} Advisory · {vastuSummary.nonCompliant} Non-Compliant
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-500">Sheet 08 / 08</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Zone / Element</th>
                <th className="py-2.5 px-3">Actual Placement</th>
                <th className="py-2.5 px-3">Ideal Vastu Zone</th>
                <th className="py-2.5 px-3">Verdict</th>
                <th className="py-2.5 px-3">Remedy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {VASTU_AUDIT_ITEMS.map((v) => (
                <tr key={v.id} className="print-avoid-break">
                  <td className="py-2 px-3 font-mono-tabular font-semibold">{v.id}</td>
                  <td className="py-2 px-3 font-medium text-slate-900">{v.element}</td>
                  <td className="py-2 px-3 text-slate-600">{v.actualZone}</td>
                  <td className="py-2 px-3 text-slate-600">{v.idealVastuZone}</td>
                  <td className="py-2 px-3 font-mono-tabular font-semibold">
                    {v.status === 'COMPLIANT' && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> COMPLIANT
                      </span>
                    )}
                    {v.status === 'ADVISORY' && (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <AlertTriangle className="w-3.5 h-3.5" /> ADVISORY
                      </span>
                    )}
                    {v.status === 'NON-COMPLIANT' && (
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <XCircle className="w-3.5 h-3.5" /> NON-COMPLIANT
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-slate-600">{v.remedy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="no-print flex justify-end pt-2">
          <button
            onClick={handleDownloadGoogleSiteHtml}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            Export Complete Google Site HTML
          </button>
        </div>
      </section>
    </div>
  );
}
