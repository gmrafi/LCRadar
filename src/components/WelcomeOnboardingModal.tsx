'use client';

import { useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { COUNTRY_LIST } from '@/data/country-baselines';
import { SUPPORTED_LANGUAGES, type UiLang } from '@/lib/i18n';
import type { CountryCode } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useLanguage } from './LanguageProvider';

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

/**
 * Minimal editorial walkthrough modal following Swiss Private Bank aesthetics:
 * pure white surface, crisp gray hairlines, charcoal ink, deep forest green accent,
 * zero pastel boxes, zero decorative icon tiles.
 */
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
    { num: '01', title: t('welcomeFlow1'), sub: t('welcomeFlow1Sub') },
    { num: '02', title: t('welcomeFlow2'), sub: t('welcomeFlow2Sub') },
    { num: '03', title: t('welcomeFlow3'), sub: t('welcomeFlow3Sub') },
  ];

  const roles: Array<{ id: CommercialRole; title: string; desc: string }> = [
    { id: 'importer', title: t('roleImporterTitle'), desc: t('roleImporterDesc') },
    { id: 'banker', title: t('roleBankerTitle'), desc: t('roleBankerDesc') },
    { id: 'advisor', title: t('roleAdvisorTitle'), desc: t('roleAdvisorDesc') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('welcomeTitle')}
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-400 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-7 py-5">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14532d]">
              {t('welcomeEyebrow')}
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#111827]">
              {t('welcomeTitle')}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t('welcomeDesc')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('welcomeSkip')}
            className="mt-0.5 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 px-7 py-6">
          {/* Plain Numbered Steps (Horizontal Hairlines, Zero Pastel Boxes) */}
          <div className="grid grid-cols-1 gap-4 border-b border-slate-200 pb-5 sm:grid-cols-3">
            {steps.map((s) => (
              <div key={s.num}>
                <span className="font-mono text-xs font-bold text-[#14532d]">
                  {s.num}
                </span>
                <p className="mt-0.5 text-sm font-bold text-[#111827]">
                  {s.title.replace(/^\d+\.\s*/, '').replace(/^[১-৩]\.\s*/, '')}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{s.sub}</p>
              </div>
            ))}
          </div>

          {/* Minimal Role Selection (Left Forest Accent Rule, No Filled Tiles) */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {t('welcomeRoleLabel')}
            </p>
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-300">
              {roles.map((item) => {
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeRole(item.id)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between border-l-[3px] px-4 py-3 text-left transition-colors',
                      active
                        ? 'border-l-[#14532d] bg-[#f3f7f4]'
                        : 'border-l-transparent bg-white hover:bg-slate-50'
                    )}
                  >
                    <div>
                      <span className="block text-sm font-bold text-[#111827]">
                        {item.title}
                      </span>
                      <span className="block text-xs text-slate-600">
                        {item.desc}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'h-2.5 w-2.5 shrink-0 rounded-full border',
                        active
                          ? 'border-[#14532d] bg-[#14532d]'
                          : 'border-slate-400 bg-white'
                      )}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language & Hub Inline Controls */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {t('welcomeLangLabel')}
              </p>
              <div className="flex flex-wrap gap-3">
                {SUPPORTED_LANGUAGES.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code as UiLang)}
                    className={cn(
                      'cursor-pointer border-b-2 pb-1 text-sm font-semibold transition-colors',
                      lang === opt.code
                        ? 'border-[#14532d] text-[#14532d]'
                        : 'border-transparent text-slate-600 hover:text-[#111827]'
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
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                {t('welcomeHubLabel')}
              </label>
              <select
                id="welcome-hub-select"
                value={selectedCountry}
                onChange={(e) => onSelectCountry(e.target.value as CountryCode)}
                className="h-9 w-full cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 text-sm font-medium text-[#111827] focus:border-[#14532d] focus:outline-none"
              >
                {COUNTRY_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code} · {c.currencyCode})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Clean Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-7 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartCustom}
              className="cursor-pointer text-xs font-bold text-[#111827] underline-offset-4 hover:text-[#14532d] hover:underline"
            >
              {t('welcomeStartCustom')}
            </button>
            <button
              type="button"
              onClick={onStartScan}
              className="cursor-pointer text-xs font-bold text-[#111827] underline-offset-4 hover:text-[#14532d] hover:underline"
            >
              {t('welcomeStartScan')}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onStartSample(role)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md bg-[#14532d] px-5 text-sm font-bold text-white transition-colors hover:bg-[#0d3b20]"
          >
            {t('welcomeStartSample')}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
