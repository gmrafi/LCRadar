'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  AlertTriangle,
  Anchor,
  Compass,
  Globe2,
  Maximize2,
  Minimize2,
  RotateCcw,
  TrendingUp,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useLanguage } from './LanguageProvider';
import {
  CHOKEPOINT_PRESETS,
  COUNTRY_BASELINES,
  COUNTRY_LIST,
} from '@/data/country-baselines';
import type { TranslationKey } from '@/lib/i18n';
import { formatFxRate, formatScaled } from '@/lib/finance-engine';
import type {
  ChokepointId,
  CountryCode,
  GlobalIntelPayload,
} from '@/lib/types';

const ISO_TO_CORRIDOR: Record<string, CountryCode> = Object.fromEntries(
  COUNTRY_LIST.map((c) => [c.isoNumeric, c.code])
) as Record<string, CountryCode>;

const REGIONS = [
  { id: 'All', key: 'regionAll' },
  { id: 'South Asia', key: 'regionSouthAsia' },
  { id: 'Asia-Pacific', key: 'regionAsiaPacific' },
  { id: 'MENA & Africa', key: 'regionMenaAfrica' },
  { id: 'Europe', key: 'regionEurope' },
  { id: 'Americas', key: 'regionAmericas' },
] as const satisfies ReadonlyArray<{ id: string; key: TranslationKey }>;

type RegionId = (typeof REGIONS)[number]['id'];

const CHOKEPOINT_LABEL_KEY: Record<ChokepointId, TranslationKey> = {
  normal: 'cpNormal',
  'red-sea': 'cpRedSea',
  panama: 'cpPanama',
  malacca: 'cpMalacca',
};

// Directional label offsets so neighboring hub labels never overlap in Risk Heat / Expanded views
const LABEL_OFFSETS: Partial<Record<CountryCode, { dx: number; dy: number; anchor?: 'start' | 'end' }>> = {
  BD: { dx: 7, dy: -4, anchor: 'start' },
  IN: { dx: -7, dy: 4, anchor: 'end' },
  LK: { dx: 5, dy: 9, anchor: 'start' },
  PK: { dx: -7, dy: -4, anchor: 'end' },
  SG: { dx: -6, dy: 9, anchor: 'end' },
  VN: { dx: 7, dy: 4, anchor: 'start' },
  TH: { dx: -7, dy: -3, anchor: 'end' },
  KR: { dx: -7, dy: -4, anchor: 'end' },
  JP: { dx: 7, dy: 3, anchor: 'start' },
  DE: { dx: -6, dy: -5, anchor: 'end' },
  TR: { dx: 7, dy: -3, anchor: 'start' },
  EG: { dx: -7, dy: 5, anchor: 'end' },
  AE: { dx: 6, dy: -4, anchor: 'start' },
};

const CHOKEPOINT_PINS: Array<{
  id: ChokepointId;
  label: string;
  coords: [number, number];
}> = [
  { id: 'red-sea', label: 'SUEZ', coords: [32.55, 29.97] },
  { id: 'panama', label: 'PANAMA', coords: [-79.52, 8.98] },
  { id: 'malacca', label: 'MALACCA', coords: [102.25, 2.18] },
];

interface CountryRiskAtlasProps {
  selectedCountry: CountryCode;
  onSelectCountry: (code: CountryCode) => void;
  chokepoint: ChokepointId;
  onSelectChokepoint: (id: ChokepointId) => void;
  globalIntel: GlobalIntelPayload | null;
}

export function CountryRiskAtlas({
  selectedCountry,
  onSelectCountry,
  chokepoint,
  onSelectChokepoint,
  globalIntel,
}: CountryRiskAtlasProps) {
  const { t } = useLanguage();
  const active = COUNTRY_BASELINES[selectedCountry];
  const [mounted, setMounted] = useState(false);
  const [regionFilter, setRegionFilter] = useState<RegionId>('All');
  const [expanded, setExpanded] = useState(false);
  const [mapMode, setMapMode] = useState<'route' | 'heat'>('route');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredCode, setHoveredCode] = useState<CountryCode | null>(null);
  const draggingRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close fullscreen map on Escape key
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  const { features, pathGenerator, projection } = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const countries = feature(
      topo,
      topo.objects.countries
    ) as unknown as FeatureCollection<Geometry>;

    const proj = geoNaturalEarth1().scale(128).translate([320, 178]);
    const path = geoPath().projection(proj);
    return { features: countries.features, pathGenerator: path, projection: proj };
  }, []);

  const networkArcs = useMemo(
    () =>
      COUNTRY_LIST.map((c) => ({
        code: c.code,
        d:
          pathGenerator({
            type: 'LineString',
            coordinates: [c.originCoords, c.portCoords],
          } as unknown as Geometry) ?? '',
      })),
    [pathGenerator]
  );

  // Active maritime arc (standard great circle vs Cape / Panama / Malacca detour)
  const routeArcPath = useMemo(() => {
    const origin = active.originCoords;
    const dest = active.portCoords;
    const coordinates: Array<[number, number]> =
      chokepoint === 'red-sea'
        ? [origin, [38, -14], [18.4, -34.5], [-16, 12], dest]
        : chokepoint === 'panama'
          ? [origin, [-140, 20], [-79.5, 9.0], [-45, 18], dest]
          : chokepoint === 'malacca'
            ? [origin, [112, 8], [103.8, 1.2], [90, 5], dest]
            : [origin, dest];

    return (
      pathGenerator({
        type: 'LineString',
        coordinates,
      } as unknown as Geometry) ?? ''
    );
  }, [active, chokepoint, pathGenerator]);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleZoomBy = useCallback((delta: number) => {
    setZoom((z) => {
      const next = Math.max(1, Math.min(4.5, Number((z + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (!expanded && !e.ctrlKey) return;
    e.preventDefault();
    handleZoomBy(e.deltaY < 0 ? 0.35 : -0.35);
  }, [expanded, handleZoomBy]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    draggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    const dx = (e.clientX - draggingRef.current.startX) / zoom;
    const dy = (e.clientY - draggingRef.current.startY) / zoom;
    setPan({
      x: Math.max(-260, Math.min(260, draggingRef.current.origX + dx)),
      y: Math.max(-140, Math.min(140, draggingRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const activeChokepointMeta =
    CHOKEPOINT_PRESETS.find((c) => c.id === chokepoint) ?? CHOKEPOINT_PRESETS[0]!;
  const effectiveTransitDays = active.baseTransitDays + activeChokepointMeta.delayDays;
  const inspected = hoveredCode ? COUNTRY_BASELINES[hoveredCode] : active;

  const liveFxEntry = globalIntel?.fxRates[active.code];
  const baseFxNum = Number(active.baseFxScaled) / 10_000;
  const fxDeltaPct =
    liveFxEntry && baseFxNum > 0
      ? Math.abs((liveFxEntry.rate - baseFxNum) / baseFxNum) * 100
      : 0;
  const displayFx = liveFxEntry
    ? liveFxEntry.rate.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : formatFxRate(active.baseFxScaled, 2);

  const inspectedFx = globalIntel?.fxRates[inspected.code];
  const inspectedCpi = globalIntel?.worldBankCpi[inspected.code];
  const inspectedTariff = globalIntel?.worldBankTariff[inspected.code];
  const wbCpi = globalIntel?.worldBankCpi[selectedCountry];
  const wbTariff = globalIntel?.worldBankTariff[selectedCountry];
  const vol30d = globalIntel?.realizedVol30dPct[selectedCountry];

  const visibleCorridors =
    regionFilter === 'All'
      ? COUNTRY_LIST
      : COUNTRY_LIST.filter((c) => c.region === regionFilter);

  const isDisrupted = chokepoint !== 'normal';

  const riskTierFor = useCallback(
    (code: CountryCode): { tier: 'LOW' | 'MEDIUM' | 'HIGH'; score: number; fill: string } => {
      const c = COUNTRY_BASELINES[code];
      const cpi = globalIntel?.worldBankCpi[code]?.value ?? 5;
      const ratePct = Number(c.baseBorrowingRateBps) / 100;
      const dutyPct = Number(c.customsDutyBps) / 100;
      const vol = globalIntel?.realizedVol30dPct[code] ?? 6;
      const score = Math.round(ratePct * 2.2 + dutyPct * 1.1 + cpi * 1.8 + vol * 1.2);
      if (score >= 62) return { tier: 'HIGH', score, fill: '#b91c1c' };
      if (score >= 38) return { tier: 'MEDIUM', score, fill: '#1d4ed8' };
      return { tier: 'LOW', score, fill: '#0f766e' };
    },
    [globalIntel]
  );

  const activeRisk = riskTierFor(selectedCountry);

  const mapCanvas = (
    <div
      onWheel={handleWheel}
      className={`relative overflow-hidden bg-[#eef4f8] ${
        expanded ? 'flex-1' : 'flex-1 px-2 pt-2'
      }`}
    >
      {/* Top-Left Live Route Telemetry Badge */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold shadow-xs ${
            isDisrupted
              ? 'border-red-300 bg-white/95 text-red-700'
              : 'border-emerald-300 bg-white/95 text-[#0f766e]'
          }`}
        >
          <Compass className="h-3 w-3" />
          {active.originPortName} → {active.primaryCorridor.split(' ')[0]} ·{' '}
          {effectiveTransitDays}d
          {isDisrupted ? ` (+${activeChokepointMeta.delayDays}d ${t('detourLabel')})` : ''}
        </span>
        {zoom > 1 && (
          <span className="rounded-full border border-slate-300 bg-white/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 shadow-xs">
            {zoom.toFixed(1)}x · {t('dragToPan')}
          </span>
        )}
      </div>

      {/* Active Disruption Banner */}
      {isDisrupted && (
        <div className="pointer-events-none absolute left-3 top-10 z-10 max-w-xs rounded-md border border-red-300 bg-red-50/95 px-2.5 py-1 text-[10px] font-semibold text-red-800 shadow-xs">
          <span className="inline-flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            {activeChokepointMeta.summary}
          </span>
        </div>
      )}

      {/* Fullscreen Legend & Hint Card */}
      {expanded && (
        <div className="pointer-events-none absolute bottom-20 right-4 z-20 hidden w-64 rounded-lg border border-slate-300 bg-white/95 p-3 text-[11px] text-slate-700 shadow-md md:block">
          <p className="font-bold text-slate-900">{t('fullscreenLegendTitle')}</p>
          <div className="mt-1.5 flex items-center gap-3 font-mono text-[10px]">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" />{t('riskLow')}</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#1d4ed8]" />{t('riskMed')}</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#b91c1c]" />{t('riskHigh')}</span>
          </div>
          <p className="mt-1.5 text-[10px] leading-snug text-slate-500">
            {t('clickChokepointHint')}
          </p>
        </div>
      )}

      {/* Top-Right Zoom & Expand Controls */}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1">
        <button
          type="button"
          onClick={() => handleZoomBy(0.5)}
          title="Zoom in"
          aria-label="Zoom in map"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white/95 text-slate-700 shadow-xs hover:border-[#0f766e] hover:text-[#0f766e]"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleZoomBy(-0.5)}
          title="Zoom out"
          aria-label="Zoom out map"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white/95 text-slate-700 shadow-xs hover:border-[#0f766e] hover:text-[#0f766e]"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        {zoom > 1 && (
          <button
            type="button"
            onClick={handleResetView}
            title="Reset zoom"
            aria-label="Reset map zoom"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white/95 text-slate-700 shadow-xs hover:border-[#0f766e] hover:text-[#0f766e]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          title={expanded ? 'Exit fullscreen (Esc)' : 'Expand world map'}
          aria-label={expanded ? 'Exit fullscreen map' : 'Expand map fullscreen'}
          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[#0f766e] bg-[#0f766e] px-2 text-[10px] font-bold text-white shadow-xs hover:bg-[#0d625c]"
        >
          {expanded ? (
            <>
              <Minimize2 className="h-3 w-3" />
              {t('btnClose')}
            </>
          ) : (
            <>
              <Maximize2 className="h-3 w-3" />
              {t('btnExpand')}
            </>
          )}
        </button>
      </div>

      {/* Floating Hover Hub Telemetry HUD (Light Card) */}
      {hoveredCode && (
        <div className="pointer-events-none absolute bottom-16 left-3 z-20 hidden rounded-lg border border-slate-300 bg-white/95 px-3 py-2 text-[10px] text-slate-700 shadow-md sm:block">
          <p className="font-mono text-xs font-bold text-[#0f766e]">
            {inspected.name} ({inspected.code}) · {inspected.primaryCorridor}
          </p>
          <p className="mt-0.5 font-mono tabular-nums text-slate-800">
            FX:{' '}
            {inspectedFx
              ? inspectedFx.rate.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              : formatFxRate(inspected.baseFxScaled, 2)}{' '}
            {inspected.currencyCode} · LC Rate:{' '}
            {formatScaled(inspected.baseBorrowingRateBps, 2)}%
          </p>
          <p className="font-mono tabular-nums text-slate-500">
            CPI: {inspectedCpi ? `${inspectedCpi.value}%` : 'n/a'} · Tariff:{' '}
            {inspectedTariff
              ? `${inspectedTariff.value}%`
              : `${formatScaled(inspected.customsDutyBps, 2)}%`}{' '}
            · Transit: {inspected.baseTransitDays}d
          </p>
        </div>
      )}

      {mounted ? (
        <svg
          viewBox="0 0 640 330"
          className={`w-full select-none ${
            expanded ? 'h-full max-h-[calc(100vh-140px)]' : 'h-auto'
          } ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
          role="img"
          aria-label="Global 18-hub interactive maritime risk map"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <path id="active-shipping-lane" d={routeArcPath} />
          </defs>
          <rect width="640" height="330" fill="#eef4f8" />

          <g
            transform={`translate(320 165) scale(${zoom}) translate(${-320 + pan.x} ${-165 + pan.y})`}
          >
            {/* Subtle ocean lat/lon grid */}
            <g stroke="#d5e2eb" strokeWidth={0.6 / zoom}>
              {[65, 115, 165, 215, 265].map((y) => (
                <line key={y} x1="0" x2="640" y1={y} y2={y} />
              ))}
              {[80, 160, 240, 320, 400, 480, 560].map((x) => (
                <line key={x} x1={x} x2={x} y1="0" y2="330" />
              ))}
            </g>

            {/* Countries */}
            <g>
              {features.map((feat, idx) => {
                const id = String(feat.id ?? idx).padStart(3, '0');
                const corridorCode = ISO_TO_CORRIDOR[id];
                const isSelected = corridorCode === selectedCountry;
                const d = pathGenerator(feat) ?? '';

                if (corridorCode) {
                  const riskInfo = riskTierFor(corridorCode);
                  const fillColor =
                    mapMode === 'heat'
                      ? riskInfo.fill
                      : isSelected
                        ? '#0f766e'
                        : '#b6d5d1';
                  return (
                    <path
                      key={id}
                      d={d}
                      onClick={() => onSelectCountry(corridorCode)}
                      onMouseEnter={() => setHoveredCode(corridorCode)}
                      onMouseLeave={() => setHoveredCode(null)}
                      className="cursor-pointer transition-colors duration-150"
                      fill={fillColor}
                      fillOpacity={mapMode === 'heat' ? (isSelected ? 0.95 : 0.72) : 1}
                      stroke="#ffffff"
                      strokeWidth={(isSelected ? 1.4 : 0.7) / zoom}
                    />
                  );
                }

                return (
                  <path
                    key={`${id}-${idx}`}
                    d={d}
                    fill="#dce5ec"
                    stroke="#ffffff"
                    strokeWidth={0.45 / zoom}
                  />
                );
              })}
            </g>

            {/* Background Global Shipping Network (all 18 subtle corridors) */}
            <g opacity={0.35}>
              {networkArcs.map((arc) =>
                arc.code === selectedCountry || !arc.d ? null : (
                  <path
                    key={`bg-${arc.code}`}
                    d={arc.d}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth={0.7 / zoom}
                    strokeDasharray="2 4"
                  />
                )
              )}
            </g>

            {/* Active Maritime Shipping Lane Arc */}
            {routeArcPath && (
              <g>
                <path
                  d={routeArcPath}
                  fill="none"
                  stroke={isDisrupted ? '#fca5a5' : '#5eead4'}
                  strokeWidth={(isDisrupted ? 4 : 3.2) / zoom}
                  strokeOpacity={0.65}
                />
                <path
                  d={routeArcPath}
                  fill="none"
                  stroke={isDisrupted ? '#dc2626' : '#0f766e'}
                  strokeWidth={2 / zoom}
                  className="arc-animated"
                />
                {/* Live Gliding Cargo Vessel Beacon */}
                <circle
                  r={3.8 / zoom}
                  fill={isDisrupted ? '#dc2626' : '#0f766e'}
                  stroke="#ffffff"
                  strokeWidth={1.1 / zoom}
                >
                  <animateMotion
                    dur={isDisrupted ? '6s' : '4.5s'}
                    repeatCount="indefinite"
                    path={routeArcPath}
                  />
                </circle>
              </g>
            )}

            {/* Clickable Global Chokepoint Diamond Beacons */}
            {CHOKEPOINT_PINS.map((cp) => {
              const p = projection(cp.coords);
              if (!p) return null;
              const isAct = chokepoint === cp.id;
              const sz = (isAct ? 4.8 : 3.4) / zoom;
              return (
                <g
                  key={cp.id}
                  onClick={() =>
                    onSelectChokepoint(isAct ? 'normal' : cp.id)
                  }
                  className="cursor-pointer"
                >
                  <polygon
                    points={`${p[0]},${p[1] - sz} ${p[0] + sz},${p[1]} ${p[0]},${p[1] + sz} ${p[0] - sz},${p[1]}`}
                    fill={isAct ? '#dc2626' : '#1d4ed8'}
                    stroke="#ffffff"
                    strokeWidth={0.9 / zoom}
                  >
                    <title>Click to toggle {cp.label} disruption</title>
                  </polygon>
                  <text
                    x={p[0]}
                    y={p[1] - sz - 2.5 / zoom}
                    textAnchor="middle"
                    className={`font-mono font-bold ${
                      isAct ? 'fill-red-700' : 'fill-[#1d4ed8]'
                    }`}
                    style={{ fontSize: `${6.2 / Math.sqrt(zoom)}px` }}
                  >
                    {cp.label}
                  </text>
                </g>
              );
            })}

            {/* Origin Port Beacon */}
            {(() => {
              const orig = projection(active.originCoords);
              if (!orig) return null;
              return (
                <g>
                  <circle cx={orig[0]} cy={orig[1]} r={3.4 / zoom} fill="#1d4ed8" stroke="#ffffff" strokeWidth={0.8 / zoom} />
                  <circle
                    cx={orig[0]}
                    cy={orig[1]}
                    r={6.8 / zoom}
                    fill="none"
                    stroke="#1d4ed8"
                    strokeOpacity={0.5}
                    strokeWidth={1 / zoom}
                  />
                </g>
              );
            })()}

            {/* All 18 Corridor Destination Pins */}
            <g>
              {COUNTRY_LIST.map((country) => {
                const projected = projection(country.portCoords);
                if (!projected) return null;
                const [cx, cy] = projected;
                const isSelected = country.code === selectedCountry;
                return (
                  <g
                    key={country.code}
                    onClick={() => onSelectCountry(country.code)}
                    onMouseEnter={() => setHoveredCode(country.code)}
                    onMouseLeave={() => setHoveredCode(null)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10 / zoom}
                        fill="#0f766e"
                        fillOpacity={0.22}
                        className="animate-pulse"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={(isSelected ? 4.8 : 2.9) / zoom}
                      fill={isSelected ? '#0f766e' : '#334155'}
                      stroke="#ffffff"
                      strokeWidth={1 / zoom}
                    />
                    {(isSelected || expanded || zoom >= 1.8) && (() => {
                      const offset = LABEL_OFFSETS[country.code] ?? { dx: 7, dy: 3, anchor: 'start' as const };
                      return (
                        <text
                          x={cx + offset.dx / zoom}
                          y={cy + offset.dy / zoom}
                          textAnchor={offset.anchor ?? 'start'}
                          className={`font-mono font-bold ${
                            isSelected ? 'fill-slate-900' : 'fill-slate-700'
                          }`}
                          style={{ fontSize: `${(isSelected ? 9 : 6.8) / Math.sqrt(zoom)}px` }}
                        >
                          {country.code}
                        </text>
                      );
                    })()}
                  </g>
                );
              })}
            </g>
          </g>
        </svg>
      ) : (
        <div className="aspect-[640/330] w-full bg-[#eef4f8]" />
      )}

      {/* Clean Single-Row Hub Picker */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-300 bg-slate-100 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter hubs by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as RegionId)}
            className="h-8 cursor-pointer rounded-md border border-slate-400 bg-white px-2.5 text-xs font-semibold text-slate-900 focus:border-[#0f766e] focus:outline-none"
          >
            {REGIONS.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {t(reg.key)}
              </option>
            ))}
          </select>
          <select
            aria-label="Select global trade hub"
            value={selectedCountry}
            onChange={(e) => onSelectCountry(e.target.value as CountryCode)}
            className="h-8 cursor-pointer rounded-md border border-slate-400 bg-white px-2.5 text-xs font-semibold text-slate-900 focus:border-[#0f766e] focus:outline-none"
          >
            {visibleCorridors.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code} · {c.currencyCode})
              </option>
            ))}
          </select>
        </div>
        <span className="font-mono text-[11px] font-bold text-slate-600">
          {active.originPortName} → {active.primaryCorridor}
        </span>
      </div>
    </div>
  );

  const headerBar = (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f172a] px-4 py-3 text-white">
      <div className="flex items-center gap-2">
        <Globe2 className="h-4 w-4 text-emerald-400" />
        <h2 className="text-sm font-extrabold tracking-tight text-white">
          {t('atlasTitle')}
        </h2>
        <span className="rounded bg-[#0f766e] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
          {t('atlasSubtitle')}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <div className="mr-1 inline-flex rounded-md border border-slate-600 bg-slate-800 p-0.5 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setMapMode('route')}
            className={`cursor-pointer rounded px-2.5 py-1 transition-colors ${
              mapMode === 'route'
                ? 'bg-[#1d4ed8] text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t('modeRoute')}
          </button>
          <button
            type="button"
            onClick={() => setMapMode('heat')}
            className={`cursor-pointer rounded px-2.5 py-1 transition-colors ${
              mapMode === 'heat'
                ? 'bg-[#1d4ed8] text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t('modeHeat')}
          </button>
        </div>
        {CHOKEPOINT_PRESETS.map((cp) => {
          const isSelected = chokepoint === cp.id;
          return (
            <button
              key={cp.id}
              type="button"
              title={cp.summary}
              onClick={() => onSelectChokepoint(cp.id)}
              className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-bold transition-colors ${
                isSelected
                  ? cp.id === 'normal'
                    ? 'border-[#0f766e] bg-[#0f766e] text-white'
                    : 'border-red-500 bg-red-600 text-white'
                  : 'border-slate-600 bg-slate-800 text-slate-200 hover:border-emerald-400 hover:text-white'
              }`}
            >
              {t(CHOKEPOINT_LABEL_KEY[cp.id])}
            </button>
          );
        })}
      </div>
    </div>
  );

  const macroFooter = (
    <>
      <div className="grid grid-cols-2 gap-3 border-t border-slate-300 bg-white px-4 py-3.5 sm:grid-cols-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {t('liveFxLabel')}
          </p>
          <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            {displayFx} {active.currencyCode}
          </p>
          {fxDeltaPct > 0.5 && (
            <p
              className="mt-0.5 font-mono text-[11px] font-semibold text-slate-500"
              title={t('benchNoteSuffix')}
            >
              {t('benchNotePrefix')} {formatFxRate(active.baseFxScaled, 2)}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {t('lcRateLabel')}
          </p>
          <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            {formatScaled(active.baseBorrowingRateBps, 2)}%
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {t('wbCpiLabel')}
          </p>
          <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            {wbCpi ? `${wbCpi.value}% (${wbCpi.year})` : active.baselineDate}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {t('wbTariffLabel')}
          </p>
          <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
            {wbTariff
              ? `${wbTariff.value}% (${wbTariff.year})`
              : `${formatScaled(active.customsDutyBps, 2)}%`}
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
            <TrendingUp className="h-3.5 w-3.5 text-[#0f766e]" />
            {vol30d !== undefined ? t('ecbVolLabel') : t('volBandLabel')}
          </p>
          <p className="mt-0.5 font-mono text-sm font-extrabold text-[#0f766e] tabular-nums">
            {vol30d !== undefined
              ? `${vol30d}% ann.`
              : active.fxVolatilityBand.split(' ')[0]}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-300 bg-slate-100 px-4 py-2.5 text-xs text-slate-800">
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <Anchor className="h-3.5 w-3.5 text-[#0f766e]" />
          <strong className="font-extrabold text-slate-900">{active.primaryCorridor}:</strong>{' '}
          {active.macroNote}
          <span
            className={`ml-1 rounded px-2 py-0.5 font-mono text-[11px] font-extrabold ${
              activeRisk.tier === 'HIGH'
                ? 'bg-red-100 text-red-800'
                : activeRisk.tier === 'MEDIUM'
                  ? 'bg-blue-100 text-[#1d4ed8]'
                  : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {activeRisk.tier} RISK ({activeRisk.score}/100)
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {mapMode === 'heat' && (
            <span className="mr-1 inline-flex items-center gap-2 font-mono text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" />{t('riskLow')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#1d4ed8]" />{t('riskMed')}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#b91c1c]" />{t('riskHigh')}</span>
            </span>
          )}
          <Badge
            variant={globalIntel?.sources.openErLive ? 'safe' : 'secondary'}
            className="px-1.5 py-0 text-[9px]"
          >
            OpenER 18-FX
          </Badge>
          <Badge
            variant={globalIntel?.sources.ecbLive ? 'safe' : 'secondary'}
            className="px-1.5 py-0 text-[9px]"
          >
            ECB 30d Vol
          </Badge>
          <Badge
            variant={globalIntel?.sources.worldBankCpiLive ? 'safe' : 'secondary'}
            className="px-1.5 py-0 text-[9px]"
          >
            World Bank Macro
          </Badge>
        </div>
      </div>
    </>
  );

  if (expanded) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col bg-[#eef4f8]"
        role="dialog"
        aria-modal="true"
        aria-label="Expanded Global Maritime Risk Atlas"
      >
        {headerBar}
        {mapCanvas}
        {macroFooter}
      </div>
    );
  }

  return (
    <Card className="flex h-full flex-col overflow-hidden border border-slate-400 shadow-sm">
      {headerBar}
      {mapCanvas}
      {macroFooter}
    </Card>
  );
}
