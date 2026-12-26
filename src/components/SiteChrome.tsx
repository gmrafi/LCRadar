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
    <>
      <div className="bg-[#1f7a5c] px-4 py-1.5 text-center text-xs font-medium text-white">
        LCRadar covers 9 regional trade corridors with deterministic integer math and live ECB FX rates.
      </div>
      <header className="sticky top-0 z-30 border-b border-[#d3d9de] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <LCRadarLogo size={36} />
              <div>
                <div className="text-lg font-extrabold leading-tight tracking-tight text-[#1f7a5c]">
                  LCRadar
                </div>
                <div className="text-[11px] font-medium text-[#5c6773]">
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
                      'rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors',
                      active
                        ? 'bg-[#ebf4f0] text-[#1f7a5c]'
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
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-[#d3d9de] bg-white">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-[#5c6773] sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <LCRadarLogo size={24} />
          <span className="font-bold text-[#151f28]">LCRadar</span>
          <span className="text-[#d3d9de]">|</span>
          <nav className="flex items-center gap-3 text-xs font-medium">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-[#1f7a5c]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <span>
          Design &amp; Developed by{' '}
          <strong className="font-bold text-[#1f7a5c]">
            Md Golam Mubasshir Rafi
          </strong>
        </span>
      </div>
    </footer>
  );
}
