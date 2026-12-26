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

interface SiteHeaderProps {
  rightSlot?: React.ReactNode;
}

export function SiteHeader({ rightSlot }: SiteHeaderProps) {
  const pathname = usePathname();

  return (
    <div className="no-print">
      <div className="bg-[#1f7a5c] px-4 py-1.5 text-center text-xs font-medium tracking-wide text-white">
        LCRadar analyzes 9 regional trade corridors with deterministic integer math and live ECB FX reference rates.
      </div>
      <header className="sticky top-0 z-30 border-b border-[#d3d9de] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <LCRadarLogo size={38} />
              <div>
                <div className="text-lg font-extrabold leading-none tracking-tight text-[#1f7a5c]">
                  LCRadar
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[#5c6773]">
                  LC &amp; FX Risk Planner
                </div>
              </div>
            </Link>

            <nav aria-label="Primary navigation" className="flex items-center gap-1">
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
                      'rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors',
                      active
                        ? 'bg-[#ebf4f0] text-[#1f7a5c] ring-1 ring-[#1f7a5c]/20'
                        : 'text-[#5c6773] hover:bg-[#f3f5f6] hover:text-[#151f28]'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {rightSlot && (
            <div className="flex flex-wrap items-center gap-2.5">
              {rightSlot}
            </div>
          )}
        </div>
      </header>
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
              <span className="text-base font-extrabold tracking-tight text-[#1f7a5c]">
                LCRadar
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
