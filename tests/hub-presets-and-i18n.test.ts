import { describe, expect, it } from 'vitest';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { ALL_HUB_PRESETS, resolvePresetForCountry } from '@/data/sme-presets';
import { runLcSimulation, ZERO_LEVERS } from '@/lib/finance-engine';
import { getDictionaryKeys, SUPPORTED_LANGUAGES, translate } from '@/lib/i18n';
import { buildDeterministicMt707Bundle } from '@/lib/mt707-fallback';
import { CORRIDOR_CODES } from '@/lib/types';

describe('18-Hub FX-calibrated presets', () => {
  it('provides an exact matching country preset for all 18 global corridors', () => {
    expect(ALL_HUB_PRESETS).toHaveLength(18);
    for (const code of CORRIDOR_CODES) {
      const preset = resolvePresetForCountry(code);
      expect(preset.countryCode).toBe(code);
      expect(preset.subtitle).toContain(COUNTRY_BASELINES[code].currencyCode);
    }
  });

  it('produces healthy SAFE baseline DSCR (1.45x to 1.85x) across all 14 newly calibrated hubs and degrades under shock for all 18', () => {
    const calibratedHubs = CORRIDOR_CODES.filter((c) => !['BD', 'IN', 'SG', 'VN'].includes(c));
    for (const code of CORRIDOR_CODES) {
      const country = COUNTRY_BASELINES[code];
      const preset = resolvePresetForCountry(code);
      const sim = runLcSimulation(
        country,
        preset,
        {
          fxDepreciationBps: 1200,
          freightSurgeBps: 3000,
          localRateShiftBps: 150,
          lcTenorDays: preset.defaultTenorDays,
        },
        ZERO_LEVERS
      );
      expect(sim.baseline.dscrX100).toBeGreaterThan(100n);
      expect(sim.shocked.dscrX100).toBeLessThan(sim.baseline.dscrX100);
      if (calibratedHubs.includes(code)) {
        expect(sim.baseline.covenantStatus).toBe('SAFE');
        expect(sim.baseline.dscrX100).toBeGreaterThanOrEqual(145n);
        expect(sim.baseline.dscrX100).toBeLessThanOrEqual(185n);
      }
    }
  });

  it('never leaks BDT revenue into Germany (EUR), Japan (JPY), or Nigeria (NGN)', () => {
    const bd = resolvePresetForCountry('BD');
    const de = resolvePresetForCountry('DE');
    const jp = resolvePresetForCountry('JP');
    const ng = resolvePresetForCountry('NG');
    expect(de.baseRevenueLocalMinor).not.toBe(bd.baseRevenueLocalMinor);
    expect(jp.baseRevenueLocalMinor).not.toBe(bd.baseRevenueLocalMinor);
    expect(ng.baseRevenueLocalMinor).not.toBe(bd.baseRevenueLocalMinor);
  });
});

describe('Extensible multi-language registry (EN, BN, HI)', () => {
  it('resolves every translation key to a non-empty string for all supported languages', () => {
    const keys = getDictionaryKeys();
    expect(keys.length).toBeGreaterThan(40);
    for (const lang of SUPPORTED_LANGUAGES) {
      for (const key of keys) {
        const val = translate(lang.code, key);
        expect(val.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('generates deterministic MT707 bundles in EN, BN, and HI without crashing', () => {
    const country = COUNTRY_BASELINES.IN;
    const preset = resolvePresetForCountry('IN');
    const result = runLcSimulation(
      country,
      preset,
      {
        fxDepreciationBps: 1000,
        freightSurgeBps: 3000,
        localRateShiftBps: 150,
        lcTenorDays: 90,
      },
      ZERO_LEVERS
    );
    for (const lang of ['en', 'bn', 'hi'] as const) {
      const bundle = buildDeterministicMt707Bundle({
        country,
        preset,
        result,
        levers: ZERO_LEVERS,
        lang,
        lcReference: 'LC-IN-2027',
      });
      expect(bundle.bullets).toHaveLength(3);
      expect(bundle.mt707Draft).toContain(':21:LC-IN-2027');
      expect(bundle.headline.length).toBeGreaterThan(10);
    }
  });
});
