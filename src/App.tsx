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
import { SeasonId } from './engine/solarSimulation';
import { generateVastuReportMarkdown } from './engine/vastuAudit';
import { PlansAndSections } from './components/PlansAndSections';
import { PresentationAndExport } from './components/PresentationAndExport';
import { ResidenceViewport, ViewportExportHandle } from './components/ResidenceViewport';
import { ValidationAndSpecView, VastuReportView } from './components/ValidationAndReport';

type WorkspaceTab = '3d' | 'plans' | 'vastu' | 'validation' | 'dossier';

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('3d');
  const [activeViewId, setActiveViewId] = useState<string>('view_1');
  const [solarMinutes, setSolarMinutes] = useState<number>(630);
  const [solarSeason, setSolarSeason] = useState<SeasonId>('summer');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const viewportRef = useRef<ViewportExportHandle | null>(null);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8F9FA] text-slate-900 overflow-hidden print-scroll-reset">
      {/* Top Bar Contract: exact 3 zones separated by gap-8 */}
      <header className="no-print h-14 px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0 z-30">
        {/* Zone 1: Single-line Wordmark */}
        <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Bhagalpur 25×40 · Rev G
        </span>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
          {(
            [
              ['3d', '3D Model'],
              ['plans', 'Plans & Elevations'],
              ['vastu', 'Vastu Report'],
              ['validation', 'Validation & Spec'],
              ['dossier', 'PDF & Site Kit'],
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
            Export Package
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
                  Export Architectural Deliverables
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  sRGB PNG views &amp; 3D cutaways, hierarchical GLB, Vastu report, JSON, and PDF / Google Sites kit
                </p>
              </div>
              <button
                onClick={() => setExportModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                aria-label="Close export modal"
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
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Photorealistic Camera Renders (Views 1–6)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => viewportRef.current?.exportAllViews(1920, 1080)}
                      className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                    >
                      Batch 5 Previews (1920×1080)
                    </button>
                    <button
                      onClick={() => viewportRef.current?.exportAllViews(4000, 3000)}
                      className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap"
                    >
                      Batch 5 Finals (4000×3000)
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
                          View {view.index}: {view.name}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {view.lensMm} mm · {view.notes}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => viewportRef.current?.exportViewPng(view, 1920, 1080)}
                          className="px-2.5 py-1.5 font-medium border border-slate-200 rounded hover:bg-slate-50 text-slate-700 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          1080p
                        </button>
                        <button
                          onClick={() => viewportRef.current?.exportViewPng(view, 4000, 3000)}
                          className="px-2.5 py-1.5 font-medium bg-slate-100 hover:bg-slate-200 rounded text-slate-900 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          4000×3000
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3D Isometric Cutaways */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  3D Isometric Cutaway Renders (Ground, First &amp; Terrace)
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {CUTAWAY_VIEWS.map((view) => (
                    <div
                      key={view.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{view.name}</div>
                        <div className="text-slate-500 mt-0.5">
                          {view.lensMm} mm · Studio Isometric ({view.cutaway.toUpperCase()})
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => viewportRef.current?.exportCutawayPng(view, 1920, 1080)}
                          className="px-2.5 py-1.5 font-medium border border-slate-200 rounded hover:bg-slate-50 text-slate-700 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          1080p
                        </button>
                        <button
                          onClick={() => viewportRef.current?.exportCutawayPng(view, 4000, 3000)}
                          className="px-2.5 py-1.5 font-medium bg-slate-100 hover:bg-slate-200 rounded text-slate-900 flex items-center gap-1"
                        >
                          <Camera className="w-3 h-3" />
                          4000×3000
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3D Model + Documentation + Web Kit */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  onClick={() => viewportRef.current?.exportGlbModel()}
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileBox className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">3D (.glb)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Section 10 tree</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateVastuReportMarkdown(), 'vastu_compliance_report.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileCheck2 className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Vastu (.md)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">11-zone audit</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(generateModelReportMarkdown(), 'model_report.md', 'text/markdown')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileText className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">Report (.md)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Spec &amp; fixes</div>
                </button>
                <button
                  onClick={() =>
                    downloadFile(JSON.stringify(GEOMETRY_REV_G, null, 2), 'geometry_rev_g.json', 'application/json')
                  }
                  className="p-3 border border-slate-200 rounded-xl text-left hover:border-slate-400 transition-colors"
                >
                  <FileCode2 className="w-4 h-4 text-slate-700 mb-1.5" />
                  <div className="text-xs font-semibold text-slate-900">JSON</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Rev G coords</div>
                </button>
                <button
                  onClick={() => {
                    setExportModalOpen(false);
                    setActiveTab('dossier');
                  }}
                  className="p-3 border border-slate-900 bg-slate-900 text-white rounded-xl text-left hover:bg-slate-800 transition-colors"
                >
                  <Globe className="w-4 h-4 text-white mb-1.5" />
                  <div className="text-xs font-semibold">PDF &amp; Site</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">Open Dossier</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
