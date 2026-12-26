import type { CountryCode } from './types';

/**
 * Minor-unit precision map for multi-currency display & rounding verification.
 * Note: internally the BigInt engine stores every local amount at scale 100n
 * so cross-corridor ratios stay commensurable; display layers format 0-decimal
 * currencies cleanly without fractional sub-units.
 */
export const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND']);

export function getDisplayDecimals(currencyCode: string): 0 | 2 {
  return ZERO_DECIMAL_CURRENCIES.has(currencyCode.toUpperCase()) ? 0 : 2;
}

export function formatCorridorCompact(
  minorUnits: bigint,
  symbol: string,
  currencyCode: string
): string {
  const negative = minorUnits < 0n;
  const abs = negative ? -minorUnits : minorUnits;
  const whole = Number(abs / 100n);
  const decimals = getDisplayDecimals(currencyCode);
  const formatted =
    whole >= 1_000_000_000
      ? `${(whole / 1_000_000_000).toFixed(2)}B`
      : whole >= 1_000_000
        ? `${(whole / 1_000_000).toFixed(2)}M`
        : whole >= 1_000
          ? `${(whole / 1_000).toFixed(decimals === 0 ? 0 : 1)}K`
          : whole.toFixed(0);
  return `${negative ? '-' : ''}${symbol}${formatted}`;
}

export const CORRIDOR_ISO_LABEL: Record<CountryCode, string> = {
  BD: 'Bangladesh',
  IN: 'India',
  SG: 'Singapore',
  VN: 'Vietnam',
  TH: 'Thailand',
  KR: 'South Korea',
  AE: 'UAE',
  JP: 'Japan',
  DE: 'Germany',
};
