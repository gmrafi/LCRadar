import type { CountryCode, LcTenorDays } from './types';

export type RiskClauseType =
  | 'TOLERANCE_SURGE'
  | 'DISCREPANCY_FEE'
  | 'DEMURRAGE_LIABILITY'
  | 'FREIGHT_SURCHARGE'
  | 'SHIPMENT_WINDOW'
  | 'BANK_CONFIRMATION_FEE';

export interface RiskClauseCitation {
  field: string;
  riskType: RiskClauseType;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  label: string;
  quote: string;
  impactBps: number;
  fixedFeeUsdCents: number;
}

export interface ParsedLcDraft {
  sourceFormat: 'SWIFT_MT700' | 'UNSTRUCTURED_INVOICE';
  lcReference: string;
  corridorCode: CountryCode;
  currencyCode: string;
  faceAmountUsdCents: string;
  toleranceBps: number;
  maxDrawUsdCents: string;
  tenorDays: LcTenorDays;
  portOfLoading: string;
  portOfDischarge: string;
  issueDate: string | null;
  expiryDate: string | null;
  latestShipmentDate: string | null;
  discrepancyFeeUsdCents: number;
  demurrageDailyUsdCents: number;
  clauses: RiskClauseCitation[];
  extractionEngine: 'DETERMINISTIC_MT700' | 'BEDROCK_NOVA_LITE' | 'HYBRID_FALLBACK';
  confidenceScore: number;
}

export interface Mt700Fixture {
  id: string;
  label: string;
  bnLabel: string;
  corridorCode: CountryCode;
  tag: string;
  rawText: string;
}

export const MT700_FIXTURES: Mt700Fixture[] = [
  {
    id: 'bd-chattogram-yarn',
    label: 'Chattogram Yarn MT700',
    bnLabel: 'চট্টগ্রাম সুতা MT700',
    corridorCode: 'BD',
    tag: 'Field 39A +10% Trap',
    rawText: `:27:1/1
:40A:IRREVOCABLE
:20:LCBD2027-88412
:31C:261226
:31D:270415
:32B:USD185000,00
:39A:10/10
:41D:ANY BANK BY NEGOTIATION
:42C:90 DAYS FROM B/L DATE UPAS
:43P:ALLOWED
:44E:SHANGHAI, CHINA
:44F:CHATTOGRAM PORT, BANGLADESH
:44C:270128
:45A:38,000 KGS COMBED COTTON YARN 30/1 FOR RMG EXPORT ORDER
:47A:+ BENEFICIARY MAY DRAW UP TO 10 PCT ABOVE CREDIT AMOUNT UNDER FIELD 39A
+ DISCREPANCY FEE OF USD 150.00 PER PRESENTATION FOR APPLICANT ACCOUNT
+ DEMURRAGE AND CONTAINER DETENTION AT USD 180.00 PER DAY BEYOND 7 FREE DAYS AT CHATTOGRAM
+ ALL ADVISING AND CONFIRMING BANK CHARGES OUTSIDE BANGLADESH FOR APPLICANT
:71D:USD 150 DISCREPANCY FEE; BANK CONFIRMATION 125 BPS`,
  },
  {
    id: 'in-nhava-sheva-api',
    label: 'Nhava Sheva API Invoice',
    bnLabel: 'নভা শেভা API ইনভয়েস',
    corridorCode: 'IN',
    tag: 'Red Sea Surcharge',
    rawText: `PROFORMA INVOICE #PI-IN-2027-419
Buyer: Deccan Fine Pharma Pvt Ltd, Mumbai
Port of Loading: Rotterdam, Netherlands
Port of Discharge: Nhava Sheva (JNPT), India
Total Invoice Value: USD 320,000.00 (CFR)
Payment Terms: 120 Days Usance Letter of Credit from Bill of Lading Date
Quantity/Amount Tolerance: Plus or minus 5% acceptable on final commercial invoice
Special Shipping Terms:
- Red Sea reroute via Cape of Good Hope adds provisional bunker surcharge if vessel transit exceeds 28 days.
- Discrepancy fee USD 120 per document set for late invoice correction.
- Free detention period capped at 10 days; USD 140/day demurrage thereafter.
Latest Shipment Window: 2027-02-15`,
  },
  {
    id: 'de-hamburg-components',
    label: 'Hamburg Precision MT700',
    bnLabel: 'হ্যামবুর্গ যন্ত্রাংশ MT700',
    corridorCode: 'DE',
    tag: 'Strict 44C Window',
    rawText: `:27:1/1
:40A:IRREVOCABLE
:20:LCDE2027-55091
:31C:261224
:31D:270318
:32B:USD450000,00
:39A:05/05
:42C:AT SIGHT 60 DAYS FINANCING
:44E:BUSAN PORT, SOUTH KOREA
:44F:PORT OF HAMBURG, GERMANY
:44C:270120
:45A:PRECISION CNC SPINDLE MODULES AND INDUSTRIAL SENSORS
:47A:+ STRICT SHIPMENT DEADLINE: PARTIAL SHIPMENTS PROHIBITED UNDER 44C
+ DISCREPANCY FEE USD 100.00 DEDUCTED FROM PROCEEDS OR APPLICANT ACCOUNT
+ DEMURRAGE USD 210.00 PER DAY AFTER 5 FREE DAYS AT HAMBURG TERMINAL
:71D:CONFIRMING BANK FEES FOR APPLICANT ACCOUNT`,
  },
];

const PORT_TO_CORRIDOR: Array<{ keywords: string[]; code: CountryCode }> = [
  { keywords: ['CHATTOGRAM', 'CHITTAGONG', 'BANGLADESH', 'MONGLA', 'DHAKA'], code: 'BD' },
  { keywords: ['NHAVA SHEVA', 'MUNDRA', 'JNPT', 'MUMBAI', 'CHENNAI', 'INDIA'], code: 'IN' },
  { keywords: ['COLOMBO', 'SRI LANKA'], code: 'LK' },
  { keywords: ['KARACHI', 'QASIM', 'PAKISTAN'], code: 'PK' },
  { keywords: ['SINGAPORE', 'PSA'], code: 'SG' },
  { keywords: ['CAT LAI', 'HO CHI MINH', 'HCMC', 'HAIPHONG', 'VIETNAM'], code: 'VN' },
  { keywords: ['LAEM CHABANG', 'BANGKOK', 'THAILAND'], code: 'TH' },
  { keywords: ['BUSAN', 'INCHEON', 'SOUTH KOREA', 'KOREA'], code: 'KR' },
  { keywords: ['YOKOHAMA', 'TOKYO', 'OSAKA', 'KOBE', 'JAPAN'], code: 'JP' },
  { keywords: ['JEBEL ALI', 'DUBAI', 'ABU DHABI', 'UAE'], code: 'AE' },
  { keywords: ['ALEXANDRIA', 'SUEZ', 'PORT SAID', 'EGYPT', 'CAIRO'], code: 'EG' },
  { keywords: ['MOMBASA', 'NAIROBI', 'KENYA'], code: 'KE' },
  { keywords: ['LAGOS', 'APAPA', 'TIN CAN', 'NIGERIA'], code: 'NG' },
  { keywords: ['DURBAN', 'CAPE TOWN', 'SOUTH AFRICA'], code: 'ZA' },
  { keywords: ['HAMBURG', 'BREMERHAVEN', 'GERMANY'], code: 'DE' },
  { keywords: ['ISTANBUL', 'AMBARLI', 'MERSIN', 'TURKIYE', 'TURKEY'], code: 'TR' },
  { keywords: ['SANTOS', 'PARANAGUA', 'BRAZIL'], code: 'BR' },
  { keywords: ['MANZANILLO', 'VERACRUZ', 'LAZARO CARDENAS', 'MEXICO'], code: 'MX' },
];

export function detectCorridorFromPort(
  text: string,
  fallback: CountryCode = 'BD'
): CountryCode {
  const upper = text.toUpperCase();
  for (const entry of PORT_TO_CORRIDOR) {
    if (entry.keywords.some((kw) => upper.includes(kw))) {
      return entry.code;
    }
  }
  return fallback;
}

/**
 * Parses a decimal monetary string directly into BigInt cents/minor units
 * without ever using parseFloat (zero IEEE-754 drift).
 */
export function parseAmountToCentsBigInt(raw: string): bigint {
  // Handle SWIFT comma decimal format (185000,00) vs English format (320,000.00)
  const trimmed = raw.trim().replace(/\s+/g, '');
  let normalized = trimmed;

  if (trimmed.includes(',') && trimmed.includes('.')) {
    // Assume English thousands comma + dot decimal: 320,000.00
    normalized = trimmed.replace(/,/g, '');
  } else if (trimmed.includes(',')) {
    const parts = trimmed.split(',');
    const last = parts[parts.length - 1] ?? '';
    if (parts.length === 2 && last.length <= 2) {
      // SWIFT format: 185000,00
      normalized = `${parts[0]}.${last}`;
    } else {
      // Thousands comma without decimals: 320,000
      normalized = trimmed.replace(/,/g, '');
    }
  }

  const match = normalized.match(/^(\d+)(?:\.(\d+))?$/);
  if (!match) return 0n;

  const wholePart = BigInt(match[1] ?? '0');
  const fracRaw = (match[2] ?? '').padEnd(2, '0').slice(0, 2);
  const fracPart = BigInt(fracRaw || '0');
  return wholePart * 100n + fracPart;
}

function nearestValidTenor(days: number): LcTenorDays {
  if (days <= 75) return 60;
  if (days <= 105) return 90;
  if (days <= 150) return 120;
  return 180;
}

function extractSwiftTags(rawText: string): Record<string, string> {
  const tags: Record<string, string> = {};
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  let activeTag: string | null = null;

  for (const line of lines) {
    const tagMatch = line.match(/^:([0-9]{2}[A-Z]?):(.*)$/);
    if (tagMatch) {
      activeTag = tagMatch[1] ?? null;
      if (activeTag) {
        tags[activeTag] = tags[activeTag]
          ? `${tags[activeTag]}\n${(tagMatch[2] ?? '').trim()}`
          : (tagMatch[2] ?? '').trim();
      }
    } else if (activeTag) {
      tags[activeTag] = `${tags[activeTag]}\n${line.trim()}`.trim();
    }
  }
  return tags;
}

function formatSwiftDate(raw: string | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 6) {
    const yy = digits.slice(0, 2);
    const mm = digits.slice(2, 4);
    const dd = digits.slice(4, 6);
    return `20${yy}-${mm}-${dd}`;
  }
  return raw.trim() || null;
}

function extractClausesFromText(
  rawText: string,
  tags: Record<string, string>,
  toleranceBps: number
): {
  clauses: RiskClauseCitation[];
  discrepancyFeeUsdCents: number;
  demurrageDailyUsdCents: number;
} {
  const clauses: RiskClauseCitation[] = [];
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');

  const findQuote = (patterns: RegExp[]): string => {
    for (const line of lines) {
      if (patterns.some((p) => p.test(line))) {
        return line.trim().slice(0, 140);
      }
    }
    return '';
  };

  if (toleranceBps > 0) {
    const pct = (toleranceBps / 100).toFixed(0);
    const quote =
      tags['39A']
        ? `Field :39A: ${tags['39A']} (beneficiary may draw up to +${pct}% above face LC)`
        : findQuote([/tolerance/i, /plus or minus/i, /above credit amount/i]);
    clauses.push({
      field: tags['39A'] ? ':39A:' : 'Invoice',
      riskType: 'TOLERANCE_SURGE',
      severity: toleranceBps >= 800 ? 'HIGH' : 'MEDIUM',
      label: `+${pct}% Draw Tolerance Trap`,
      quote: quote || `Credit tolerance permits +${pct}% upside shipment draw.`,
      impactBps: toleranceBps,
      fixedFeeUsdCents: 0,
    });
  }

  let discrepancyFeeUsdCents = 0;
  const discMatch = rawText.match(
    /discrepancy(?:\s+fee)?(?:\s+of)?\s+(?:USD|\$)\s*(\d+(?:[.,]\d{1,2})?)/i
  );
  if (discMatch && discMatch[1]) {
    discrepancyFeeUsdCents = Number(parseAmountToCentsBigInt(discMatch[1]));
    clauses.push({
      field: tags['71D'] ? ':71D:' : ':47A:',
      riskType: 'DISCREPANCY_FEE',
      severity: 'LOW',
      label: `Discrepancy Fee ($${(discrepancyFeeUsdCents / 100).toFixed(0)}/doc)`,
      quote:
        findQuote([/discrepancy/i]) ||
        `USD ${(discrepancyFeeUsdCents / 100).toFixed(2)} discrepancy fee per presentation`,
      impactBps: 0,
      fixedFeeUsdCents: discrepancyFeeUsdCents,
    });
  }

  let demurrageDailyUsdCents = 0;
  const demMatch = rawText.match(
    /demurrage.*?(?:USD|\$)\s*(\d+(?:[.,]\d{1,2})?)\s*(?:per\s+day|\/day)/i
  ) ?? rawText.match(/(?:USD|\$)\s*(\d+(?:[.,]\d{1,2})?)\s*(?:per\s+day|\/day).*?demurrage/i);
  if (demMatch && demMatch[1]) {
    demurrageDailyUsdCents = Number(parseAmountToCentsBigInt(demMatch[1]));
    clauses.push({
      field: tags['47A'] ? ':47A:' : 'Terms',
      riskType: 'DEMURRAGE_LIABILITY',
      severity: 'HIGH',
      label: `Port Demurrage ($${(demurrageDailyUsdCents / 100).toFixed(0)}/day)`,
      quote:
        findQuote([/demurrage/i, /detention/i]) ||
        `USD ${(demurrageDailyUsdCents / 100).toFixed(2)} per day port demurrage`,
      impactBps: 0,
      fixedFeeUsdCents: demurrageDailyUsdCents * 5, // 5-day buffer risk assumption shown transparently
    });
  }

  if (/red sea|bunker surcharge|reroute|cape of good hope/i.test(rawText)) {
    clauses.push({
      field: 'Terms',
      riskType: 'FREIGHT_SURCHARGE',
      severity: 'HIGH',
      label: 'Maritime Reroute Surcharge',
      quote: findQuote([/red sea/i, /bunker/i, /reroute/i]),
      impactBps: 1500,
      fixedFeeUsdCents: 0,
    });
  }

  if (tags['44C'] || /strict shipment|partial shipments prohibited/i.test(rawText)) {
    clauses.push({
      field: tags['44C'] ? ':44C:' : 'Terms',
      riskType: 'SHIPMENT_WINDOW',
      severity: 'MEDIUM',
      label: 'Strict Shipment Window',
      quote:
        findQuote([/44C/i, /strict shipment/i, /latest shipment/i]) ||
        `Latest shipment date ${formatSwiftDate(tags['44C']) ?? 'restricted'}`,
      impactBps: 0,
      fixedFeeUsdCents: 0,
    });
  }

  if (/confirming bank|confirmation\s+(\d+)\s*bps/i.test(rawText)) {
    const bpsMatch = rawText.match(/confirmation\s+(\d+)\s*bps/i);
    const feeBps = bpsMatch && bpsMatch[1] ? Number(bpsMatch[1]) : 75;
    clauses.push({
      field: tags['71D'] ? ':71D:' : ':47A:',
      riskType: 'BANK_CONFIRMATION_FEE',
      severity: 'MEDIUM',
      label: `Bank Confirmation Fee (+${feeBps} bps)`,
      quote: findQuote([/confirming bank/i, /confirmation/i]),
      impactBps: feeBps,
      fixedFeeUsdCents: 0,
    });
  }

  return { clauses, discrepancyFeeUsdCents, demurrageDailyUsdCents };
}

/**
 * Tier 1 deterministic parser for SWIFT MT700 Documentary Credit drafts
 * and structured Proforma Invoice text. Zero AI hallucination risk.
 */
export function parseLcDraftDeterministic(rawText: string): ParsedLcDraft {
  const tags = extractSwiftTags(rawText);
  const isSwift = Boolean(tags['32B'] || (tags['20'] && tags['47A']));

  // LC Reference
  const invMatch = rawText.match(/#([A-Z0-9-]{4,})/);
  const lcReference = tags['20']?.trim() || invMatch?.[1] || 'LC-DRAFT-001';

  // Amount & Currency (strictly BigInt!)
  let currencyCode = 'USD';
  let faceCents = 120_000_00n;
  if (tags['32B']) {
    const m = tags['32B'].match(/^([A-Z]{3})\s*([\d.,]+)$/);
    if (m && m[1] && m[2]) {
      currencyCode = m[1];
      faceCents = parseAmountToCentsBigInt(m[2]);
    }
  } else {
    const m = rawText.match(/(?:USD|\$)\s*([\d,]+(?:\.\d{1,2})?)/i);
    if (m && m[1]) {
      faceCents = parseAmountToCentsBigInt(m[1]);
    }
  }

  // Field :39A: tolerance (e.g. 10/10 -> +1000 bps)
  let toleranceBps = 0;
  if (tags['39A']) {
    const m = tags['39A'].match(/(\d{1,2})\s*\/\s*(\d{1,2})/);
    if (m && m[1]) {
      toleranceBps = Math.min(2500, Number(m[1]) * 100);
    }
  } else {
    const m = rawText.match(/(?:tolerance|plus or minus|\+\/-)\D{0,15}(\d{1,2})\s*%/i);
    if (m && m[1]) {
      toleranceBps = Math.min(2500, Number(m[1]) * 100);
    }
  }

  const maxDrawCents = (faceCents * BigInt(10000 + toleranceBps)) / 10000n;

  // Tenor
  let rawTenor = 90;
  const tenorSource = `${tags['42C'] ?? ''} ${rawText}`;
  const tenorMatch = tenorSource.match(/\b(30|60|90|120|150|180)\s*DAYS?\b/i);
  if (tenorMatch && tenorMatch[1]) {
    rawTenor = Number(tenorMatch[1]);
  }
  const tenorDays = nearestValidTenor(rawTenor);

  // Ports & Corridor detection
  const loadingMatch = rawText.match(/Port of Loading:\s*([^\n]+)/i);
  const dischargeMatch = rawText.match(/Port of Discharge:\s*([^\n]+)/i);
  const portOfLoading = (tags['44E'] ?? loadingMatch?.[1] ?? 'Origin Port').trim();
  const portOfDischarge = (tags['44F'] ?? dischargeMatch?.[1] ?? 'Destination Port').trim();
  const dischargeMatchCode = detectCorridorFromPort(portOfDischarge, 'BD');
  const corridorCode =
    portOfDischarge !== 'Destination Port' &&
    detectCorridorFromPort(portOfDischarge, 'SG') === detectCorridorFromPort(portOfDischarge, 'DE')
      ? dischargeMatchCode
      : detectCorridorFromPort(rawText, 'BD');

  const issueDate = formatSwiftDate(tags['31C']);
  const expiryDate = formatSwiftDate(tags['31D']);
  const latestShipmentDate =
    formatSwiftDate(tags['44C']) ??
    rawText.match(/Latest Shipment Window:\s*(\d{4}-\d{2}-\d{2})/i)?.[1] ??
    null;

  const { clauses, discrepancyFeeUsdCents, demurrageDailyUsdCents } =
    extractClausesFromText(rawText, tags, toleranceBps);

  return {
    sourceFormat: isSwift ? 'SWIFT_MT700' : 'UNSTRUCTURED_INVOICE',
    lcReference,
    corridorCode,
    currencyCode,
    faceAmountUsdCents: faceCents.toString(),
    toleranceBps,
    maxDrawUsdCents: maxDrawCents.toString(),
    tenorDays,
    portOfLoading,
    portOfDischarge,
    issueDate,
    expiryDate,
    latestShipmentDate,
    discrepancyFeeUsdCents,
    demurrageDailyUsdCents,
    clauses,
    extractionEngine: isSwift ? 'DETERMINISTIC_MT700' : 'HYBRID_FALLBACK',
    confidenceScore: isSwift ? 99 : 82,
  };
}
