'use client';

import { useEffect } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  FileScan,
  Globe,
  LineChart,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { COUNTRY_LIST } from '@/data/country-baselines';
import { SUPPORTED_LANGUAGES, type UiLang } from '@/lib/i18n';
import type { CountryCode } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useLanguage } from './LanguageProvider';
import { LCRadarLogo } from './LCRadarLogo';

export type CommercialRole = 'importer' | 'banker' | 'advisor';

interface WelcomeOnboardingModalProps {
  open: boolean;
  role: CommercialRole;
  onChangeRole: (role: CommercialRole) => void;
  selectedCountry: CountryCode;
  onSelectCountry: (code: CountryCode) => void;
  onClose: () => void;
  onStartCustom: () => void;
  onStartScan: () => void;
  onStartSample: (role: CommercialRole) => void;
}

export function WelcomeOnboardingModal({
  open,
  role,
  onChangeRole,
  selectedCountry,
  onSelectCountry,
  onClose,
  onStartCustom,
  onStartScan,
  onStartSample,
}: WelcomeOnboardingModalProps) {
  const { lang, setLang, t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const steps = [
    {
      title: t('welcomeFlow1'),
      sub: t('welcomeFlow1Sub'),
      icon: <Upload className="h-4 w-4 text-white" />,
      cardBg: 'bg-emerald-50 border-emerald-300',
      iconBg: 'bg-[#0f766e]',
      text: 'text-[#0f766e]',
    },
    {
      title: t('welcomeFlow2'),
      sub: t('welcomeFlow2Sub'),
      icon: <TrendingUp className="h-4 w-4 text-white" />,
      cardBg: 'bg-blue-50 border-blue-300',
      iconBg: 'bg-[#1d4ed8]',
      text: 'text-[#1d4ed8]',
    },
    {
      title: t('welcomeFlow3'),
      sub: t('welcomeFlow3Sub'),
      icon: <ShieldCheck className="h-4 w-4 text-white" />,
      cardBg: 'bg-slate-100 border-slate-400',
      iconBg: 'bg-[#0f172a]',
      text: 'text-[#0f172a]',
    },
  ];

  const roles: Array<{
    id: CommercialRole;
    icon: React.ReactNode;
    iconBg: string;
    activeRing: string;
    title: string;
    desc: string;
  }> = [
    {
      id: 'importer',
      icon: <Briefcase className="h-4 w-4 text-white" />,
      iconBg: 'bg-[#0f766e]',
      activeRing: 'border-[#0f766e] bg-emerald-50 ring-2 ring-[#0f766e]/30',
      title: t('roleImporterTitle'),
      desc: t('roleImporterDesc'),
    },
    {
      id: 'banker',
      icon: <Building2 className="h-4 w-4 text-white" />,
      iconBg: 'bg-[#1d4ed8]',
      activeRing: 'border-[#1d4ed8] bg-blue-50 ring-2 ring-[#1d4ed8]/30',
      title: t('roleBankerTitle'),
      desc: t('roleBankerDesc'),
    },
    {
      id: 'advisor',
      icon: <LineChart className="h-4 w-4 text-white" />,
      iconBg: 'bg-slate-900',
      activeRing: 'border-slate-900 bg-slate-100 ring-2 ring-slate-900/20',
      title: t('roleAdvisorTitle'),
      desc: t('roleAdvisorDesc'),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={t('welcomeTitle')}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-slate-900 bg-white shadow-2xl">
        {/* Bold Solid Dark-Navy Header Block (Zero Gradients) */}
        <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-1.5 shadow-sm">
              <LCRadarLogo size={32} />
            </div>
            <div>
              <span className="inline-block rounded-full bg-[#0f766e] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                {t('welcomeEyebrow')}
              </span>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-white">
                {t('welcomeTitle')}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-slate-700"
          >
            {t('welcomeSkip')}
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Punchy Content Body (Zero Clutter, Fits Cleanly Above the Fold) */}
        <div className="space-y-4 p-5 sm:p-6">
          <p className="text-center text-sm font-bold text-slate-900 sm:text-base">
            {t('welcomeDesc')}
          </p>

          {/* 3 Colorful Flat Step Blocks */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {steps.map((s) => (
              <div
                key={s.title}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5',
                  s.cardBg
                )}
              >
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                    s.iconBg
                  )}
                >
                  {s.icon}
                </div>
                <div className="min-w-0 leading-tight">
                  <p className={cn('text-xs font-extrabold', s.text)}>
                    {s.title}
                  </p>
                  <p className="truncate text-[11px] font-semibold text-slate-700">
                    {s.sub}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Compact Language & Hub Select Row */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
                <Globe className="h-3.5 w-3.5 text-[#0f766e]" />
                {t('welcomeLangLabel')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED_LANGUAGES.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code as UiLang)}
                    className={cn(
                      'cursor-pointer rounded-lg border-2 px-3 py-1 text-xs font-bold transition-colors',
                      lang === opt.code
                        ? 'border-[#0f766e] bg-[#0f766e] text-white'
                        : 'border-slate-300 bg-white text-slate-900 hover:border-[#0f766e]'
                    )}
                  >
                    {opt.nativeLabel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="welcome-hub-select"
                className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-slate-700"
              >
                {t('welcomeHubLabel')}
              </label>
              <select
                id="welcome-hub-select"
                value={selectedCountry}
                onChange={(e) => onSelectCountry(e.target.value as CountryCode)}
                className="h-8 w-full cursor-pointer rounded-lg border-2 border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-900 focus:border-[#1d4ed8] focus:outline-none"
              >
                {COUNTRY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code} · {c.currencyCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3 Compact Bold Role Cards */}
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
              {t('welcomeRoleLabel')}
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {roles.map((item) => {
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeRole(item.id)}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 rounded-xl border-2 p-3 text-left transition-colors',
                      active
                        ? item.activeRing
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        item.iconBg
                      )}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0 leading-tight">
                      <span className="block text-xs font-extrabold text-slate-900">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-semibold text-slate-600">
                        {item.desc}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* High-Contrast Flat Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => onStartSample(role)}
              className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0f766e] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#0d625c]"
            >
              <Play className="h-3.5 w-3.5" />
              {t('welcomeStartSample')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onStartCustom}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-[#1e40af]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t('welcomeStartCustom')}
            </button>
            <button
              type="button"
              onClick={onStartScan}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0f172a] px-3.5 text-xs font-extrabold text-white transition-colors hover:bg-slate-800"
            >
              <FileScan className="h-3.5 w-3.5" />
              {t('welcomeStartScan')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
