'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LCRadarLogo } from './LCRadarLogo';
import { cn } from '@/lib/utils';
import { COUNTRY_LIST } from '@/data/country-baselines';
import type { CountryCode } from '@/lib/types';

export type UiLang = 'en' | 'bn';

const NAV_ITEMS = [
  { href: '/', en: 'Simulator', bn: 'সিমুলেটর' },
  { href: '/corridors', en: 'Corridors', bn: 'করিডর' },
  { href: '/methodology', en: 'Methodology', bn: 'পদ্ধতি' },
];

interface TickerItem {
  code: string;
  rate: string;
  isLive: boolean;
}

interface SiteHeaderProps {
  rightSlot?: React.ReactNode;
  tickerItems?: TickerItem[];
  tickerAsOf?: string | null;
  selectedCountry?: CountryCode;
  onSelectCountry?: (code: CountryCode) => void;
  lang?: UiLang;
  onChangeLang?: (lang: UiLang) => void;
}

export function SiteHeader({
  rightSlot,
  tickerItems,
  tickerAsOf,
  selectedCountry,
  onSelectCountry,
  lang = 'en',
  onChangeLang,
}: SiteHeaderProps) {
  const pathname = usePathname();

  return (
    <div className="no-print sticky top-0 z-30 bg-white">
      <header className="border-b border-[#d3d9de] bg-white">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex h-full items-center gap-6">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <LCRadarLogo size={32} />
              <div className="leading-none">
                <span className="block text-[16px] font-extrabold tracking-tight text-[#151f28]">
                  LC<span className="text-[#1f7a5c]">Radar</span>
                </span>
                <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.09em] text-[#5c6773]">
                  Trade Risk
                </span>
              </div>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden h-full items-center gap-5 sm:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'relative flex h-full items-center text-sm font-semibold transition-colors',
                      active
                        ? 'text-[#151f28]'
                        : 'text-[#5c6773] hover:text-[#151f28]'
                    )}
                  >
                    {lang === 'bn' ? item.bn : item.en}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#1f7a5c]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {selectedCountry && onSelectCountry && (
              <select
                aria-label="Select country and currency"
                value={selectedCountry}
                onChange={(e) => onSelectCountry(e.target.value as CountryCode)}
                className="h-8 cursor-pointer rounded-md border border-[#d3d9de] bg-white px-2 text-xs font-semibold text-[#151f28] focus:border-[#2273c3] focus:outline-none"
              >
                {COUNTRY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.currencyCode}
                  </option>
                ))}
              </select>
            )}

            {onChangeLang && (
              <div
                className="hidden items-center overflow-hidden rounded-md border border-[#d3d9de] text-[11px] font-bold sm:inline-flex"
                role="group"
                aria-label="Language switch"
              >
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={cn(
                    'h-8 cursor-pointer px-2 transition-colors',
                    lang === 'en'
                      ? 'bg-[#151f28] text-white'
                      : 'bg-white text-[#5c6773] hover:text-[#151f28]'
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('bn')}
                  className={cn(
                    'h-8 cursor-pointer px-2 transition-colors',
                    lang === 'bn'
                      ? 'bg-[#151f28] text-white'
                      : 'bg-white text-[#5c6773] hover:text-[#151f28]'
                  )}
                >
                  বাংলা
                </button>
              </div>
            )}

            {rightSlot}
          </div>
        </div>
      </header>

      {tickerItems && tickerItems.length > 0 && (
        <div className="ticker-wrapper border-b border-[#d3d9de] bg-[#151f28] text-white">
          <div className="mx-auto flex max-w-[1280px] items-center gap-3 overflow-hidden px-4 py-1.5 text-[11px] sm:px-6 lg:px-8">
            <div className="flex shrink-0 items-center gap-1.5 border-r border-slate-700 pr-3 font-semibold uppercase tracking-wider text-[#a8cbeb]">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#34d399]" />
              {tickerAsOf ? `LIVE · ${tickerAsOf}` : 'USD FX'}
            </div>
            <div className="relative flex-1 overflow-hidden">
              <div className="ticker-track items-center gap-6 font-mono tabular-nums">
                {[...tickerItems, ...tickerItems].map((item, idx) => (
                  <span
                    key={`${item.code}-${idx}`}
                    className="flex shrink-0 items-center gap-1.5"
                  >
                    <span className="text-slate-300">USD/{item.code}</span>
                    <span className="font-bold text-white">{item.rate}</span>
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        item.isLive ? 'bg-[#34d399]' : 'bg-[#60a5fa]'
                      )}
                    />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-10 border-t border-[#d3d9de] bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <LCRadarLogo size={30} />
              <span className="text-base font-extrabold tracking-tight text-[#151f28]">
                LC<span className="text-[#1f7a5c]">Radar</span>
              </span>
            </Link>
            <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-[#5c6773]">
              Deterministic Letter of Credit, FX, and freight stress-testing platform for mid-market importers across 9 trade hubs.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#151f28]">
              Platform
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#5c6773]">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="font-medium hover:text-[#1f7a5c]">
                    {item.en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#151f28]">
              Repository &amp; Stack
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#5c6773]">
              <li>
                <span className="font-medium text-[#151f28]">License:</span> MIT Open Source
              </li>
              <li>
                <span className="font-medium text-[#151f28]">FX Feed:</span>{' '}
                <a
                  href="https://www.frankfurter.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#2273c3] hover:underline"
                >
                  Frankfurter ECB API
                </a>
              </li>
              <li>
                <span className="font-medium text-[#151f28]">Cloud:</span> AWS Amplify Gen 3 &amp; Amazon Bedrock
              </li>
              <li>
                <span className="font-medium text-[#151f28]">Repository:</span>{' '}
                <a
                  href="https://github.com/gmrafi"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#2273c3] hover:underline"
                >
                  github.com/gmrafi (LCRadar)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#d3d9de] pt-4 text-xs text-[#5c6773]">
          <span>© 2026 LCRadar. Built for AWS Amplify your Ideas Competition.</span>
          <span>
            Design &amp; Developed by{' '}
            <strong className="font-bold text-[#1f7a5c]">
              Md Golam Mubasshir Rafi
            </strong>
          </span>
        </div>
      </div>
    </footer>
  );
}
