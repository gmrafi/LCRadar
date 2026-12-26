import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { SME_PRESETS } from '@/data/sme-presets';
import { formatScaled, runLcSimulation } from './finance-engine';
import { computeLedgerSeal } from './seal';
import type { CountryCode, RecoveryLevers, ShockParameters } from './types';

export interface DemoDealRoomSeed {
  shareToken: string;
  bankLabel: string;
  countryCode: CountryCode;
  presetId: string;
  lcReference: string;
  toleranceBps: number;
  shock: ShockParameters;
  levers: RecoveryLevers;
  privateGrossMarginBps: number;
  privateCashReserveMinor: bigint;
  privateSupplierUnitCostMinor: bigint;
  privateInternalNotes: string;
  autoEscalateOnBreach: boolean;
  fxRateSource: string;
}

export const DEMO_DEAL_ROOM_SEEDS: DemoDealRoomSeed[] = [
  {
    shareToken: 'demo-dhaka-textile-upas',
    bankLabel: 'Eastern Commercial Bank - Trade Credit Desk',
    countryCode: 'BD',
    presetId: 'dhaka-textile-120k',
    lcReference: 'LCBD2027-88412',
    toleranceBps: 1000,
    shock: {
      fxDepreciationBps: 1200,
      freightSurgeBps: 3000,
      localRateShiftBps: 150,
      lcTenorDays: 90,
      toleranceBps: 1000,
      lcReference: 'LCBD2027-88412',
    },
    levers: {
      pricePassThroughBps: 600,
      cashBufferInjectionLocalMinor: 150_000_000n,
      tenorExtensionDays: 30,
    },
    privateGrossMarginBps: 2140, // Confidential 21.4% net batch margin
    privateCashReserveMinor: 685_000_000n, // Confidential BDT 6.85M total treasury cash
    privateSupplierUnitCostMinor: 492_00n, // Confidential $4.92/kg yarn unit price
    privateInternalNotes:
      'CONFIDENTIAL: Do not disclose 21.4% buyer margin or full treasury balance during UPAS rollover negotiations.',
    autoEscalateOnBreach: true,
    fxRateSource: 'BASELINE_BENCHMARK',
  },
  {
    shareToken: 'demo-mumbai-api-breach',
    bankLabel: 'West Coast Industrial Bank - Credit Risk Committee',
    countryCode: 'IN',
    presetId: 'mumbai-api-180k',
    lcReference: 'LCIN2027-41902',
    toleranceBps: 500,
    shock: {
      fxDepreciationBps: 1500,
      freightSurgeBps: 4500,
      localRateShiftBps: 250,
      lcTenorDays: 120,
      toleranceBps: 500,
      lcReference: 'LCIN2027-41902',
    },
    levers: {
      pricePassThroughBps: 400,
      cashBufferInjectionLocalMinor: 0n,
      tenorExtensionDays: 60,
    },
    privateGrossMarginBps: 1680,
    privateCashReserveMinor: 520_000_000n,
    privateSupplierUnitCostMinor: 1840_00n,
    privateInternalNotes:
      'CONFIDENTIAL: Escalated automatically by RLS policy when Post-Shock DSCR crossed below 1.00x threshold.',
    autoEscalateOnBreach: true,
    fxRateSource: 'ECB_FRANKFURTER',
  },
];

export function buildDealRoomRecordFromSeed(seed: DemoDealRoomSeed) {
  const country = COUNTRY_BASELINES[seed.countryCode];
  const preset =
    SME_PRESETS.find((p) => p.id === seed.presetId) ?? SME_PRESETS[0]!;
  const result = runLcSimulation(country, preset, seed.shock, seed.levers);
  const lcFaceMinor = preset.fobUsdCents + preset.baseFreightUsdCents;

  const sealPayload = {
    corridorCode: country.code,
    currencyCode: country.currencyCode,
    lcReference: seed.lcReference,
    lcFaceAmountMinor: lcFaceMinor.toString(),
    toleranceBps: seed.toleranceBps,
    tenorDays: seed.shock.lcTenorDays,
    fxShockBps: seed.shock.fxDepreciationBps,
    freightShockBps: seed.shock.freightSurgeBps,
    rateShockBps: seed.shock.localRateShiftBps,
    postShockDscrBps: Number(result.shocked.dscrX100) * 100,
    breakevenFxScaled: result.shocked.breakevenFxScaled.toString(),
    covenantStatus: result.shocked.covenantStatus,
    recommendedTenorExtDays: seed.levers.tenorExtensionDays,
    recommendedPricePassBps: seed.levers.pricePassThroughBps,
    fxRateSource: seed.fxRateSource,
    ledgerSteps: result.shocked.proofLedger,
  };

  const seal = computeLedgerSeal(sealPayload);

  return {
    seed,
    country,
    preset,
    result,
    lcFaceMinor,
    sealPayload,
    seal,
    displayDscr: formatScaled(result.shocked.dscrX100, 2),
  };
}
