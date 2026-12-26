import { createHash } from 'crypto';

/**
 * Deterministic canonical JSON serialization.
 * Guarantees identical byte output regardless of object key insertion order
 * and serializes BigInt values cleanly as decimal strings.
 */
export function canonicalStringify(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'bigint') {
    return JSON.stringify(value.toString());
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Non-finite number cannot be sealed canonically');
    }
    return JSON.stringify(value);
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const sortedKeys = Object.keys(obj)
      .filter((k) => obj[k] !== undefined)
      .sort();
    const entries = sortedKeys.map(
      (k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`
    );
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(String(value));
}

export function sha256Hex(payload: string): string {
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

export interface SealableLedgerPayload {
  corridorCode: string;
  currencyCode: string;
  lcReference: string;
  lcFaceAmountMinor: string | bigint;
  toleranceBps: number;
  tenorDays: number;
  fxShockBps: number;
  freightShockBps: number;
  rateShockBps: number;
  postShockDscrBps: number;
  breakevenFxScaled: string | bigint;
  covenantStatus: string;
  recommendedTenorExtDays: number;
  recommendedPricePassBps: number;
  fxRateSource: string;
  ledgerSteps: Array<{
    step: number;
    label: string;
    formula: string;
    rawValue: string;
    unit: string;
  }>;
}

/**
 * Generates a cryptographic SHA-256 Proof Seal over canonical LC inputs,
 * deterministic BigInt outputs, and the 8-step proof ledger.
 */
export function computeLedgerSeal(payload: SealableLedgerPayload): {
  canonicalJson: string;
  sha256Hash: string;
  shortHash: string;
} {
  const canonicalJson = canonicalStringify(payload);
  const sha256Hash = sha256Hex(canonicalJson);
  return {
    canonicalJson,
    sha256Hash,
    shortHash: sha256Hash.slice(0, 12).toUpperCase(),
  };
}

/**
 * Byte-for-byte verification of a stored seal hash against a recomputed payload.
 */
export function verifyLedgerSeal(
  payload: SealableLedgerPayload,
  expectedHash: string
): {
  verified: boolean;
  recomputedHash: string;
  expectedHash: string;
} {
  const { sha256Hash } = computeLedgerSeal(payload);
  const normalizedExpected = expectedHash.trim().toLowerCase();
  return {
    verified:
      normalizedExpected.length === 64 && sha256Hash === normalizedExpected,
    recomputedHash: sha256Hash,
    expectedHash: normalizedExpected,
  };
}

/**
 * Generates a stable cache key for AI responses to keep Bedrock cost near $0.00.
 */
export function computeAiCacheKey(
  purpose: 'MT700_EXTRACT' | 'MT707_BRIEF',
  modelId: string,
  canonicalInput: unknown
): string {
  return sha256Hex(
    canonicalStringify({
      purpose,
      modelId,
      input: canonicalInput,
    })
  );
}
