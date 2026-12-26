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
    <Card className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d3d9de] px-5 py-4">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-[#2273c3]" />
          <h2 className="text-base font-bold tracking-tight text-[#151f28]">
            Trade Corridor Atlas
          </h2>
        </div>
        <Badge variant={liveRate?.source === 'ecb-live' ? 'safe' : 'secondary'}>
          {liveRate?.source === 'ecb-live' ? 'ECB Live FX' : active.baselineDate}
        </Badge>
      </div>

      <div className="relative overflow-hidden bg-[#f9fafb] px-3 pt-2">
        {mounted ? (
          <svg
            viewBox="0 0 640 315"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Interactive regional trade corridor map"
          >
            <rect width="640" height="315" fill="#f9fafb" />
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
                      fill={isSelected ? '#1f7a5c' : '#a8cbeb'}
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
                    fill="#e2e6e9"
                    stroke="#f9fafb"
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
                      fill={isSelected ? '#ffffff' : '#2273c3'}
                      stroke={isSelected ? '#1f7a5c' : '#ffffff'}
                      strokeWidth={isSelected ? 2.6 : 1.2}
                    />
                    <text
                      x={cx + 8}
                      y={cy + 4}
                      className={`text-[11px] font-bold ${
                        isSelected ? 'fill-[#151f28]' : 'fill-[#3c4854]'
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
          <div className="aspect-[640/315] w-full rounded-lg bg-[#f3f5f6]" />
        )}

        <div className="mb-3.5 mt-2 flex flex-wrap gap-2 px-1">
          {COUNTRY_LIST.map((c) => {
            const isSelected = c.code === selectedCountry;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onSelectCountry(c.code)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'border-[#1f7a5c] bg-[#1f7a5c] text-white'
                    : 'border-[#d3d9de] bg-white text-[#151f28] hover:border-[#2273c3] hover:bg-[#ecf3fa] hover:text-[#2273c3]'
                }`}
              >
                {c.name} ({c.currencyCode})
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 border-t border-[#d3d9de] px-5 py-4 sm:grid-cols-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5c6773]">
            Base FX
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[#151f28] tabular-nums">
            {displayFx} {active.currencyCode}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5c6773]">
            LC Rate
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[#151f28] tabular-nums">
            {formatScaled(active.baseBorrowingRateBps, 2)}%
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5c6773]">
            Duty &amp; VAT
          </p>
          <p className="mt-1 font-mono text-base font-bold text-[#151f28] tabular-nums">
            {formatScaled(active.customsDutyBps, 2)}%
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-[#5c6773]">
            <TrendingUp className="h-3.5 w-3.5 text-[#2273c3]" />
            Volatility
          </p>
          <p className="mt-1 text-xs font-bold text-[#151f28]">
            {active.fxVolatilityBand}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 border-t border-[#d3d9de] bg-[#ecf3fa] px-5 py-3 text-xs leading-relaxed text-[#151f28]">
        <Anchor className="mt-0.5 h-4 w-4 shrink-0 text-[#2273c3]" />
        <span>
          <strong className="font-bold text-[#151f28]">
            {active.primaryCorridor}:
          </strong>{' '}
          {active.macroNote}
        </span>
      </div>
    </Card>
  );
}
