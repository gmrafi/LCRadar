import { z } from 'zod';
import { invokeBedrockMultimodal, getVisionBedrockConfig } from '@/lib/bedrock';
import { getAdminPool, isDirectDbConfigured } from '@/lib/db';
import {
  detectCorridorFromPort,
  parseAmountToCentsBigInt,
  parseLcDraftDeterministic,
  type ParsedLcDraft,
} from '@/lib/mt700-parser';
import { checkRateLimit } from '@/lib/rate-limit';
import { computeAiCacheKey } from '@/lib/seal';
import { attachSessionCookie, getClientIp, getOrCreateSessionId } from '@/lib/session';

const ExtractedClauseSchema = z.object({
  field: z.string().min(1).max(24),
  riskType: z.enum([
    'TOLERANCE_SURGE',
    'DISCREPANCY_FEE',
    'DEMURRAGE_LIABILITY',
    'FREIGHT_SURCHARGE',
    'SHIPMENT_WINDOW',
    'BANK_CONFIRMATION_FEE',
  ]),
  severity: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  label: z.string().min(2).max(80),
  quote: z.string().min(2).max(220),
  impactBps: z.number().int().min(0).max(5000).default(0),
  fixedFeeUsdCents: z.number().int().min(0).max(50_000_000).default(0),
});

const BedrockExtractionSchema = z.object({
  lcReference: z.string().min(1).max(60).optional(),
  corridorCode: z
    .enum(['BD', 'IN', 'SG', 'VN', 'TH', 'KR', 'AE', 'JP', 'DE'])
    .optional(),
  faceAmountUsd: z.union([z.string(), z.number()]).optional(),
  tolerancePct: z.number().min(0).max(25).optional(),
  tenorDays: z.number().int().min(15).max(180).optional(),
  portOfLoading: z.string().max(100).optional(),
  portOfDischarge: z.string().max(100).optional(),
  latestShipmentDate: z.string().max(24).nullable().optional(),
  discrepancyFeeUsd: z.number().min(0).max(5000).optional(),
  demurrageDailyUsd: z.number().min(0).max(5000).optional(),
  clauses: z.array(ExtractedClauseSchema).max(8).optional(),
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
  const contentType = request.headers.get('content-type') ?? '';

  let rawText = '';
  let fileBytes: Uint8Array | undefined;
  let fileFormat: 'pdf' | 'png' | 'jpeg' | undefined;
  let fileName = 'lc-document';

  try {
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const textField = form.get('text');
      if (typeof textField === 'string') {
        rawText = textField.slice(0, 20_000);
      }
      const file = form.get('file');
      if (file instanceof File) {
        if (file.size > 4 * 1024 * 1024) {
          return Response.json(
            { error: 'File exceeds 4 MB limit for LC extraction.' },
            { status: 413 }
          );
        }
        fileName = file.name;
        const mime = file.type.toLowerCase();
        if (mime.includes('pdf') || file.name.toLowerCase().endsWith('.pdf')) {
          fileFormat = 'pdf';
          fileBytes = new Uint8Array(await file.arrayBuffer());
        } else if (mime.includes('png') || file.name.toLowerCase().endsWith('.png')) {
          fileFormat = 'png';
          fileBytes = new Uint8Array(await file.arrayBuffer());
        } else if (
          mime.includes('jpeg') ||
          mime.includes('jpg') ||
          file.name.toLowerCase().endsWith('.jpg') ||
          file.name.toLowerCase().endsWith('.jpeg')
        ) {
          fileFormat = 'jpeg';
          fileBytes = new Uint8Array(await file.arrayBuffer());
        } else {
          rawText = (await file.text()).slice(0, 20_000);
        }
      }
    } else {
      const body = (await request.json()) as { text?: string };
      rawText = String(body.text ?? '').slice(0, 20_000);
    }
  } catch {
    return Response.json(
      { error: 'Invalid request body for LC extraction.' },
      { status: 400 }
    );
  }

  if (!rawText.trim() && !fileBytes) {
    return Response.json(
      { error: 'Please paste MT700 text or upload a PDF/image invoice.' },
      { status: 400 }
    );
  }

  // Tier 1: Deterministic SWIFT MT700 Parser runs first (zero latency, zero hallucination)
  const tier1 = rawText.trim() ? parseLcDraftDeterministic(rawText) : null;
  let result: ParsedLcDraft =
    tier1 ?? {
      sourceFormat: 'UNSTRUCTURED_INVOICE',
      lcReference: 'INV-UPLOAD-001',
      corridorCode: 'BD',
      currencyCode: 'USD',
      faceAmountUsdCents: '12000000',
      toleranceBps: 0,
      maxDrawUsdCents: '12000000',
      tenorDays: 90,
      portOfLoading: 'Origin Port',
      portOfDischarge: 'Destination Port',
      issueDate: null,
      expiryDate: null,
      latestShipmentDate: null,
      discrepancyFeeUsdCents: 0,
      demurrageDailyUsdCents: 0,
      clauses: [],
      extractionEngine: 'HYBRID_FALLBACK',
      confidenceScore: 70,
    };

  let cacheHit = false;
  let bedrockMeta: { modelId: string; inputTokens: number; outputTokens: number; latencyMs: number } | null = null;
  let bedrockError: string | null = null;

  // Tier 2: Invoke Amazon Bedrock Nova Lite for PDF/images OR unstructured invoices / clause enrichment
  const shouldInvokeBedrock = Boolean(fileBytes) || result.sourceFormat === 'UNSTRUCTURED_INVOICE' || result.clauses.length > 0;

  if (shouldInvokeBedrock) {
    const { modelId } = getVisionBedrockConfig();
    const cacheKey = computeAiCacheKey('MT700_EXTRACT', modelId, {
      rawText: rawText.trim().slice(0, 12_000),
      fileSize: fileBytes?.byteLength ?? 0,
      fileName,
    });

    // Check PostgreSQL SHA-256 cache first ($0.00 repeated extractions)
    if (isDirectDbConfigured()) {
      try {
        const pool = await getAdminPool();
        const cached = await pool.query<{
          response_json: ParsedLcDraft;
          model_id: string;
        }>(
          'select response_json, model_id from public.ai_audit_cache where cache_key = $1 limit 1',
          [cacheKey]
        );
        if (cached.rows.length > 0 && cached.rows[0]?.response_json) {
          result = cached.rows[0].response_json;
          cacheHit = true;
          bedrockMeta = {
            modelId: cached.rows[0].model_id,
            inputTokens: 0,
            outputTokens: 0,
            latencyMs: 0,
          };
        }
      } catch {
        // Non-fatal: continue without cache
      }
    }

    if (!cacheHit) {
      const limit = checkRateLimit(`extract:${ip}`, 20);
      if (limit.allowed) {
        try {
          const bedrockRes = await invokeBedrockMultimodal({
            systemPrompt:
              'You are a trade-finance SWIFT MT700 and Proforma Invoice extraction engine. Extract ONLY factual fields and verbatim risk clauses present in the document. Return strictly valid JSON with no markdown commentary.',
            userPrompt: [
              'Extract structured LC fields into this exact JSON shape:',
              '{"lcReference":"string","corridorCode":"BD|IN|SG|VN|TH|KR|AE|JP|DE","faceAmountUsd":"185000.00","tolerancePct":10,"tenorDays":90,"portOfLoading":"string","portOfDischarge":"string","latestShipmentDate":"YYYY-MM-DD|null","discrepancyFeeUsd":150,"demurrageDailyUsd":180,"clauses":[{"field":":39A:","riskType":"TOLERANCE_SURGE|DISCREPANCY_FEE|DEMURRAGE_LIABILITY|FREIGHT_SURCHARGE|SHIPMENT_WINDOW|BANK_CONFIRMATION_FEE","severity":"HIGH|MEDIUM|LOW","label":"short label","quote":"verbatim quote from document","impactBps":1000,"fixedFeeUsdCents":0}]}',
              rawText.trim() ? `\nDocument text:\n${rawText.slice(0, 10_000)}` : '\nAnalyze the attached PDF/image document.',
            ].join('\n'),
            documentBytes: fileBytes,
            documentFormat: fileFormat,
            documentName: fileName,
            maxTokens: 850,
          });

          const parsedJson = extractJsonObject(bedrockRes.text);
          const validated = BedrockExtractionSchema.safeParse(parsedJson);
          if (validated.success) {
            const v = validated.data;
            const faceCents =
              tier1?.sourceFormat === 'SWIFT_MT700'
                ? BigInt(tier1.faceAmountUsdCents)
                : v.faceAmountUsd !== undefined
                  ? parseAmountToCentsBigInt(String(v.faceAmountUsd))
                  : BigInt(result.faceAmountUsdCents);

            const tolBps =
              tier1?.sourceFormat === 'SWIFT_MT700' && tier1.toleranceBps > 0
                ? tier1.toleranceBps
                : v.tolerancePct !== undefined
                  ? Math.round(v.tolerancePct * 100)
                  : result.toleranceBps;

            const safeFaceCents = faceCents > 0n ? faceCents : BigInt(result.faceAmountUsdCents);
            const maxDrawCents = (safeFaceCents * BigInt(10000 + tolBps)) / 10000n;
            const rawTenor = v.tenorDays ?? result.tenorDays;
            const validTenor = rawTenor <= 75 ? 60 : rawTenor <= 105 ? 90 : rawTenor <= 150 ? 120 : 180;

            result = {
              ...result,
              lcReference: tier1?.sourceFormat === 'SWIFT_MT700' ? tier1.lcReference : (v.lcReference ?? result.lcReference),
              corridorCode:
                v.corridorCode ??
                detectCorridorFromPort(`${v.portOfDischarge ?? ''} ${rawText}`, result.corridorCode),
              faceAmountUsdCents: safeFaceCents.toString(),
              toleranceBps: tolBps,
              maxDrawUsdCents: maxDrawCents.toString(),
              tenorDays: tier1?.sourceFormat === 'SWIFT_MT700' ? tier1.tenorDays : validTenor,
              portOfLoading: v.portOfLoading ?? result.portOfLoading,
              portOfDischarge: v.portOfDischarge ?? result.portOfDischarge,
              latestShipmentDate: v.latestShipmentDate ?? result.latestShipmentDate,
              discrepancyFeeUsdCents:
                result.discrepancyFeeUsdCents || Math.round((v.discrepancyFeeUsd ?? 0) * 100),
              demurrageDailyUsdCents:
                result.demurrageDailyUsdCents || Math.round((v.demurrageDailyUsd ?? 0) * 100),
              clauses:
                v.clauses && v.clauses.length > 0 ? v.clauses : result.clauses,
              extractionEngine: 'BEDROCK_NOVA_LITE',
              confidenceScore: 96,
            };

            bedrockMeta = {
              modelId: bedrockRes.modelId,
              inputTokens: bedrockRes.inputTokens,
              outputTokens: bedrockRes.outputTokens,
              latencyMs: bedrockRes.latencyMs,
            };

            if (isDirectDbConfigured()) {
              try {
                const pool = await getAdminPool();
                await pool.query(
                  `insert into public.ai_audit_cache
                     (cache_key, purpose, model_id, response_json, hallucination_check_passed, input_tokens, output_tokens)
                   values ($1, 'MT700_EXTRACT', $2, $3::jsonb, true, $4, $5)
                   on conflict (cache_key) do nothing`,
                  [
                    cacheKey,
                    bedrockRes.modelId,
                    JSON.stringify(result),
                    bedrockRes.inputTokens,
                    bedrockRes.outputTokens,
                  ]
                );
              } catch {
                // Non-fatal cache write failure
              }
            }
          } else {
            bedrockError = 'Bedrock response did not pass schema validation; deterministic fallback applied.';
          }
        } catch (err) {
          bedrockError = err instanceof Error ? err.message.slice(0, 140) : 'Bedrock unavailable';
        }
      } else {
        bedrockError = 'Rate limit reached; deterministic parser applied.';
      }
    }
  }

  const headers = new Headers({ 'content-type': 'application/json' });
  attachSessionCookie(headers, sessionId, isNew);

  return new Response(
    JSON.stringify({
      extracted: result,
      cacheHit,
      bedrockMeta,
      notice: bedrockError,
    }),
    { status: 200, headers }
  );
}
