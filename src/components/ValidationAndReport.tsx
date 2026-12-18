import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Download, ShieldAlert, XCircle } from 'lucide-react';
import { GEOMETRY_REV_G, computeNetClearAreaBreakdown, formatLxB } from '../data/geometry_rev_g';
import { generateModelReportMarkdown } from '../engine/modelReport';
import {
  DECISION_LOG_ITEMS,
  generateBatchAReportMarkdown,
  generateBatchBReportMarkdown,
  generateDecisionLogMarkdown,
  generateFixReportMarkdown,
  getFixAuditRows,
} from '../engine/reports';
import {
  VASTU_AUDIT_ITEMS,
  VastuStatus,
  generateVastuReportMarkdown,
  getVastuScoreSummary,
} from '../engine/vastuAudit';
import { runValidationChecks } from '../engine/validator';
import { downloadTextOrJson } from '../utils/download';

function downloadTextFile(content: string, filename: string, mime: string) {
  downloadTextOrJson(content, filename, mime);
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
              <span className="font-medium text-slate-900">3. Pooja / Mandir Placement &amp; Facing (OPEN — D8):</span>{' '}
              The Mandir cabinet backs the internal g_bed1 partition at x = 15′-1½″ (opening West so worshippers face East while praying), while physically located in the North-Center zone (y = 15′-3″..18′-3″) rather than the pure North-East Ishanya corner.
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
  const [subTab, setSubTab] = useState<'validation' | 'audit' | 'report'>('validation');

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
            Measured Checks (V1–V17)
          </button>
          <button
            onClick={() => setSubTab('audit')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'audit'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Audit Fixes &amp; Decision Log
          </button>
          <button
            onClick={() => setSubTab('report')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'report'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Model, Batch A &amp; Batch B Reports
          </button>
        </div>
      </div>
      {subTab === 'validation' ? (
        <ValidationView />
      ) : subTab === 'audit' ? (
        <AuditAndDecisionView />
      ) : (
        <ReportView />
      )}
    </div>
  );
}

export function ValidationView() {
  const results = runValidationChecks(GEOMETRY_REV_G);
  const passCount = results.filter((r) => r.status === 'PASS').length;
  const failCount = results.filter((r) => r.status === 'FAIL').length;
  const unverifiedCount = results.filter((r) => r.status === 'NOT VERIFIED').length;

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Honest Measured Area, Structure, Door &amp; Spec Verification</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Dimensions &amp; Quality Checklist (V1–V17)
          </h1>
        </div>
        <div className="flex items-center gap-5 text-sm text-slate-600 font-mono-tabular">
          <span className="text-emerald-700 font-semibold">{passCount} PASS</span>
          <span aria-hidden="true">·</span>
          <span className="text-rose-700 font-semibold">{failCount} FAIL</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 font-semibold">{unverifiedCount} NOT VERIFIED</span>
          <span aria-hidden="true">·</span>
          <span>{results.length} Checks</span>
        </div>
      </div>

      {/* Floor Area Rollup (Rev G.7: Computed from JSON walls[] + rooms[], zero plug) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {GEOMETRY_REV_G.floors.map((floor) => {
          const breakdown = computeNetClearAreaBreakdown(floor.key, floor.rooms, floor.walls);
          return (
            <div key={floor.key} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">{floor.level}</div>
              <div className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                {floor.label}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-400">Net Clear Rooms</div>
                  <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                    {breakdown.netClearLabelledSqft.toFixed(1)} sq ft
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Masonry Walls (Once)</div>
                  <div className="font-mono-tabular font-medium text-slate-700 mt-0.5">
                    {breakdown.wallAreaSqft.toFixed(1)} sq ft
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Net Residual</div>
                  <div className="font-mono-tabular font-medium text-amber-800 mt-0.5">
                    {breakdown.netResidualSqft.toFixed(1)} sq ft
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Computed Exact Sum</div>
                  <div className="font-mono-tabular font-semibold text-emerald-700 mt-0.5">
                    {breakdown.exactSumSqft.toFixed(2)} sq ft
                  </div>
                </div>
              </div>
              <div className="mt-2.5 text-[11px] text-slate-500 font-mono-tabular">
                Gross room boxes (centerline): {breakdown.grossLabelledSqft.toFixed(1)} sq ft · 1-dec sum: {breakdown.roundedSumSqft.toFixed(1)}
              </div>
            </div>
          );
        })}
      </div>

      {/* V1-V15 Measured Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-16">ID</th>
                <th className="py-3 px-4 w-48">Check</th>
                <th className="py-3 px-4">Pass Condition</th>
                <th className="py-3 px-4">Measured Value</th>
                <th className="py-3 px-4 w-36">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {results.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3.5 px-4 font-mono-tabular font-semibold text-slate-900">{r.id}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-900">{r.check}</td>
                  <td className="py-3.5 px-4 text-slate-600 text-xs">{r.passCondition}</td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-700">{r.measured}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold whitespace-nowrap ${
                        r.status === 'PASS'
                          ? 'text-emerald-700'
                          : r.status === 'NOT VERIFIED'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {r.status === 'PASS' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {r.status === 'NOT VERIFIED' && <Clock className="w-4 h-4 shrink-0" />}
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
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Complete Room-by-Room Size List (Length × Width)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Source version: {GEOMETRY_REV_G.version} · Columns in model: {GEOMETRY_REV_G.columns_count}
            </p>
          </div>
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
                <th className="py-2.5 px-4">Grid Size (L × B)</th>
                <th className="py-2.5 px-4">Net Clear Area</th>
                <th className="py-2.5 px-4">Gross Box</th>
                <th className="py-2.5 px-4">Ceiling Height</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {GEOMETRY_REV_G.floors.flatMap((fl) => {
                const breakdown = computeNetClearAreaBreakdown(fl.key, fl.rooms, fl.walls);
                return fl.rooms.map((rm) => {
                  const netSqft = breakdown.roomNetById[rm.id] ?? rm.net_clear_sqft ?? 0;
                  return (
                    <tr key={rm.id} className={rm.kind === 'residual' ? 'bg-slate-50/50 text-slate-500' : ''}>
                      <td className="py-2 px-4 font-medium text-slate-700">{fl.label}</td>
                      <td className="py-2 px-4 font-medium text-slate-900">{rm.name}</td>
                      <td className="py-2 px-4 font-mono-tabular">
                        {formatLxB(rm.w_ft, rm.h_ft)}
                      </td>
                      <td className="py-2 px-4 font-mono-tabular font-semibold text-slate-900">
                        {netSqft.toFixed(1)} sq ft
                      </td>
                      <td className="py-2 px-4 font-mono-tabular text-slate-500">
                        {(rm.w_ft * rm.h_ft).toFixed(1)} sq ft
                      </td>
                      <td className="py-2 px-4 font-mono-tabular">{rm.wall_height_ft}′</td>
                    </tr>
                  );
                });
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AuditAndDecisionView() {
  const fixRows = getFixAuditRows();
  const openCount = DECISION_LOG_ITEMS.filter((d) => d.status === 'OPEN').length;

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Audit Remediation Tracker (F1–F15) &amp; Spec Departures (D1–D18)</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Audit Fixes &amp; Decision Log
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => downloadTextFile(generateDecisionLogMarkdown(), 'decision_log.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            decision_log.md
          </button>
          <button
            onClick={() => downloadTextFile(generateBatchBReportMarkdown(), 'batch_B_report.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            batch_B_report.md
          </button>
          <button
            onClick={() => downloadTextFile(generateFixReportMarkdown(), 'fix_report.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            fix_report.md
          </button>
        </div>
      </div>

      {/* Audit Findings F1-F15 */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Audit Findings F1–F15 Resolution Status
          </h2>
          <span className="text-xs font-mono-tabular text-slate-500">
            Structure: {GEOMETRY_REV_G.columns_count} columns · Stair well: 8′-10″
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-3 px-4 w-16">ID</th>
                <th className="py-3 px-4 w-24">Severity</th>
                <th className="py-3 px-4 w-60">Finding</th>
                <th className="py-3 px-4 w-24">Status</th>
                <th className="py-3 px-4">Measured Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fixRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900">{row.id}</td>
                  <td className="py-3 px-4 text-slate-600">{row.severity}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{row.title}</td>
                  <td className="py-3 px-4 font-mono-tabular font-semibold">
                    <span
                      className={
                        row.status === 'FIXED'
                          ? 'text-emerald-700'
                          : row.status === 'PARTIAL'
                            ? 'text-amber-700'
                            : 'text-sky-700'
                      }
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 leading-relaxed">{row.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Decision Log D1-D12 */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Decision Log ({openCount} OPEN awaiting client/engineer sign-off)
          </h2>
          <span className="text-xs text-slate-500">Logged per Working Rule §1</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-3 px-4 w-14">ID</th>
                <th className="py-3 px-4 w-48">Item</th>
                <th className="py-3 px-4">Original Value</th>
                <th className="py-3 px-4">New Value</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4 w-24">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DECISION_LOG_ITEMS.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-slate-900">{d.id}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{d.item}</td>
                  <td className="py-3 px-4 text-slate-600">{d.originalValue}</td>
                  <td className="py-3 px-4 text-slate-900">{d.newValue}</td>
                  <td className="py-3 px-4 text-slate-600 leading-relaxed">{d.reason}</td>
                  <td className="py-3 px-4 font-mono-tabular font-semibold">
                    <span className={d.status === 'DECIDED' ? 'text-emerald-700' : 'text-amber-700'}>
                      {d.status}
                    </span>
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

export function ReportView() {
  const modelMd = generateModelReportMarkdown();
  const batchAMd = generateBatchAReportMarkdown();
  const batchBMd = generateBatchBReportMarkdown();

  return (
    <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Honest Summary of Geometry, Structure &amp; Open Decisions</p>
          <h1 className="font-display text-2xl font-semibold text-slate-900 mt-1">
            Model, Batch A &amp; Batch B Reports
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => downloadTextFile(batchAMd, 'batch_A_report.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            batch_A_report.md
          </button>
          <button
            onClick={() => downloadTextFile(batchBMd, 'batch_B_report.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            batch_B_report.md
          </button>
          <button
            onClick={() => downloadTextFile(generateDecisionLogMarkdown(), 'decision_log.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            decision_log.md
          </button>
          <button
            onClick={() => downloadTextFile(generateFixReportMarkdown(), 'fix_report.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            fix_report.md
          </button>
          <button
            onClick={() => downloadTextFile(modelMd, 'model_report.md', 'text/markdown')}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            model_report.md
          </button>
        </div>
      </div>

      {/* Key Architectural Findings Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Batch A &amp; Batch B Geometry Fixes
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">Stair Well (8′-10″) &amp; 3′-6″ Landings (D1, D13, D16):</span>{' '}
              GF &amp; TF landings set to 3′-6″ (y = 11′-9″..15′-3″) while FF shared landing stays 5′-6″ for dual-unit access; OHT tanks (4.5 ft dia × 4.5 ft) anchored in JSON at (4.42, 3.0) &amp; (4.42, 7.5).
            </li>
            <li>
              <span className="font-medium text-slate-900">Zero Invented Pillars (F2, FIXED):</span>{' '}
              Removed the 16-column/floor grid and P1–P4 / R1–R4 / C1–C4 labels everywhere. Replaced with <span className="font-mono-tabular">TODO_STRUCTURE</span> notes pending structural engineer sign-off.
            </li>
            <li>
              <span className="font-medium text-slate-900">Unplugged Net Clear Plot Accounting (F3, V4 stays FAIL):</span>{' '}
              Wall rectangles stored in JSON (<span className="font-mono-tabular">floors[].walls</span>): Net Clear Rooms (793.5 / 778.9 / 814.8 sq ft) + Masonry Walls counted once (132.8 / 143.2 / 129.3 sq ft) + Net Residual (73.8 / 77.9 / 55.9 sq ft) = 1,000.00 sq ft exact per floor (no subtraction plug).
            </li>
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Entry Lobbies, Car Clearance &amp; Plan Clean-Up
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <span className="font-medium text-slate-900">Twin-Leaf Entry &amp; Car Passenger Clearance (F4–F5, OPEN D17):</span>{' '}
              GF North entry (3′-0″) uses twin-leaf <span className="font-mono-tabular">gf_d_main</span> (2×1′-6″ inward, 0.00 ft porch intrusion) while the Brezza centers at x = 10.83..16.75 leaving 1′-6″ (18.0″) East passenger door clearance, 2′-0″ (24.0″) West driver aisle, 1′-5″ (17.0″) rear gap to the <span className="font-mono-tabular">g_car</span> line (y=14.75) &amp; 1′-11″ (23.0″) to door centerline (y=15.25).
            </li>
            <li>
              <span className="font-medium text-slate-900">Plan Clean-Up &amp; D1a Guest Door (F7, FIXED / OPEN D18):</span>{' '}
              Corrected <span className="font-mono-tabular">g_sland</span> to &ldquo;Stair bottom landing&rdquo;, eliminated all overlapping SVG text labels, restored <span className="font-mono-tabular">OWNER WEST ENTRY 3′-0″</span>, and logged Guest door <span className="font-mono-tabular">D1a</span> (2′-9″) as <span className="font-mono-tabular">OPEN D18</span>.
            </li>
            <li>
              <span className="font-medium text-slate-900">Honest Vastu Notes (F14–F15):</span>{' '}
              NW Stair + Water Tanks and East/NE bathrooms remain <span className="font-mono-tabular">NON-COMPLIANT</span> with engineering/remedy notes; Mandir placement is logged <span className="font-mono-tabular">OPEN</span> (D8).
            </li>
          </ul>
        </div>
      </div>

      {/* Full Markdown Output */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
          model_report.md Preview
        </div>
        <pre className="p-6 text-xs font-mono-tabular text-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {modelMd}
        </pre>
      </div>
    </div>
  );
}
