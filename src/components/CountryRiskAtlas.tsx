'use client';

import { useEffect, useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import { Anchor, Globe2, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { COUNTRY_BASELINES, COUNTRY_LIST } from '@/data/country-baselines';
import { formatFxRate, formatScaled } from '@/lib/finance-engine';
import type { CountryCode } from '@/lib/types';

const ISO_TO_CORRIDOR: Record<string, CountryCode> = {
  '050': 'BD',
  '356': 'IN',
  '702': 'SG',
  '704': 'VN',
  '764': 'TH',
  '410': 'KR',
  '784': 'AE',
  '392': 'JP',
  '276': 'DE',
};

const CORRIDOR_COORDS: Record<CountryCode, [number, number]> = {
  BD: [90.35, 23.68],
  IN: [78.96, 20.59],
  SG: [103.82, 1.35],
  VN: [106.66, 14.05],
  TH: [100.99, 15.87],
  KR: [127.76, 35.9],
  AE: [54.37, 24.45],
  JP: [138.25, 36.2],
  DE: [10.45, 51.16],
};

// Nudged offsets so country labels never collide with active pulse rings
const LABEL_OFFSET: Record<CountryCode, [number, number]> = {
  BD: [10, -8],
  IN: [-24, 5],
  SG: [10, 4],
  VN: [10, 8],
  TH: [-24, 2],
  KR: [-24, -6],
  AE: [10, 4],
  JP: [10, 4],
  DE: [10, 4],
};

interface CountryRiskAtlasProps {
  selectedCountry: CountryCode;
  onSelectCountry: (code: CountryCode) => void;
  liveRate?: { rate: string; source: 'ecb-live' | 'baseline' };
}

export function CountryRiskAtlas({
  selectedCountry,
  onSelectCountry,
  liveRate,
}: CountryRiskAtlasProps) {
  const active = COUNTRY_BASELINES[selectedCountry];
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { features, pathGenerator, projection } = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const countries = feature(
      topo,
      topo.objects.countries
    ) as unknown as FeatureCollection<Geometry>;

    const proj = geoNaturalEarth1()
      .center([74, 28])
      .scale(258)
      .translate([320, 165]);
    const path = geoPath().projection(proj);
    return { features: countries.features, pathGenerator: path, projection: proj };
  }, []);

  const parsedLive = liveRate
    ? Number(liveRate.rate.replace(/,/g, ''))
    : Number.NaN;
  const displayFx = Number.isFinite(parsedLive)
    ? parsedLive.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : formatFxRate(active.baseFxScaled, 2);

  return (
    <Card className="flex h-full flex-col overflow-hidden border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-[#0f766e]" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
            Trade Corridor Atlas
          </h2>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
            {active.name} · {active.currencyCode}
          </span>
        </div>
        <Badge variant={liveRate?.source === 'ecb-live' ? 'safe' : 'secondary'}>
          {liveRate?.source === 'ecb-live' ? 'ECB Live FX' : active.baselineDate}
        </Badge>
      </div>

      <div className="relative flex-1 overflow-hidden bg-slate-50 px-3 pt-2">
        {mounted ? (
          <svg
            viewBox="0 0 640 310"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Interactive regional trade corridor map"
          >
            <rect width="640" height="310" fill="#f8fafc" />
            <g>
              {features.map((feat, idx) => {
                const id = String(feat.id ?? idx).padStart(3, '0');
                const corridorCode = ISO_TO_CORRIDOR[id];
                const isSelected = corridorCode === selectedCountry;
                const d = pathGenerator(feat) ?? '';

                if (corridorCode) {
                  return (
                    <path
                      key={id}
                      d={d}
                      onClick={() => onSelectCountry(corridorCode)}
                      className="cursor-pointer transition-colors duration-150"
                      fill={isSelected ? '#0f766e' : '#94a3b8'}
                      fillOpacity={isSelected ? 1 : 0.45}
                      stroke="#ffffff"
                      strokeWidth={isSelected ? 1.5 : 0.9}
                    >
                      <title>
                        {COUNTRY_BASELINES[corridorCode].name} (
                        {COUNTRY_BASELINES[corridorCode].currencyCode})
                      </title>
                    </path>
                  );
                }

                return (
                  <path
                    key={`${id}-${idx}`}
                    d={d}
                    fill="#e2e8f0"
                    stroke="#f8fafc"
                    strokeWidth={0.5}
                  />
                );
              })}
            </g>

            <g>
              {COUNTRY_LIST.map((country) => {
                const projected = projection(CORRIDOR_COORDS[country.code]);
                if (!projected) return null;
                const [cx, cy] = projected;
                const [dx, dy] = LABEL_OFFSET[country.code];
                const isSelected = country.code === selectedCountry;
                return (
                  <g
                    key={country.code}
                    onClick={() => onSelectCountry(country.code)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10}
                        fill="#0f766e"
                        fillOpacity={0.18}
                        className="animate-pulse"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6 : 4}
                      fill={isSelected ? '#ffffff' : '#475569'}
                      stroke={isSelected ? '#0f766e' : '#ffffff'}
                      strokeWidth={isSelected ? 2.5 : 1.2}
                    />
                    <text
                      x={cx + dx}
                      y={cy + dy}
                      className={`text-[11px] font-bold ${
                        isSelected ? 'fill-[#0f766e]' : 'fill-slate-700'
                      }`}
                    >
                      {country.code}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        ) : (
          <div className="aspect-[640/310] w-full rounded-lg bg-slate-100" />
        )}
        <p className="px-2 pb-2 text-[11px] text-slate-500">
          Click any hub on the map or use the corridor selector in the header to switch baselines.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 border-t border-slate-200 px-5 py-3.5 sm:grid-cols-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
            Base FX
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
            {displayFx} {active.currencyCode}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
            LC Rate
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
            {formatScaled(active.baseBorrowingRateBps, 2)}%
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
            Duty &amp; VAT
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
            {formatScaled(active.customsDutyBps, 2)}%
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
            <TrendingUp className="h-3 w-3 text-[#0f766e]" />
            Volatility
          </p>
          <p className="mt-0.5 text-xs font-bold text-slate-900">
            {active.fxVolatilityBand}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs leading-relaxed text-slate-700">
        <Anchor className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f766e]" />
        <span>
          <strong className="font-bold text-slate-900">
            {active.primaryCorridor}:
          </strong>{' '}
          {active.macroNote}
        </span>
      </div>
    </Card>
  );
}
