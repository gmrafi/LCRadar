'use client';

import { useEffect, useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-110m.json';
import { Globe2, Anchor, TrendingUp } from 'lucide-react';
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
}

export function CountryRiskAtlas({
  selectedCountry,
  onSelectCountry,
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

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-[#0f4c5c]" />
          <h2 className="text-sm font-semibold tracking-tight text-slate-900">
            Trade-Corridor Risk Atlas
          </h2>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
          {active.baselineDate} · Click corridor
        </span>
      </div>

      <div className="relative overflow-hidden bg-slate-50/70 px-2 pt-2">
        {mounted ? (
          <svg
            viewBox="0 0 640 315"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Interactive emerging-market trade corridor map"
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
                      fill={isSelected ? '#0f4c5c' : '#94b8be'}
                      stroke="#ffffff"
                      strokeWidth={isSelected ? 1.4 : 0.8}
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
                      r={isSelected ? 6 : 4}
                      fill={isSelected ? '#ffffff' : '#0f4c5c'}
                      stroke="#0f4c5c"
                      strokeWidth={isSelected ? 2.2 : 1.2}
                    />
                    <text
                      x={cx + 8}
                      y={cy + 3.5}
                      className={`text-[10px] font-semibold ${
                        isSelected ? 'fill-slate-950' : 'fill-slate-700'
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
          <div className="aspect-[640/315] w-full rounded-lg bg-slate-100/70" />
        )}

        <div className="mb-3 mt-1 flex flex-wrap gap-1.5 px-2">
          {COUNTRY_LIST.map((c) => {
            const isSelected = c.code === selectedCountry;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onSelectCountry(c.code)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-[#0f4c5c] bg-[#0f4c5c] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {c.name} ({c.currencyCode})
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-5 py-3.5 sm:grid-cols-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Base FX
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {formatFxRate(active.baseFxScaled, 2)} {active.currencyCode}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Policy/LC Rate
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {formatScaled(active.baseBorrowingRateBps, 2)}%
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Duty + VAT
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {formatScaled(active.customsDutyBps, 2)}%
          </p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <TrendingUp className="h-3 w-3" />
            90d Vol Band
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-900">
            {active.fxVolatilityBand}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-b-xl border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-600">
        <Anchor className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f4c5c]" />
        <span>
          <strong className="font-semibold text-slate-800">
            {active.primaryCorridor}:
          </strong>{' '}
          {active.macroNote}
        </span>
      </div>
    </section>
  );
}
