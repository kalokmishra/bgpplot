import { useRef, useState } from 'react';
import {
  Camera,
  Download,
  FileBox,
  FileCheck2,
  FileCode2,
  FileText,
  Globe,
  X,
} from 'lucide-react';
import { CAMERA_VIEWS, CUTAWAY_VIEWS, GEOMETRY_REV_G } from './data/geometry_rev_g';
import { generateModelReportMarkdown } from './engine/modelReport';
import {
  generateBatchAReportMarkdown,
  generateBatchBReportMarkdown,
  generateDecisionLogMarkdown,
  generateFixReportMarkdown,
} from './engine/reports';
import { SeasonId } from './engine/solarSimulation';
import { generateVastuReportMarkdown } from './engine/vastuAudit';
import { PlansAndSections } from './components/PlansAndSections';
import { PresentationAndExport } from './components/PresentationAndExport';
import { ResidenceViewport, ViewportExportHandle } from './components/ResidenceViewport';
import { ValidationAndSpecView, VastuReportView } from './components/ValidationAndReport';
import { CarOption } from './three/furniture';
import { downloadStaticPdf, downloadTextOrJson } from './utils/download';

type WorkspaceTab = '3d' | 'plans' | 'vastu' | 'validation' | 'dossier';

const FRIENDLY_EXPORT_VIEWS: Record<string, string> = {
  view_1: 'Street Corner View (Wide Angle)',
  view_2: 'Front Road View (Facing House)',
  view_3: 'Side Lane View (Looking East)',
  view_4: 'Aerial Roof & Plot Overview',
  view_5: 'Back Corner Overview',
  view_6: 'Roof Terrace Seating Area',
  iso_gf: 'Ground Floor 3D Cutout',
  iso_ff: 'First Floor 3D Cutout',
  iso_tf: 'Terrace Floor 3D Cutout',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('3d');
  const [activeViewId, setActiveViewId] = useState<string>('view_1');
  const [solarMinutes, setSolarMinutes] = useState<number>(630);
  const [solarSeason, setSolarSeason] = useState<SeasonId>('summer');
  const [carOption, setCarOption] = useState<CarOption>('brezza');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null);
  const viewportRef = useRef<ViewportExportHandle | null>(null);

  const downloadFile = (content: string, filename: string, mime: string) => {
    downloadTextOrJson(content, filename, mime);
  };

  const handleDownloadPdf = async (file: string) => {
    setDownloadingPdf(file);
    setExportStatus(`Downloading ${file}…`);
    try {
      await downloadStaticPdf(file);
      setExportStatus(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setExportStatus(`Unable to download ${file}: ${msg}`);
    } finally {
      setDownloadingPdf(null);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8F9FA] text-slate-900 overflow-hidden print-scroll-reset">
      {/* Top Bar Contract: exact 3 zones separated by gap-8 */}
      <header className="no-print h-14 px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0 z-30">
        {/* Zone 1: Single-line Wordmark */}
        <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Bhagalpur 25×40 Home
        </span>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
          {(
            [
              ['3d', '3D Home'],
              ['plans', 'Floor Plans & Views'],
              ['vastu', 'Vastu Check'],
              ['validation', 'Room Sizes & Notes'],
              ['dossier', 'Print & Share'],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              onClick={() => setActiveTab(tabId)}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === tabId
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            onClick={() => {
              if (activeTab !== '3d') setActiveTab('3d');
              setExportModalOpen(true);
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Download / Export
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 min-h-0 relative print-scroll-reset">
        {/* Keep 3D viewport mounted while hidden so WebGL renders & dossier capture always succeed */}
        <div className={activeTab === '3d' ? 'w-full h-full' : 'hidden'}>
          <ResidenceViewport
            ref={viewportRef}
            activeViewId={activeViewId}
            onSelectView={setActiveViewId}
            solarMinutes={solarMinutes}
            solarSeason={solarSeason}
            onChangeSolarMinutes={setSolarMinutes}
            onChangeSolarSeason={setSolarSeason}
            carOption={carOption}
            onChangeCarOption={setCarOption}
            onExportStatus={setExportStatus}
          />
        </div>

        {activeTab === 'plans' && (
          <div className="w-full h-full overflow-y-auto">
            <PlansAndSections
              solarMinutes={solarMinutes}
              solarSeason={solarSeason}
              onChangeSolarMinutes={setSolarMinutes}
              onChangeSolarSeason={setSolarSeason}
              carOption={carOption}
              onChangeCarOption={setCarOption}
            />
          </div>
        )}

        {activeTab === 'vastu' && (
          <div className="w-full h-full overflow-y-auto">
            <VastuReportView />
          </div>
        )}

        {activeTab === 'validation' && (
          <div className="w-full h-full overflow-y-auto">
            <ValidationAndSpecView />
          </div>
        )}

        {activeTab === 'dossier' && (
          <div className="w-full h-full overflow-y-auto print-scroll-reset">
            <PresentationAndExport
              carOption={carOption}
              onCapture3DRenders={() =>
                viewportRef.current?.captureDossierRenders() ?? Promise.resolve(null)
              }
            />
          </div>
        )}
      </main>

      {/* Export Studio Modal */}
      {exportModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Download Home Designs &amp; Reports
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Save high-resolution photos, 3D floor cutouts, 3D model files, Vastu summary, or printable booklet
                </p>
              </div>
              <button
                onClick={() => setExportModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                aria-label="Close download modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {exportStatus && (
                <div className="px-4 py-2.5 bg-slate-900 text-white text-xs rounded-lg font-medium">
                  {exportStatus}
                </div>
              )}

              {/* Exterior Perspective Renders */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Exterior &amp; Terrace 3D Photos (Views 1–6)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => viewportRef.current?.exportAllViews(1920, 1080)}
                      className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                    >
                      Save All HD Photos
                    </button>
                    <button
                      onClick={() => viewportRef.current?.exportAllViews(4000, 3000)}
                      className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap"
                    >
                      Save All Print Quality
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {CAMERA_VIEWS.map((view) => (
                    <div
                      key={view.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          View {view.index}: {FRIENDLY_EXPORT_VIEWS[view.id] ?? view.name}
                        </div>
                        <div className="text-slate-500 mt-0.5">{view.notes}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => viewportRef.current?.exportViewPng(view, 1920, 1080)}
                          className="px-2.5 py-1.5 font-medium border border-slate-200 rounded hover:bg-slate-50 text-slate-700 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          HD Photo
                        </button>
                        <button
                          onClick={() => viewportRef.current?.exportViewPng(view, 4000, 3000)}
                          className="px-2.5 py-1.5 font-medium bg-slate-100 hover:bg-slate-200 rounded text-slate-900 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          Print Size
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3D Isometric Cutaways */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Floor-by-Floor 3D Cutout Photos
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {CUTAWAY_VIEWS.map((view) => (
                    <div
                      key={view.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          {FRIENDLY_EXPORT_VIEWS[view.id] ?? view.name}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {view.cutaway === 'gf'
                            ? 'Parking bay, Pooja space, Living + Dining, Kitchen & 2 Bedrooms'
                            : view.cutaway === 'ff'
                              ? 'Guest Suite, Store Room, Solid Separation Wall & 1BHK Apartment'
                              : 'Open North Terrace, Skylight, South Studio & Covered Roof Bar'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => viewportRef.current?.exportCutawayPng(view, 1920, 1080)}
                          className="px-2.5 py-1.5 font-medium border border-slate-200 rounded hover:bg-slate-50 text-slate-700 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          HD Photo
                        </button>
                        <button
                          onClick={() => viewportRef.current?.exportCutawayPng(view, 4000, 3000)}
                          className="px-2.5 py-1.5 font-medium bg-slate-100 hover:bg-slate-200 rounded text-slate-900 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          Print Size
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3D Model + Documentation + Web Kit */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  onClick={() => viewportRef.current?.exportGlbModel()}
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileBox className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">3D Model</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Download .glb</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateVastuReportMarkdown(), 'vastu_compliance_report.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileCheck2 className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Vastu Report</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">VS-01..VS-11</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateModelReportMarkdown(), 'model_report.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileText className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Model Report</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">model_report.md</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateDecisionLogMarkdown(), 'decision_log.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileText className="w-4 h-4 text-amber-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Decision Log</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">D1–D18 (OPEN/DECIDED)</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateFixReportMarkdown(), 'fix_report.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileCheck2 className="w-4 h-4 text-emerald-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Fix Report</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">F1–F15 &amp; V1–V17</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateBatchAReportMarkdown(), 'batch_A_report.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileText className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Batch A Report</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Stair &amp; Pillars</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateBatchBReportMarkdown(), 'batch_B_report.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileText className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Batch B Report</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Areas, Entry &amp; OHT</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(JSON.stringify(GEOMETRY_REV_G, null, 2), 'geometry_rev_g.json', 'application/json')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileCode2 className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Room Data</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">geometry_rev_g.json</div>
                </button>
                <button
                  onClick={() => {
                    setExportModalOpen(false);
                    setActiveTab('dossier');
                  }}
                  className="p-3 border border-slate-900 bg-slate-900 text-white rounded-xl text-left hover:bg-slate-800 transition-colors"
                >
                  <Globe className="w-4 h-4 text-white mb-1.5" />
                  <div className="text-xs font-semibold">Print &amp; Website</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">PDF &amp; Google Site</div>
                </button>
              </div>

              {/* Direct A4 Vector PDF Downloads */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h3 className="text-xs font-semibold text-slate-700">
                  A4 Vector Plans &amp; Sections (PDF Drawings)
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    ['plan_gf.pdf', 'plan_gf.pdf'],
                    ['plan_ff.pdf', 'plan_ff.pdf'],
                    ['plan_tf.pdf', 'plan_tf.pdf'],
                    ['section_aa.pdf', 'section_aa.pdf'],
                    ['section_bb.pdf', 'section_bb.pdf'],
                  ].map(([file, label]) => (
                    <button
                      key={file}
                      type="button"
                      disabled={downloadingPdf === file}
                      onClick={() => void handleDownloadPdf(file)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      {downloadingPdf === file ? 'Downloading…' : label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
