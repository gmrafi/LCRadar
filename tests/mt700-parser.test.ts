import { describe, expect, it } from 'vitest';
import {
  detectCorridorFromPort,
  MT700_FIXTURES,
  parseAmountToCentsBigInt,
  parseLcDraftDeterministic,
} from '@/lib/mt700-parser';

describe('SWIFT MT700 & Proforma Invoice Parser', () => {
  it('parses SWIFT comma decimal amounts directly into BigInt cents without float drift', () => {
    expect(parseAmountToCentsBigInt('185000,00')).toBe(18_500_000n);
    expect(parseAmountToCentsBigInt('320,000.00')).toBe(32_000_000n);
    expect(parseAmountToCentsBigInt('450000,50')).toBe(45_000_050n);
    expect(parseAmountToCentsBigInt('999999999999,99')).toBe(99_999_999_999_999n);
    expect(parseAmountToCentsBigInt('invalid')).toBe(0n);
  });

  it('parses Chattogram Yarn MT700 fixture with :39A: +10% tolerance trap', () => {
    const draft = parseLcDraftDeterministic(MT700_FIXTURES[0]!.rawText);
    expect(draft.sourceFormat).toBe('SWIFT_MT700');
    expect(draft.lcReference).toBe('LCBD2027-88412');
    expect(draft.corridorCode).toBe('BD');
    expect(draft.faceAmountUsdCents).toBe('18500000');
    expect(draft.toleranceBps).toBe(1000);
    expect(draft.maxDrawUsdCents).toBe('20350000');
    expect(draft.tenorDays).toBe(90);
    expect(draft.discrepancyFeeUsdCents).toBe(15000);
    expect(draft.demurrageDailyUsdCents).toBe(18000);
    expect(draft.clauses.some((c) => c.riskType === 'TOLERANCE_SURGE')).toBe(true);
    expect(draft.clauses.some((c) => c.riskType === 'DISCREPANCY_FEE')).toBe(true);
    expect(draft.clauses.some((c) => c.riskType === 'DEMURRAGE_LIABILITY')).toBe(true);
    expect(draft.clauses.some((c) => c.riskType === 'BANK_CONFIRMATION_FEE')).toBe(true);
  });

  it('parses Nhava Sheva unstructured Proforma Invoice fixture', () => {
    const draft = parseLcDraftDeterministic(MT700_FIXTURES[1]!.rawText);
    expect(draft.sourceFormat).toBe('UNSTRUCTURED_INVOICE');
    expect(draft.corridorCode).toBe('IN');
    expect(draft.faceAmountUsdCents).toBe('32000000');
    expect(draft.toleranceBps).toBe(500);
    expect(draft.maxDrawUsdCents).toBe('33600000');
    expect(draft.tenorDays).toBe(120);
    expect(draft.latestShipmentDate).toBe('2027-02-15');
    expect(draft.clauses.some((c) => c.riskType === 'FREIGHT_SURCHARGE')).toBe(true);
  });

  it('parses Hamburg Precision MT700 fixture with strict 44C window', () => {
    const draft = parseLcDraftDeterministic(MT700_FIXTURES[2]!.rawText);
    expect(draft.sourceFormat).toBe('SWIFT_MT700');
    expect(draft.lcReference).toBe('LCDE2027-55091');
    expect(draft.corridorCode).toBe('DE');
    expect(draft.faceAmountUsdCents).toBe('45000000');
    expect(draft.toleranceBps).toBe(500);
    expect(draft.tenorDays).toBe(60);
    expect(draft.latestShipmentDate).toBe('2027-01-20');
    expect(draft.clauses.some((c) => c.riskType === 'SHIPMENT_WINDOW')).toBe(true);
  });

  it('detects all 9 trade hub corridors from port strings', () => {
    expect(detectCorridorFromPort('CHATTOGRAM PORT')).toBe('BD');
    expect(detectCorridorFromPort('NHAVA SHEVA (JNPT)')).toBe('IN');
    expect(detectCorridorFromPort('PSA SINGAPORE')).toBe('SG');
    expect(detectCorridorFromPort('CAT LAI HCMC')).toBe('VN');
    expect(detectCorridorFromPort('LAEM CHABANG')).toBe('TH');
    expect(detectCorridorFromPort('BUSAN PORT')).toBe('KR');
    expect(detectCorridorFromPort('JEBEL ALI DUBAI')).toBe('AE');
    expect(detectCorridorFromPort('PORT OF YOKOHAMA')).toBe('JP');
    expect(detectCorridorFromPort('PORT OF HAMBURG')).toBe('DE');
  });

  it('falls back safely when port is unrecognized', () => {
    expect(detectCorridorFromPort('UNKNOWN TERMINAL', 'SG')).toBe('SG');
  });

  it('caps extreme tolerance input at 2500 bps (25%)', () => {
    const draft = parseLcDraftDeterministic(':20:LC-TEST\n:32B:USD100000,00\n:39A:99/99\n:47A:TEST');
    expect(draft.toleranceBps).toBe(2500);
  });

  it('handles SWIFT date formatting YYMMDD into ISO YYYY-MM-DD', () => {
    const draft = parseLcDraftDeterministic(':20:LC-DT\n:31C:261226\n:31D:270415\n:32B:USD50000,00\n:47A:NONE');
    expect(draft.issueDate).toBe('2026-12-26');
    expect(draft.expiryDate).toBe('2027-04-15');
  });

  it('computes maxDrawUsdCents strictly equal to face when tolerance is zero', () => {
    const draft = parseLcDraftDeterministic(':20:LC-ZERO\n:32B:USD75000,00\n:47A:STANDARD');
    expect(draft.toleranceBps).toBe(0);
    expect(draft.maxDrawUsdCents).toBe('7500000');
  });

  it('handles empty or minimal malformed text without throwing', () => {
    const draft = parseLcDraftDeterministic('hello world');
    expect(draft.sourceFormat).toBe('UNSTRUCTURED_INVOICE');
    expect(draft.faceAmountUsdCents).toBe('12000000');
  });

  it('maps 150-day tenor cleanly to 120d bucket and 180-day to 180d bucket', () => {
    expect(parseLcDraftDeterministic(':20:A\n:32B:USD10000,00\n:42C:150 DAYS\n:47A:X').tenorDays).toBe(120);
    expect(parseLcDraftDeterministic(':20:B\n:32B:USD10000,00\n:42C:180 DAYS\n:47A:X').tenorDays).toBe(180);
  });

  it('attaches verbatim quote snippets for every extracted clause', () => {
    for (const fx of MT700_FIXTURES) {
      const parsed = parseLcDraftDeterministic(fx.rawText);
      expect(parsed.clauses.length).toBeGreaterThan(0);
      for (const c of parsed.clauses) {
        expect(c.quote.length).toBeGreaterThan(5);
      }
    }
  });
});
