export interface CrisisScenario {
  id: string;
  label: string;
  bnLabel: string;
  summary: string;
  fxDepreciationBps: number;
  freightSurgeBps: number;
  localRateShiftBps: number;
}

/**
 * Real-world macro stress recipes for 1-click replay inside the simulator.
 */
export const CRISIS_SCENARIOS: CrisisScenario[] = [
  {
    id: 'baseline',
    label: 'Baseline',
    bnLabel: 'স্বাভাবিক',
    summary: 'Zero shock conditions',
    fxDepreciationBps: 0,
    freightSurgeBps: 0,
    localRateShiftBps: 0,
  },
  {
    id: 'mild-stress',
    label: 'Mild Stress',
    bnLabel: 'হালকা চাপ',
    summary: 'FX +5%, Freight +15%, Rate +75 bps',
    fxDepreciationBps: 500,
    freightSurgeBps: 1500,
    localRateShiftBps: 75,
  },
  {
    id: 'red-sea-shock',
    label: 'Red Sea Shock',
    bnLabel: 'লোহিত সাগর',
    summary: 'FX +4%, Freight +60%, Rate +100 bps',
    fxDepreciationBps: 400,
    freightSurgeBps: 6000,
    localRateShiftBps: 100,
  },
  {
    id: 'usd-squeeze',
    label: 'USD Squeeze',
    bnLabel: 'ডলার সংকট',
    summary: 'FX +14%, Freight +20%, Rate +250 bps',
    fxDepreciationBps: 1400,
    freightSurgeBps: 2000,
    localRateShiftBps: 250,
  },
];
