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
  { href: '/portfolio', en: 'Portfolio', bn: 'পোর্টফোলিও' },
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
    <>
      <header className="no-print sticky top-0 z-30 h-14 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div className="flex h-full items-center gap-4 lg:gap-6">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <LCRadarLogo size={30} />
              <div className="leading-none">
                <span className="block text-[15px] font-extrabold tracking-tight text-slate-900">
                  LC<span className="text-[#0f766e]">Radar</span>
                </span>
                <span className="mt-0.5 hidden text-[9px] font-semibold uppercase tracking-[0.09em] text-slate-500 sm:block">
                  Trade Risk
                </span>
              </div>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden h-full items-center gap-4 md:flex lg:gap-5"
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
                      'relative flex h-full items-center whitespace-nowrap text-sm font-semibold transition-colors',
                      active
                        ? 'text-slate-900'
                        : 'text-slate-500 hover:text-slate-900'
                    )}
                  >
                    {lang === 'bn' ? item.bn : item.en}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#0f766e]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {selectedCountry && onSelectCountry && (
              <select
                aria-label="Select corridor and currency"
                value={selectedCountry}
                onChange={(e) => onSelectCountry(e.target.value as CountryCode)}
                className="h-9 cursor-pointer rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-900 focus:border-[#0f766e] focus:outline-none"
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
                className="hidden items-center overflow-hidden rounded-md border border-slate-200 text-[11px] font-bold sm:inline-flex"
                role="group"
                aria-label="Language switch"
              >
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={cn(
                    'h-9 cursor-pointer px-2.5 transition-colors',
                    lang === 'en'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 hover:text-slate-900'
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLang('bn')}
                  className={cn(
                    'h-9 cursor-pointer px-2.5 transition-colors',
                    lang === 'bn'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 hover:text-slate-900'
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

      {/* Non-sticky slim FX ticker bar so scrolling frees maximum workspace height */}
      {tickerItems && tickerItems.length > 0 && (
        <div className="no-print ticker-wrapper h-7 border-b border-slate-200 bg-slate-900 text-white">
          <div className="mx-auto flex h-full max-w-7xl items-center gap-3 overflow-hidden px-4 text-[11px] sm:px-6 lg:px-8">
            <div className="flex shrink-0 items-center gap-1.5 border-r border-slate-700 pr-3 font-semibold uppercase tracking-wider text-emerald-300">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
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
                        item.isLive ? 'bg-emerald-400' : 'bg-slate-400'
                      )}
                    />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-1.5 md:hidden"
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
                'shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                active
                  ? 'bg-[#0f766e] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              )}
            >
              {lang === 'bn' ? item.bn : item.en}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-10 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <LCRadarLogo size={30} />
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                LC<span className="text-[#0f766e]">Radar</span>
              </span>
            </Link>
            <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-slate-600">
              Deterministic Letter of Credit, FX, and freight stress-testing platform with AWS Amplify Gen 3 Managed PostgreSQL 17 RLS and Amazon Bedrock Nova.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Platform
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="font-medium hover:text-[#0f766e]">
                    {item.en}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/deal-room/demo-dhaka-textile-upas"
                  className="font-medium hover:text-[#0f766e]"
                >
                  Banker Deal Room (RLS Demo)
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Repository &amp; Stack
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              <li>
                <span className="font-medium text-slate-900">License:</span> MIT Open Source
              </li>
              <li>
                <span className="font-medium text-slate-900">FX Feed:</span>{' '}
                <a
                  href="https://www.frankfurter.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#0f766e] hover:underline"
                >
                  Frankfurter ECB API
                </a>
              </li>
              <li>
                <span className="font-medium text-slate-900">Cloud:</span> AWS Amplify Gen 3, Postgres 17 RLS &amp; Bedrock Nova
              </li>
              <li>
                <span className="font-medium text-slate-900">Repository:</span>{' '}
                <a
                  href="https://github.com/gmrafi/LCRadar"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#0f766e] hover:underline"
                >
                  github.com/gmrafi/LCRadar
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs text-slate-600">
          <span>© 2026 LCRadar. Built for AWS Amplify your Ideas Competition.</span>
          <span>
            Design &amp; Developed by{' '}
            <strong className="font-bold text-[#0f766e]">
              Md Golam Mubasshir Rafi
            </strong>
          </span>
        </div>
      </div>
    </footer>
  );
}
