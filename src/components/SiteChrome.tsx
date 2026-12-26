'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Globe } from 'lucide-react';
import { LCRadarLogo } from './LCRadarLogo';
import { useLanguage } from './LanguageProvider';
import { cn } from '@/lib/utils';
import { COUNTRY_LIST } from '@/data/country-baselines';
import {
  SUPPORTED_LANGUAGES,
  type TranslationKey,
  type UiLang,
} from '@/lib/i18n';
import type { CountryCode } from '@/lib/types';

export type { UiLang };

const NAV_ITEMS: Array<{ href: string; key: TranslationKey }> = [
  { href: '/', key: 'navSimulator' },
  { href: '/portfolio', key: 'navPortfolio' },
  { href: '/corridors', key: 'navCorridors' },
  { href: '/methodology', key: 'navMethodology' },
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
  lang: langProp,
  onChangeLang,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const ctx = useLanguage();
  const activeLang = langProp ?? ctx.lang;

  const handleLangChange = (next: UiLang) => {
    ctx.setLang(next);
    if (onChangeLang) onChangeLang(next);
  };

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
                  {ctx.t('brandTagline')}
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
                    {ctx.t(item.key)}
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

            <div
              className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 focus-within:border-[#0f766e]"
              title={ctx.t('langMenuTitle')}
            >
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#0f766e]" />
              <select
                aria-label="Select language"
                value={activeLang}
                onChange={(e) => handleLangChange(e.target.value as UiLang)}
                className="cursor-pointer bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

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
              {ctx.t(item.key)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function SiteFooter() {
  const { t } = useLanguage();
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
              {t('footerSummary')}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {t('footerPlatform')}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="font-medium hover:text-[#0f766e]">
                    {t(item.key)}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/deal-room/demo-dhaka-textile-upas"
                  className="font-medium hover:text-[#0f766e]"
                >
                  {t('footerRlsLink')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {t('footerRepoStack')}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              <li>
                <span className="font-medium text-slate-900">License:</span> MIT Open Source
              </li>
              <li>
                <span className="font-medium text-slate-900">Macro &amp; FX:</span>{' '}
                <a
                  href="https://www.frankfurter.app/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#0f766e] hover:underline"
                >
                  OpenER, ECB &amp; World Bank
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
                </a>{' '}
                <span className="text-[10px] text-slate-400">(MIT)</span>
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
