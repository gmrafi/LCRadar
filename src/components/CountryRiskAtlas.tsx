'use client';

import { useEffect, useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import { Globe2, Anchor, TrendingUp } from 'lucide-react';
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
      .scale(255)
      .translate([320, 165]);
    const path = geoPath().projection(proj);
    return { features: countries.features, pathGenerator: path, projection: proj };
  }, []);

  const displayFx = liveRate
    ? Number(liveRate.rate).toFixed(2)
    : formatFxRate(active.baseFxScaled, 2);

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-4">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-blue-700" />
          <h2 className="text-base font-bold tracking-tight text-slate-950">
            Trade Corridor Atlas
          </h2>
        </div>
        <Badge variant={liveRate?.source === 'ecb-live' ? 'safe' : 'secondary'}>
          {liveRate?.source === 'ecb-live' ? 'ECB Live FX' : active.baselineDate}
        </Badge>
      </div>

      <div className="relative overflow-hidden bg-slate-50 px-3 pt-2">
        {mounted ? (
          <svg
            viewBox="0 0 640 315"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Interactive regional trade corridor map"
          >
            <rect width="640" height="315" fill="#f8fafc" />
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
                      fill={isSelected ? '#1d4ed8' : '#93c5fd'}
                      stroke="#ffffff"
                      strokeWidth={isSelected ? 1.5 : 0.8}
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
                const isSelected = country.code === selectedCountry;
                return (
                  <g
                    key={country.code}
                    onClick={() => onSelectCountry(country.code)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 6.5 : 4.2}
                      fill={isSelected ? '#ffffff' : '#1d4ed8'}
                      stroke="#1d4ed8"
                      strokeWidth={isSelected ? 2.4 : 1.2}
                    />
                    <text
                      x={cx + 8}
                      y={cy + 4}
                      className={`text-[11px] font-bold ${
                        isSelected ? 'fill-slate-950' : 'fill-slate-800'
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
          <div className="aspect-[640/315] w-full rounded-lg bg-slate-100" />
        )}

        <div className="mb-3.5 mt-2 flex flex-wrap gap-2 px-1">
          {COUNTRY_LIST.map((c) => {
            const isSelected = c.code === selectedCountry;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onSelectCountry(c.code)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                  isSelected
                    ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
                    : 'border-slate-300 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-900'
                }`}
              >
                {c.name} ({c.currencyCode})
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 border-t border-slate-200/80 px-5 py-4 sm:grid-cols-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Base FX
          </p>
          <p className="mt-1 font-mono text-base font-bold text-slate-950 tabular-nums">
            {displayFx} {active.currencyCode}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            LC Rate
          </p>
          <p className="mt-1 font-mono text-base font-bold text-slate-950 tabular-nums">
            {formatScaled(active.baseBorrowingRateBps, 2)}%
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Duty &amp; VAT
          </p>
          <p className="mt-1 font-mono text-base font-bold text-slate-950 tabular-nums">
            {formatScaled(active.customsDutyBps, 2)}%
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <TrendingUp className="h-3.5 w-3.5 text-blue-700" />
            Volatility
          </p>
          <p className="mt-1 text-xs font-bold text-slate-950">
            {active.fxVolatilityBand}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 border-t border-slate-200/80 bg-blue-50/50 px-5 py-3 text-xs leading-relaxed text-slate-800">
        <Anchor className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
        <span>
          <strong className="font-bold text-slate-950">
            {active.primaryCorridor}:
          </strong>{' '}
          {active.macroNote}
        </span>
      </div>
    </Card>
  );
}
