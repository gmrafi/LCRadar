import { z } from 'zod';
import { COUNTRY_BASELINES } from '@/data/country-baselines';
import { resolvePresetForCountry } from '@/data/sme-presets';
import { getTextBedrockConfig, invokeBedrockText } from '@/lib/bedrock';
import { getAdminPool, isDirectDbConfigured } from '@/lib/db';
import {
  formatFxRate,
  formatMoneyMinor,
  formatScaled,
  runLcSimulation,
} from '@/lib/finance-engine';
import { buildDeterministicMt707Bundle, type SwiftMt707Bundle } from '@/lib/mt707-fallback';
import {
  buildMetricAllowlist,
  verifyGeneratedNumbers,
  type HallucinationAudit,
} from '@/lib/numeric-guardrail';
import { checkRateLimit } from '@/lib/rate-limit';
import { computeAiCacheKey } from '@/lib/seal';
import { attachSessionCookie, getClientIp, getOrCreateSessionId } from '@/lib/session';
import { CORRIDOR_CODES, type CountryCode, type LcTenorDays, type RecoveryLevers, type ShockParameters } from '@/lib/types';

const RequestSchema = z.object({
  countryCode: z.enum(CORRIDOR_CODES),
  presetId: z.string().min(1).max(60),
  shock: z.object({
    fxDepreciationBps: z.number().min(0).max(2500),
    freightSurgeBps: z.number().min(0).max(8000),
    localRateShiftBps: z.number().min(0).max(600),
    lcTenorDays: z.union([z.literal(60), z.literal(90), z.literal(120), z.literal(180)]),
    toleranceBps: z.number().min(0).max(2500).optional(),
    clauseFeeUsdCents: z.number().min(0).max(10_000_000).optional(),
    customFobUsdCents: z.string().regex(/^\d+$/).optional(),
    lcReference: z.string().max(60).optional(),
  }),
  levers: z.object({
    pricePassThroughBps: z.number().min(0).max(1500),
    cashBufferInjectionLocalMinor: z.string().regex(/^\d+$/),
    tenorExtensionDays: z.union([z.literal(0), z.literal(30), z.literal(60)]),
  }),
  lang: z.enum(['en', 'bn', 'hi']).default('en'),
  sealShortHash: z.string().max(32).optional(),
});

const BedrockBriefSchema = z.object({
  mt707Draft: z.string().min(20).max(2500),
  headline: z.string().min(10).max(300),
  bullets: z
    .array(
      z.object({
        title: z.string().min(2).max(80),
        action: z.string().min(10).max(400),
        metricImpact: z.string().min(2).max(80),
      })
    )
    .length(3),
  bankerMemoSummary: z.string().min(20).max(700),
});

function extractJsonObject(raw: string): unknown | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const { sessionId, isNew } = await getOrCreateSessionId();
  const ip = getClientIp(request);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      { error: 'Validation failed.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const country = COUNTRY_BASELINES[input.countryCode as CountryCode];
  const preset = resolvePresetForCountry(input.countryCode as CountryCode, input.presetId);
  const shock: ShockParameters = {
    fxDepreciationBps: input.shock.fxDepreciationBps,
    freightSurgeBps: input.shock.freightSurgeBps,
    localRateShiftBps: input.shock.localRateShiftBps,
    lcTenorDays: input.shock.lcTenorDays as LcTenorDays,
    toleranceBps: input.shock.toleranceBps,
    clauseFeeUsdCents: input.shock.clauseFeeUsdCents,
    customFobUsdCents: input.shock.customFobUsdCents,
    lcReference: input.shock.lcReference,
  };
  const levers: RecoveryLevers = {
    pricePassThroughBps: input.levers.pricePassThroughBps,
    cashBufferInjectionLocalMinor: BigInt(input.levers.cashBufferInjectionLocalMinor),
    tenorExtensionDays: input.levers.tenorExtensionDays,
  };

  // All financial math happens strictly server-side in BigInt!
  const result = runLcSimulation(country, preset, shock, levers);
  const lcReference = shock.lcReference ?? `LC-${country.code}-2027`;
  const fallbackBundle = buildDeterministicMt707Bundle({
    country,
    preset,
    result,
    levers,
    lang: input.lang,
    lcReference,
    sealShortHash: input.sealShortHash,
  });

  const ccy = country.currencySymbol;
  const verifiedMetrics = {
    lcReference,
    corridor: `${country.name} (${country.currencyCode})`,
    shipment: preset.title,
    landedCostDeltaLocal: formatMoneyMinor(result.landedCostDeltaLocalMinor, ccy, false),
    landedCostDeltaUsd: formatMoneyMinor(result.landedCostDeltaUsdCents, '$', true),
    breakevenFx: `${formatFxRate(result.shocked.breakevenFxScaled, 2)} ${country.currencyCode}/USD`,
    baselineDscr: `${formatScaled(result.baseline.dscrX100, 2)}x`,
    postShockDscr: `${formatScaled(result.shocked.dscrX100, 2)}x`,
    mitigatedDscr: `${formatScaled(result.mitigated.dscrX100, 2)}x`,
    covenantThreshold: `${formatScaled(preset.covenantThresholdX100, 2)}x`,
    covenantStatus: result.shocked.covenantStatus,
    mitigatedStatus: result.mitigated.covenantStatus,
    cashRunwayDays: result.mitigated.cashRunwayDays,
    lcCycleDays: result.mitigated.financingDays,
    requestedExtensionDays: levers.tenorExtensionDays > 0 ? levers.tenorExtensionDays : 30,
    pricePassThroughPct: `${formatScaled(BigInt(levers.pricePassThroughBps), 2)}%`,
    sha256SealPrefix: input.sealShortHash ?? 'BIGINT-VERIFIED',
  };

  const allowlist = buildMetricAllowlist(country, preset, result, levers, [
    String(verifiedMetrics.requestedExtensionDays),
    String(result.shocked.financingDays + verifiedMetrics.requestedExtensionDays),
  ]);

  const { modelId } = getTextBedrockConfig();
  const cacheKey = computeAiCacheKey('MT707_BRIEF', modelId, {
    lang: input.lang,
    verifiedMetrics,
  });

  let bundle: SwiftMt707Bundle = fallbackBundle;
  let source: 'BEDROCK_LIVE' | 'BEDROCK_CACHED' | 'DETERMINISTIC_FALLBACK' = 'DETERMINISTIC_FALLBACK';
  let hallucinationAudit: HallucinationAudit = verifyGeneratedNumbers(
    `${fallbackBundle.mt707Draft} ${fallbackBundle.headline} ${fallbackBundle.bullets.map((b) => `${b.action} ${b.metricImpact}`).join(' ')}`,
    allowlist
  );
  let bedrockMeta: { modelId: string; inputTokens: number; outputTokens: number; latencyMs: number } | null = null;
  let notice: string | null = null;

  // 1. Check PostgreSQL SHA-256 response cache first
  if (isDirectDbConfigured()) {
    try {
      const pool = await getAdminPool();
      const cached = await pool.query<{
        response_json: { bundle: SwiftMt707Bundle; hallucinationAudit: HallucinationAudit };
        model_id: string;
      }>(
        'select response_json, model_id from public.ai_audit_cache where cache_key = $1 limit 1',
        [cacheKey]
      );
      if (cached.rows[0]?.response_json?.bundle) {
        bundle = cached.rows[0].response_json.bundle;
        hallucinationAudit = cached.rows[0].response_json.hallucinationAudit;
        source = 'BEDROCK_CACHED';
        bedrockMeta = {
          modelId: cached.rows[0].model_id,
          inputTokens: 0,
          outputTokens: 0,
          latencyMs: 0,
        };
      }
    } catch {
      // Non-fatal cache miss
    }
  }

  // 2. Call live Amazon Bedrock Nova Micro on cache miss (rate-limited)
  if (source === 'DETERMINISTIC_FALLBACK') {
    const limit = checkRateLimit(`brief:${ip}`, 20);
    if (limit.allowed) {
      try {
        const langDirective =
          input.lang === 'bn'
            ? 'Write headline, bullets, and bankerMemoSummary in clear, natural Bengali (keeping numbers in ASCII digits like 1.25x, 148.38). Keep mt707Draft in formal uppercase English SWIFT MT707 format.'
            : 'Write all fields in crisp, institutional English. Keep mt707Draft in formal uppercase SWIFT MT707 format.';

        const aiRes = await invokeBedrockText({
          systemPrompt: [
            'You are a trade-finance documentation specialist.',
            'STRICT RULE: You MUST NOT invent, estimate, round differently, or calculate ANY numbers.',
            'Every number in your output MUST appear verbatim inside the verified_metrics JSON provided.',
            'Do NOT use em dashes. Return strictly valid JSON with no markdown fences.',
          ].join(' '),
          userPrompt: [
            langDirective,
            'Return JSON with exact keys: {"mt707Draft":"string","headline":"string","bullets":[{"title":"string","action":"string","metricImpact":"string"}],"bankerMemoSummary":"string"} (exactly 3 bullets).',
            `verified_metrics:\n${JSON.stringify(verifiedMetrics, null, 2)}`,
          ].join('\n\n'),
          maxTokens: 700,
          temperature: 0.1,
        });

        const candidateJson = extractJsonObject(aiRes.text);
        const validated = BedrockBriefSchema.safeParse(candidateJson);
        if (validated.success) {
          const candidateText = [
            validated.data.mt707Draft,
            validated.data.headline,
            validated.data.bankerMemoSummary,
            ...validated.data.bullets.map((b) => `${b.action} ${b.metricImpact}`),
          ].join(' ');

          const audit = verifyGeneratedNumbers(candidateText, allowlist);
          bedrockMeta = {
            modelId: aiRes.modelId,
            inputTokens: aiRes.inputTokens,
            outputTokens: aiRes.outputTokens,
            latencyMs: aiRes.latencyMs,
          };

          if (audit.ungroundedNumbersCaught === 0) {
            bundle = validated.data;
            hallucinationAudit = audit;
            source = 'BEDROCK_LIVE';

            if (isDirectDbConfigured()) {
              try {
                const pool = await getAdminPool();
                await pool.query(
                  `insert into public.ai_audit_cache
                     (cache_key, purpose, model_id, response_json, hallucination_check_passed, input_tokens, output_tokens)
                   values ($1, 'MT707_BRIEF', $2, $3::jsonb, true, $4, $5)
                   on conflict (cache_key) do nothing`,
                  [
                    cacheKey,
                    aiRes.modelId,
                    JSON.stringify({ bundle, hallucinationAudit }),
                    aiRes.inputTokens,
                    aiRes.outputTokens,
                  ]
                );
              } catch {
                // Non-fatal
              }
            }
          } else {
            // Post-generation numeric guardrail intercepted hallucination!
            hallucinationAudit = {
              ...audit,
              status: 'FALLBACK_ENFORCED',
            };
            notice = `Numeric guardrail intercepted ${audit.ungroundedNumbersCaught} ungrounded value(s) (${audit.ungroundedTokens.join(', ')}) and enforced deterministic output.`;
          }
        } else {
          notice = 'Bedrock output did not match strict schema; deterministic output returned.';
        }
      } catch (err) {
        notice = err instanceof Error ? err.message.slice(0, 140) : 'Bedrock unavailable; deterministic output returned.';
      }
    } else {
      notice = 'Hourly live AI budget reached; deterministic output returned.';
    }
  }

  const headers = new Headers({ 'content-type': 'application/json' });
  attachSessionCookie(headers, sessionId, isNew);

  return new Response(
    JSON.stringify({
      source,
      bundle,
      verifiedMetrics,
      hallucinationAudit,
      bedrockMeta,
      notice,
    }),
    { status: 200, headers }
  );
}
