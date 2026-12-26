'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LCRadarLogo } from './LCRadarLogo';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Simulator' },
  { href: '/corridors', label: 'Corridors' },
  { href: '/methodology', label: 'Methodology' },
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
}

export function SiteHeader({
  rightSlot,
  tickerItems,
  tickerAsOf,
}: SiteHeaderProps) {
  const pathname = usePathname();

  return (
    <div className="no-print sticky top-0 z-30 bg-white">
      {/* Main Institutional Navbar (Zero Capsule Clutter) */}
      <header className="border-b border-[#d3d9de] bg-white">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex h-full items-center gap-8">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <LCRadarLogo size={34} />
              <div className="leading-none">
                <span className="block text-[17px] font-extrabold tracking-tight text-[#151f28]">
                  LC<span className="text-[#1f7a5c]">Radar</span>
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5c6773]">
                  Trade Risk Platform
                </span>
              </div>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden h-full items-center gap-6 sm:flex"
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
                    {item.label}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#1f7a5c]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {rightSlot && (
            <div className="flex items-center gap-2">{rightSlot}</div>
          )}
        </div>

        {/* Mobile Nav Strip */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-5 border-t border-[#e2e6e9] px-4 sm:hidden"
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
                  'relative py-2.5 text-xs font-semibold',
                  active ? 'text-[#1f7a5c]' : 'text-[#5c6773]'
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1f7a5c]" />
                )}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Clean Market Rates Reference Bar (when tickerItems provided) */}
      {tickerItems && tickerItems.length > 0 && (
        <div className="border-b border-[#d3d9de] bg-[#151f28] text-white">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 overflow-x-auto px-4 py-1.5 text-[11px] sm:px-6 lg:px-8">
            <div className="flex shrink-0 items-center gap-2 font-semibold uppercase tracking-wider text-[#a8cbeb]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#34d399]" />
              {tickerAsOf ? `USD FX · ECB ${tickerAsOf}` : 'USD FX Benchmarks'}
            </div>
            <div className="flex items-center gap-5 font-mono tabular-nums">
              {tickerItems.map((item) => (
                <span key={item.code} className="flex shrink-0 items-center gap-1.5">
                  <span className="font-semibold text-slate-300">{item.code}</span>
                  <span className="font-bold text-white">{item.rate}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="no-print mt-12 border-t border-[#d3d9de] bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <LCRadarLogo size={32} />
              <span className="text-base font-extrabold tracking-tight text-[#151f28]">
                LC<span className="text-[#1f7a5c]">Radar</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5c6773]">
              Deterministic Letter of Credit, FX, and freight stress-testing platform designed for mid-market importers and banking teams across 9 global trade hubs.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#151f28]">
              Platform
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[#5c6773]">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="font-medium transition-colors hover:text-[#1f7a5c]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#151f28]">
              Repository &amp; Stack
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[#5c6773]">
              <li>
                <span className="font-medium text-[#151f28]">License:</span>{' '}
                MIT Open Source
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
                <span className="font-medium text-[#151f28]">Cloud:</span>{' '}
                AWS Amplify Gen 3 &amp; Amazon Bedrock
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

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#d3d9de] pt-5 text-xs text-[#5c6773]">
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
