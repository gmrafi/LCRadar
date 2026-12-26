import {
  BedrockRuntimeClient,
  ConverseCommand,
  type ContentBlock,
} from '@aws-sdk/client-bedrock-runtime';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';

export interface BedrockCallResult {
  text: string;
  modelId: string;
  region: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}

export function getTextBedrockConfig(): { region: string; modelId: string } {
  return {
    region:
      process.env.TEXT_BEDROCK_REGION ??
      process.env.BEDROCK_REGION ??
      process.env.AWS_REGION ??
      'us-east-1',
    modelId:
      process.env.TEXT_BEDROCK_MODEL_ID ??
      process.env.AI_TEXT_MODEL_ID ??
      'us.amazon.nova-micro-v1:0',
  };
}

export function getVisionBedrockConfig(): { region: string; modelId: string } {
  return {
    region:
      process.env.VISION_BEDROCK_REGION ??
      process.env.BEDROCK_REGION ??
      process.env.AWS_REGION ??
      'us-east-1',
    modelId:
      process.env.VISION_BEDROCK_MODEL_ID ??
      process.env.AI_VISION_MODEL_ID ??
      'us.amazon.nova-lite-v1:0',
  };
}

function buildClient(region: string): BedrockRuntimeClient {
  return new BedrockRuntimeClient({
    region,
    credentials: fromNodeProviderChain(),
  });
}

/**
 * Invokes Amazon Bedrock Converse API for text generation (e.g. SWIFT MT707 & CFO Brief).
 * Always passes explicit maxTokens to prevent silent quota reservation.
 */
export async function invokeBedrockText(params: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<BedrockCallResult> {
  const { region, modelId } = getTextBedrockConfig();
  const client = buildClient(region);
  const start = Date.now();

  const command = new ConverseCommand({
    modelId,
    system: [{ text: params.systemPrompt }],
    messages: [{ role: 'user', content: [{ text: params.userPrompt }] }],
    inferenceConfig: {
      maxTokens: params.maxTokens ?? 700,
      temperature: params.temperature ?? 0.1,
    },
  });

  const response = await client.send(command);
  const text =
    response.output?.message?.content
      ?.map((b) => ('text' in b ? b.text ?? '' : ''))
      .join('')
      .trim() ?? '';

  return {
    text,
    modelId,
    region,
    inputTokens: response.usage?.inputTokens ?? 0,
    outputTokens: response.usage?.outputTokens ?? 0,
    latencyMs: Date.now() - start,
  };
}

/**
 * Invokes Amazon Bedrock Converse API with multimodal document (PDF) or image support
 * using amazon.nova-lite-v1:0 for real Proforma Invoice / LC extraction.
 */
export async function invokeBedrockMultimodal(params: {
  systemPrompt: string;
  userPrompt: string;
  documentBytes?: Uint8Array;
  documentFormat?: 'pdf' | 'png' | 'jpeg';
  documentName?: string;
  maxTokens?: number;
}): Promise<BedrockCallResult> {
  const { region, modelId } = getVisionBedrockConfig();
  const client = buildClient(region);
  const start = Date.now();

  const content: ContentBlock[] = [];
  if (params.documentBytes && params.documentFormat) {
    if (params.documentFormat === 'pdf') {
      content.push({
        document: {
          format: 'pdf',
          name: (params.documentName ?? 'lc-document').replace(/[^a-zA-Z0-9-]/g, '-').slice(0, 48),
          source: { bytes: params.documentBytes },
        },
      });
    } else {
      content.push({
        image: {
          format: params.documentFormat,
          source: { bytes: params.documentBytes },
        },
      });
    }
  }
  content.push({ text: params.userPrompt });

  const command = new ConverseCommand({
    modelId,
    system: [{ text: params.systemPrompt }],
    messages: [{ role: 'user', content }],
    inferenceConfig: {
      maxTokens: params.maxTokens ?? 900,
      temperature: 0.0,
    },
  });

  const response = await client.send(command);
  const text =
    response.output?.message?.content
      ?.map((b) => ('text' in b ? b.text ?? '' : ''))
      .join('')
      .trim() ?? '';

  return {
    text,
    modelId,
    region,
    inputTokens: response.usage?.inputTokens ?? 0,
    outputTokens: response.usage?.outputTokens ?? 0,
    latencyMs: Date.now() - start,
  };
}
