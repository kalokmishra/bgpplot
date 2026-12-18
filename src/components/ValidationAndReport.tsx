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
            North-West Corner Plot · Main Road on North · 10 ft Side Lane on West
          </p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Vastu Shastra Compliance Check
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
          Download Vastu Summary
        </button>
      </div>

      {/* Score Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Areas Checked</div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.total}
          </div>
          <div className="text-xs text-slate-500 mt-1">Plot, All 3 Floors &amp; Roof</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Vastu Compliant
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.compliant}
          </div>
          <div className="text-xs text-slate-500 mt-1">South-West Bedrooms, South-East Kitchens &amp; Entries</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-1.5 text-xs text-amber-700 font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            Needs Attention
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.advisory}
          </div>
          <div className="text-xs text-slate-500 mt-1">Pooja Direction, Guest Suite, Washing Shaft</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-1.5 text-xs text-rose-700 font-medium">
            <ShieldAlert className="w-3.5 h-3.5" />
            Requires Remedy
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mt-1">
            {summary.nonCompliant}
          </div>
          <div className="text-xs text-slate-500 mt-1">North-West Stair/Water Tank &amp; East Bathrooms</div>
        </div>
      </div>

      {/* Executive Verdict + Priority Action Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Overall Vastu Summary
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            The core living spaces of your home—all three{' '}
            <span className="font-medium text-slate-900">South-West Master Bedrooms</span>{' '}
            (Ground Floor, First Floor, and Terrace Studio), all three{' '}
            <span className="font-medium text-slate-900">South-East Kitchens &amp; Roof Bar</span>,
            main North &amp; West entrances, and the open North Terrace—align strongly with Vastu Shastra principles.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            The three exceptions come from keeping stairs and plumbing stacked neatly inside a compact 25′×40′ plot. Practical workarounds for each are listed right beside them.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Recommended Vastu Improvements
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">1. Roof Water Tanks Placement:</span>{' '}
              Move the twin 1,000 L overhead tanks from the North-West stair roof to the South-West roof slab above the Terrace Studio if your structural engineer approves the extra weight.
            </li>
            <li>
              <span className="font-medium text-slate-900">2. East &amp; North-East Bathroom Pipes:</span>{' '}
              Route drain pipes from the Ground Floor Attached Bath and First Floor Guest Bath straight toward the South/West; keep septic tanks well outside the North-East corner.
            </li>
            <li>
              <span className="font-medium text-slate-900">3. Pooja / Mandir Facing:</span>{' '}
              The Mandir faces West (backed against the East niche edge) so you naturally face East while praying.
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
            Room Sizes &amp; Quality Checks
          </button>
          <button
            onClick={() => setSubTab('report')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'report'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Architect Design Notes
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
          <p className="text-xs text-slate-500">Automated Area, Wall &amp; Layout Verification</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Home Dimensions &amp; Quality Checklist
          </h1>
        </div>
        <div className="flex items-center gap-6 text-sm text-slate-600 font-mono-tabular">
          <span>{passCount} Passed</span>
          <span aria-hidden="true">·</span>
          <span>{warnCount} Reminders</span>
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
            Complete Room-by-Room Size List (Length × Width)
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
            Download Room Data (.json)
          </button>
        </div>
        <div className="overflow-x-auto max-h-[420px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-4">Floor</th>
                <th className="py-2.5 px-4">Room Name</th>
                <th className="py-2.5 px-4">Size (L × B)</th>
                <th className="py-2.5 px-4">Area</th>
                <th className="py-2.5 px-4">Ceiling Height</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {GEOMETRY_REV_G.floors.flatMap((fl) =>
                fl.rooms.map((rm) => (
                  <tr key={rm.id} className={rm.kind === 'residual' ? 'bg-slate-50/50 text-slate-500' : ''}>
                    <td className="py-2 px-4 font-medium text-slate-700">{fl.label}</td>
                    <td className="py-2 px-4 font-medium text-slate-900">{rm.name}</td>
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
          <p className="text-xs text-slate-500">Summary of Design Choices &amp; Important Reminders</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Architect Design Notes
          </h1>
        </div>
        <button
          onClick={() => downloadTextFile(markdown, 'model_report.md', 'text/markdown')}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download Design Notes
        </button>
      </div>

      {/* Key Architectural Findings Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Exact Floor Area Alignment
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">First Floor Wall Separation (1,000 sq ft total):</span>{' '}
              The 9″ solid separation wall between the Guest Suite and rental 1BHK apartment accounts for the extra 6.0 sq ft, keeping total area exact at 1,000 sq ft.
            </li>
            <li>
              <span className="font-medium text-slate-900">Exact Room Measurements:</span>{' '}
              The exterior foyer, rental living hall (15′ × 9′-1½″), and owner store room (6′-9″ × 7′-7½″) match exact plot measurements.
            </li>
            <li>
              <span className="font-medium text-slate-900">Terrace Eye-Level Camera:</span>{' '}
              The terrace camera sits 6 ft above the terrace floor (+28′-6″ high) so the seating lounge and skylight frame naturally.
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Corrected Views &amp; Practical Reminders
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">Front &amp; Side Views Fixed:</span>{' '}
              Standing on the North road looking at the house, the Staircase Tower sits on the right; standing on the West side lane, it sits on the left.
            </li>
            <li>
              <span className="font-medium text-slate-900">Vastu Notes:</span>{' '}
              The staircase and roof water tanks sit in the North-West corner, and two bathrooms sit along the East edge—see Vastu Check for simple fixes.
            </li>
            <li>
              <span className="font-medium text-slate-900">Elder-Friendly Access &amp; Pillars:</span>{' '}
              Bathroom doors are 2′-6″ wide (widening to 2′-9″ helps wheelchair access), steps lead up to the 2′-6″ raised plinth, and support pillar sizes need structural engineer sign-off before building.
            </li>
          </ul>
        </div>
      </div>

      {/* Full Markdown Output */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
          Complete Architect Notes (Plain Text)
        </div>
        <pre className="p-6 text-xs font-mono-tabular text-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {markdown}
        </pre>
      </div>
    </div>
  );
}
