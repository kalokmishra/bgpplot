import { useRef, useState } from 'react';
import { Download, Grid, Sun } from 'lucide-react';
import { FloorSpec, GEOMETRY_REV_G } from '../data/geometry_rev_g';
import {
  SEASON_PRESETS,
  SeasonId,
  computeHourlyExposureCurve,
  computeSolarState,
} from '../engine/solarSimulation';
import {
  FloorPlanSvg,
  NorthElevationSvg,
  SectionAASvg,
  SectionBBSvg,
  WestElevationSvg,
} from './BlueprintSvgs';

interface PlansAndSectionsProps {
  solarMinutes: number;
  solarSeason: SeasonId;
  onChangeSolarMinutes: (m: number) => void;
  onChangeSolarSeason: (s: SeasonId) => void;
}

function downloadSvgElement(svgEl: SVGSVGElement | null, filename: string) {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = '<?xml version="1.0" standalone="no"?>\n' + serializer.serializeToString(svgEl);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadSvgAsPng(svgEl: SVGSVGElement | null, filename: string, width = 3000, height = 2400) {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgEl);
  const img = new Image();
  const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const pngUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${filename}.png`;
      a.click();
      URL.revokeObjectURL(pngUrl);
    }, 'image/png');
  };
  img.src = url;
}

export function PlansAndSections({
  solarMinutes,
  solarSeason,
  onChangeSolarMinutes,
  onChangeSolarSeason,
}: PlansAndSectionsProps) {
  const [activeSheet, setActiveSheet] = useState<
    'gf' | 'ff' | 'tf' | 'elev_n' | 'elev_w' | 'sec_aa' | 'sec_bb'
  >('elev_n');
  const [showResidual, setShowResidual] = useState(true);
  const [showColumns, setShowColumns] = useState(false);
  const [showSectionLines, setShowSectionLines] = useState(true);
  const [showSolarOverlay, setShowSolarOverlay] = useState(true);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const floor: FloorSpec | undefined = GEOMETRY_REV_G.floors.find((f) => f.key === activeSheet);
  const isElevation = activeSheet === 'elev_n' || activeSheet === 'elev_w';
  const solarState = computeSolarState(solarMinutes, solarSeason);
  const hourlyCurve = computeHourlyExposureCurve(solarSeason);

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 space-y-5">
      {/* Sheet selector + Drawing toggles + Exports */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-5 py-3.5">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(
            [
              ['gf', 'Ground Plan'],
              ['ff', 'First Plan'],
              ['tf', 'Terrace Plan'],
              ['elev_n', 'North Elevation (Fixed)'],
              ['elev_w', 'West Elevation (Fixed)'],
              ['sec_aa', 'Section A–A'],
              ['sec_bb', 'Section B–B'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setActiveSheet(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSheet === id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {floor && (
            <>
              <button
                onClick={() => setShowResidual((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  showResidual
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                Residual Zones
              </button>
              <button
                onClick={() => setShowColumns((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  showColumns
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                TODO Columns
              </button>
              <button
                onClick={() => setShowSectionLines((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  showSectionLines
                    ? 'bg-slate-100 border-slate-300 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                Section Lines
              </button>
            </>
          )}

          {isElevation && (
            <button
              onClick={() => setShowSolarOverlay((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                showSolarOverlay
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Sun Angles &amp; Chajja Shade
            </button>
          )}

          <div className="h-5 w-px bg-slate-200 mx-1" />

          <button
            onClick={() => downloadSvgElement(svgRef.current, `bhagalpur_rev_g_${activeSheet}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            SVG
          </button>
          <button
            onClick={() => downloadSvgAsPng(svgRef.current, `bhagalpur_rev_g_${activeSheet}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            PNG (3000×2400)
          </button>
        </div>
      </div>

      {/* Synchronized Solar & Chajja Shading Strip when viewing North or West Elevation */}
      {isElevation && showSolarOverlay && (
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {SEASON_PRESETS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => onChangeSolarSeason(s.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      solarSeason === s.id
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s.shortLabel}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 whitespace-nowrap">
                <span className="font-mono-tabular font-semibold text-slate-900 w-16">
                  {solarState.timeFormatted}
                </span>
                <input
                  type="range"
                  min={330}
                  max={1140}
                  step={5}
                  value={solarMinutes}
                  onChange={(e) => onChangeSolarMinutes(parseInt(e.target.value, 10))}
                  className="w-44 accent-amber-700 cursor-pointer"
                />
              </label>

              <div className="flex items-center gap-1">
                {(
                  [
                    [420, '7:00a'],
                    [630, '10:30a'],
                    [840, '2:00p'],
                    [990, '4:30p'],
                    [1050, '5:30p'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => onChangeSolarMinutes(m)}
                    className={`px-2 py-1 text-xs font-mono-tabular rounded border whitespace-nowrap ${
                      Math.abs(solarMinutes - m) < 12
                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono-tabular text-slate-600">
              <span>
                Alt <strong className="text-slate-900">{Math.max(0, solarState.altitudeDeg).toFixed(0)}°</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Az <strong className="text-slate-900">{solarState.azimuthDeg.toFixed(0)}°</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                North Sun <strong className="text-slate-900">{Math.round(solarState.northDirectFactor * 100)}%</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                West Sun <strong className="text-slate-900">{Math.round(solarState.westDirectFactor * 100)}%</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                24″ Shade <strong className="text-slate-900">{solarState.westChajjaShadePct}%</strong>
              </span>
            </div>
          </div>

          {/* Hourly North vs West Direct Sunlight Exposure Timeline */}
          <div className="pt-2 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-[1fr_auto] items-center gap-4">
            <div className="grid grid-cols-13 gap-1 items-end h-14">
              {hourlyCurve.map((pt) => {
                const isSelected = Math.abs(solarMinutes - pt.hour * 60) < 30;
                const val = activeSheet === 'elev_n' ? pt.northExposurePct : pt.westExposurePct;
                return (
                  <button
                    key={pt.hour}
                    onClick={() => onChangeSolarMinutes(pt.hour * 60)}
                    title={`${pt.timeLabel} · North ${pt.northExposurePct}% · West ${pt.westExposurePct}% · Chajja Shade ${pt.westChajjaShadePct}%`}
                    className={`flex flex-col items-center gap-1 group ${
                      isSelected ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="w-full h-9 bg-slate-100 rounded-sm flex items-end overflow-hidden border border-slate-200/70">
                      <div
                        className={`w-full transition-all ${
                          isSelected ? 'bg-amber-600' : activeSheet === 'elev_n' ? 'bg-sky-600' : 'bg-amber-500/80'
                        }`}
                        style={{ height: `${Math.max(4, val)}%` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-mono-tabular ${
                        isSelected ? 'font-bold text-slate-900' : 'text-slate-400'
                      }`}
                    >
                      {pt.hour}h
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 max-w-xs">{solarState.season.note}</p>
          </div>
        </div>
      )}

      {/* Main Blueprint Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-auto">
        {floor && (
          <FloorPlanSvg
            floor={floor}
            showResidual={showResidual}
            showColumns={showColumns}
            showSectionLines={showSectionLines}
            svgRef={svgRef}
          />
        )}
        {activeSheet === 'elev_n' && (
          <NorthElevationSvg svgRef={svgRef} solar={showSolarOverlay ? solarState : undefined} />
        )}
        {activeSheet === 'elev_w' && (
          <WestElevationSvg svgRef={svgRef} solar={showSolarOverlay ? solarState : undefined} />
        )}
        {activeSheet === 'sec_aa' && <SectionAASvg svgRef={svgRef} />}
        {activeSheet === 'sec_bb' && <SectionBBSvg svgRef={svgRef} />}
      </div>
    </div>
  );
}
