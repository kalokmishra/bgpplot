import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, ShieldAlert, XCircle } from 'lucide-react';
import { GEOMETRY_REV_G, formatLxB } from '../data/geometry_rev_g';
import { generateModelReportMarkdown } from '../engine/modelReport';
import {
  VASTU_AUDIT_ITEMS,
  VastuStatus,
  generateVastuReportMarkdown,
  getVastuScoreSummary,
} from '../engine/vastuAudit';
import { runValidationChecks } from '../engine/validator';

function downloadTextFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function VastuStatusBadge({ status }: { status: VastuStatus }) {
  if (status === 'COMPLIANT') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        COMPLIANT
      </span>
    );
  }
  if (status === 'ADVISORY') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        ADVISORY
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-rose-700 whitespace-nowrap">
      <XCircle className="w-4 h-4 shrink-0" />
      NON-COMPLIANT
    </span>
  );
}

export function VastuReportView() {
  const [filter, setFilter] = useState<'ALL' | VastuStatus>('ALL');
  const summary = getVastuScoreSummary();
  const filteredItems =
    filter === 'ALL' ? VASTU_AUDIT_ITEMS : VASTU_AUDIT_ITEMS.filter((i) => i.status === filter);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            NW Corner Plot · North = −Y · East = +X · Concept Spec Section 12 Review
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Vastu Shastra Compliance Report (Rev G)
          </h1>
        </div>

        <button
          onClick={() =>
            downloadTextFile(
              generateVastuReportMarkdown(),
              'vastu_compliance_report.md',
              'text/markdown',
            )
          }
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download vastu_compliance_report.md
        </button>
      </div>

      {/* Score Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Total Zones Audited</div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.total}
          </div>
          <div className="text-xs text-slate-500 mt-1">Site, GF, FF, Terrace &amp; Roof</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Compliant Zones
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.compliant}
          </div>
          <div className="text-xs text-slate-500 mt-1">SW Masters, SE Kitchens, Entries, Terrace</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-1.5 text-xs text-amber-700 font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            Partial / Advisory
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.advisory}
          </div>
          <div className="text-xs text-slate-500 mt-1">Mandir facing, Guest room, Stacked OTS</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-1.5 text-xs text-rose-700 font-medium">
            <ShieldAlert className="w-3.5 h-3.5" />
            Non-Compliant Flags
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.nonCompliant}
          </div>
          <div className="text-xs text-slate-500 mt-1">NW Stair/OHT (+36′-6″) &amp; East/NE Baths</div>
        </div>
      </div>

      {/* Executive Verdict + Priority Action Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Executive Vastu Verdict
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            The core residential living triad of Rev G—all three <span className="font-medium text-slate-900">South-West Master Suites</span>{' '}
            (<span className="font-mono-tabular text-xs">g_master</span>, <span className="font-mono-tabular text-xs">f_bed</span>,{' '}
            <span className="font-mono-tabular text-xs">t_studio</span>), all three{' '}
            <span className="font-medium text-slate-900">South-East Kitchens &amp; Pergola Bar</span>{' '}
            (<span className="font-mono-tabular text-xs">g_kit</span>, <span className="font-mono-tabular text-xs">f_kit</span>,{' '}
            <span className="font-mono-tabular text-xs">t_bar</span>), dual North &amp; West entries, and the Open North Terrace with central skylight—align strongly with Vastu Shastra principles.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            The three structural deviations arise from stacking vertical circulation and plumbing efficiently inside a compact 25′×40′ NW corner footprint, and are logged verbatim from Section 12 for owner sign-off.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Priority Engineering &amp; Remediation Notes
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">1. OHT Relocation Option (VS-11):</span>{' '}
              Shift twin 1,000 L overhead tanks (<span className="font-mono-tabular text-xs">+36′-6″</span>) from the NW Mumty to the South-West corner of the <span className="font-mono-tabular text-xs">t_studio</span> slab (<span className="font-mono-tabular text-xs">+32′-6″</span>) if structural framing supports 2,000 kg.
            </li>
            <li>
              <span className="font-medium text-slate-900">2. East/NE Bathroom Drainage (VS-09):</span>{' '}
              Route soil and waste stacks from <span className="font-mono-tabular text-xs">g_bath1</span> and{' '}
              <span className="font-mono-tabular text-xs">f_gbath</span> immediately South/West; keep septic/inspection chambers out of the NE corner.
            </li>
            <li>
              <span className="font-medium text-slate-900">3. Mandir Prayer Orientation (VS-06):</span>{' '}
              Mount deities along the West niche edge of <span className="font-mono-tabular text-xs">g_mandir</span> so worship faces East or North.
            </li>
          </ul>
        </div>
      </div>

      {/* Filter Bar + Detailed Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Zone-by-Zone Vastu Compliance Matrix (VS-01 to VS-11)
          </h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['ALL', `All (${summary.total})`],
                ['COMPLIANT', `Compliant (${summary.compliant})`],
                ['ADVISORY', `Advisory (${summary.advisory})`],
                ['NON-COMPLIANT', `Non-Compliant (${summary.nonCompliant})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-20">ID</th>
                <th className="py-3 px-4 w-52">Element</th>
                <th className="py-3 px-4 w-28">Floor</th>
                <th className="py-3 px-4">Actual Placement vs Ideal Vastu Zone</th>
                <th className="py-3 px-4 w-36">Verdict</th>
                <th className="py-3 px-4">Architectural Impact &amp; Remedy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3.5 px-4 font-mono-tabular font-semibold text-slate-900">
                    {item.id}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-900">{item.element}</td>
                  <td className="py-3.5 px-4 text-slate-600">{item.floor}</td>
                  <td className="py-3.5 px-4 space-y-1">
                    <div className="text-slate-900">
                      <span className="text-slate-400">Actual: </span>
                      {item.actualZone}
                    </div>
                    <div className="text-slate-600">
                      <span className="text-slate-400">Ideal: </span>
                      {item.idealVastuZone}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <VastuStatusBadge status={item.status} />
                  </td>
                  <td className="py-3.5 px-4 space-y-1 text-slate-600 leading-relaxed">
                    <div>{item.impact}</div>
                    <div className="text-slate-900 font-medium">Remedy: {item.remedy}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ValidationAndSpecView() {
  const [subTab, setSubTab] = useState<'validation' | 'report'>('validation');

  return (
    <div>
      <div className="max-w-6xl mx-auto px-6 pt-6">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            onClick={() => setSubTab('validation')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'validation'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Validation Matrix (V1–V12)
          </button>
          <button
            onClick={() => setSubTab('report')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'report'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Model Report (model_report.md)
          </button>
        </div>
      </div>
      {subTab === 'validation' ? <ValidationView /> : <ReportView />}
    </div>
  );
}

export function ValidationView() {
  const results = runValidationChecks(GEOMETRY_REV_G);
  const passCount = results.filter((r) => r.status === 'PASS').length;
  const warnCount = results.filter((r) => r.status === 'WARN').length;

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Section 11 · Automated Geometry &amp; Deliverable Audit</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Rev G Model Validation (V1–V12)
          </h1>
        </div>
        <div className="flex items-center gap-6 text-sm text-slate-600 font-mono-tabular">
          <span>{passCount} Passed</span>
          <span aria-hidden="true">·</span>
          <span>{warnCount} Flagged</span>
          <span aria-hidden="true">·</span>
          <span>{results.length} Total Checks</span>
        </div>
      </div>

      {/* Floor Area Rollup */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {GEOMETRY_REV_G.floors.map((floor) => {
          const computed = floor.rooms.reduce((s, r) => s + r.w_ft * r.h_ft, 0);
          const residual = floor.rooms
            .filter((r) => r.kind === 'residual')
            .reduce((s, r) => s + r.w_ft * r.h_ft, 0);
          return (
            <div key={floor.key} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">{floor.level}</div>
              <div className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                {floor.label}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-slate-400">Computed</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                    {computed.toFixed(1)} sq ft
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Residual</div>
                  <div className="font-mono-tabular font-medium text-slate-700 mt-0.5">
                    {residual.toFixed(1)} sq ft
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Rooms</div>
                  <div className="font-mono-tabular font-medium text-slate-700 mt-0.5">
                    {floor.rooms.length}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* V1-V12 Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-16">ID</th>
                <th className="py-3 px-4 w-44">Check</th>
                <th className="py-3 px-4">Pass Condition</th>
                <th className="py-3 px-4">Measured Value</th>
                <th className="py-3 px-4 w-28">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {results.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono-tabular font-semibold text-slate-900">{r.id}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-900">{r.check}</td>
                  <td className="py-3.5 px-4 text-slate-600">{r.passCondition}</td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-700">{r.measured}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold ${
                        r.status === 'PASS'
                          ? 'text-emerald-700'
                          : r.status === 'WARN'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {r.status === 'PASS' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {r.status === 'WARN' && <AlertTriangle className="w-4 h-4 shrink-0" />}
                      {r.status === 'FAIL' && <XCircle className="w-4 h-4 shrink-0" />}
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Room Schedule Audit (L × B Format) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            JSON Source-of-Truth Room Coordinates (L × B Format)
          </h2>
          <button
            onClick={() =>
              downloadTextFile(
                JSON.stringify(GEOMETRY_REV_G, null, 2),
                'geometry_rev_g.json',
                'application/json',
              )
            }
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Download geometry_rev_g.json
          </button>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Floor</th>
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-4">Room Name</th>
                <th className="py-2.5 px-4">Origin (x, y)</th>
                <th className="py-2.5 px-4">Size (L × B)</th>
                <th className="py-2.5 px-4">Area</th>
                <th className="py-2.5 px-4">Wall Ht</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {GEOMETRY_REV_G.floors.flatMap((fl) =>
                fl.rooms.map((rm) => (
                  <tr key={rm.id} className={rm.kind === 'residual' ? 'bg-slate-50/50 text-slate-500' : ''}>
                    <td className="py-2 px-4">{fl.key.toUpperCase()}</td>
                    <td className="py-2 px-4 font-mono-tabular font-medium text-slate-900">{rm.id}</td>
                    <td className="py-2 px-4">{rm.name}</td>
                    <td className="py-2 px-4 font-mono-tabular">
                      {rm.x_ft}′, {rm.y_ft}′
                    </td>
                    <td className="py-2 px-4 font-mono-tabular">
                      {formatLxB(rm.w_ft, rm.h_ft)}
                    </td>
                    <td className="py-2 px-4 font-mono-tabular">{(rm.w_ft * rm.h_ft).toFixed(1)} sq ft</td>
                    <td className="py-2 px-4 font-mono-tabular">{rm.wall_height_ft}′</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function ReportView() {
  const markdown = generateModelReportMarkdown();

  return (
    <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Section 12 &amp; Hand-Off Documentation</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Model Report (model_report.md)
          </h1>
        </div>
        <button
          onClick={() => downloadTextFile(markdown, 'model_report.md', 'text/markdown')}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download model_report.md
        </button>
      </div>

      {/* Key Architectural Findings Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Spec vs JSON Conflicts Resolved
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">First Floor Sum (994.0 + 6.0 sq ft):</span>{' '}
              The 6.0 sq ft unallocated band along y = 15.0–15.5 ft houses the 9″ solid separation wall, reconciling to 1,000.0 sq ft.
            </li>
            <li>
              <span className="font-medium text-slate-900">Table vs JSON Rounding:</span>{' '}
              g_ext (1.875′ × 6.625′), f_tliv (15.0′ × 9.125′), and f_store (6.75′ × 7.625′) follow exact JSON values.
            </li>
            <li>
              <span className="font-medium text-slate-900">View 6 Camera Z:</span>{' '}
              Interpreted as +6′-0″ above Terrace FFL (+22′-6″ → +28′-6″) so the terrace interior &amp; 3′×3′ skylight curb are framed cleanly.
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Elevation Fixes &amp; Review Flags
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">Fixed North &amp; West Elevations:</span>{' '}
              North elevation places the NW Stair Tower on the RIGHT (facing South); West elevation places the NW Stair Tower on the LEFT (facing East).
            </li>
            <li>
              <span className="font-medium text-slate-900">Vastu Deviations:</span>{' '}
              Dog-leg stair and twin 1,000 L OHT sit in the NW quadrant; g_bath1 and f_gbath sit on the east edge near NE.
            </li>
            <li>
              <span className="font-medium text-slate-900">Elder Accessibility &amp; Structure:</span>{' '}
              Bath doors built at 2′-6″ (2′-9″ recommended); 2′-6″ plinth lacks 1:12 ramp; structural columns marked <span className="font-mono-tabular text-xs">TODO_STRUCTURE</span>.
            </li>
          </ul>
        </div>
      </div>

      {/* Full Markdown Output */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
          Generated Deliverable · model_report.md
        </div>
        <pre className="p-6 text-xs font-mono-tabular text-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {markdown}
        </pre>
      </div>
    </div>
  );
}
