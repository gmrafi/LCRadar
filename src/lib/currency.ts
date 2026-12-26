import type { CountryCode } from './types';

export const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'NGN']);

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
  LK: 'Sri Lanka',
  PK: 'Pakistan',
  SG: 'Singapore',
  VN: 'Vietnam',
  TH: 'Thailand',
  KR: 'South Korea',
  JP: 'Japan',
  AE: 'UAE',
  EG: 'Egypt',
  KE: 'Kenya',
  NG: 'Nigeria',
  ZA: 'South Africa',
  DE: 'Germany',
  TR: 'Turkiye',
  BR: 'Brazil',
  MX: 'Mexico',
};
