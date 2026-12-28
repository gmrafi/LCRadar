'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Binary, Globe2, Layers } from 'lucide-react';
import type { CountryCode } from '@/lib/types';
import { SiteFooter, SiteHeader } from './SiteChrome';
import { StoryHeroSection } from './StoryHeroSection';
import { useLanguage } from './LanguageProvider';
import {
  WelcomeOnboardingModal,
  type CommercialRole,
} from './WelcomeOnboardingModal';

export function LandingHomeClient() {
  const router = useRouter();
  const { t } = useLanguage();
  const [guideOpen, setGuideOpen] = useState(false);
  const [role, setRole] = useState<CommercialRole>('importer');
  const [country, setCountry] = useState<CountryCode>('BD');

  const modules = [
    {
      href: '/corridors',
      icon: <Globe2 className="h-5 w-5 text-[#1f2937]" />,
      title: t('navCorridors'),
      desc: '18 global trade hubs ranked by live OpenER FX, ECB 30-day volatility, and World Bank CPI & tariff.',
    },
    {
      href: '/portfolio',
      icon: <Layers className="h-5 w-5 text-[#14532d]" />,
      title: t('navPortfolio'),
      desc: 'Spot overlapping 180-day LC maturities under port delays and export a CSV UPAS rollover plan.',
    },
    {
      href: '/methodology',
      icon: <Binary className="h-5 w-5 text-slate-800" />,
      title: t('navMethodology'),
      desc: 'Pure BigInt formulas, live cloud health checks, SHA-256 verification, and transparent $0 hosting cost.',
    },
  ];

  function handleStartSample(chosenRole: CommercialRole) {
    setGuideOpen(false);
    try {
      window.localStorage.setItem('lcradar_role', chosenRole);
      window.localStorage.setItem('lcradar_hub', country);
      window.localStorage.setItem('lcradar_onboarded', '1');
    } catch {
      // Ignore storage access restrictions
    }
    if (chosenRole === 'banker') {
      router.push('/deal-room/demo-dhaka-textile-upas');
      return;
    }
    if (chosenRole === 'advisor') {
      router.push('/corridors');
      return;
    }
    router.push(`/simulator?cc=${country}`);
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader
        onOpenGuide={() => setGuideOpen(true)}
        rightSlot={
          <Link
            href="/simulator"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#14532d] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#0d3b20]"
          >
            {t('btnOpenSimulator')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <main>
        <StoryHeroSection />

        {/* Calm 3-Column Platform Exploration Band */}
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {modules.map((m) => (
                <Link
                  key={m.href}
                  href={m.href}
                  className="group flex flex-col justify-between rounded-xl border border-slate-400 bg-white p-6 shadow-xs transition-all hover:border-[#14532d] hover:shadow-sm"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                      {m.icon}
                    </div>
                    <h2 className="mt-4 text-base font-bold text-slate-900">
                      {m.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {m.desc}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-[#14532d] transition-transform group-hover:translate-x-0.5">
                    Explore
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <WelcomeOnboardingModal
        open={guideOpen}
        role={role}
        onChangeRole={setRole}
        selectedCountry={country}
        onSelectCountry={setCountry}
        onClose={() => setGuideOpen(false)}
        onStartCustom={() => {
          setGuideOpen(false);
          router.push(`/simulator?cc=${country}`);
        }}
        onStartScan={() => {
          setGuideOpen(false);
          router.push(`/simulator?cc=${country}`);
        }}
        onStartSample={handleStartSample}
      />
    </div>
  );
}
