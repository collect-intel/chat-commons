import { getConfig } from "../config";
import {
  dispatchMakeApiCall as dispatch,
  dispatchStreamApiCall,
} from "./llm-clients/client-dispatcher";
import {
  LLMApiCallResult as ModelResponse,
  LLMApiCallOptions,
  StreamChunk,
} from "./llm-clients/types";
import { ConversationMessage } from "../types/shared";
import pRetry from "p-retry";

// Constants
export const DEFAULT_TEMPERATURE = 0;

// A simple in-memory cache for demonstration purposes.
const llmCache = new Map<string, string>();

function generateCacheKey(payload: any): string {
  return JSON.stringify(payload);
}

export interface GetModelResponseParams {
    modelId: string;
    prompt?: string;
    systemPrompt?: string;
    messages?: ConversationMessage[];
    temperature?: number;
    maxTokens?: number;
    useCache?: boolean;
    timeout?: number;
    retries?: number;
}

export type StreamModelResponseParams = Omit<GetModelResponseParams, 'useCache' | 'retries'>;

// Legacy alias for backward compatibility
export type GetModelResponseOptions = GetModelResponseParams;

export async function getModelResponse(params: GetModelResponseParams): Promise<string> {
    const {
        modelId,
        prompt,
        messages,
        systemPrompt,
        temperature = 0,
        maxTokens,
        useCache = true,
        timeout,
        retries,
    } = params;
    const { logger } = getConfig();

    // Convert prompt to messages format if needed
    let finalMessages: ConversationMessage[] | undefined = messages;
    if (prompt && !messages) {
        finalMessages = [{ role: 'user', content: prompt }];
    }

    const cacheKeyPayload = {
        modelId,
        prompt,
        messages: finalMessages,
        systemPrompt,
        temperature,
        maxTokens,
    };
    const cacheKey = generateCacheKey(cacheKeyPayload);

    if (useCache) {
        const cachedResponse = llmCache.get(cacheKey);
        if (cachedResponse) {
            logger.info(`[LLM Service] Cache HIT for ${modelId}.`);
            return cachedResponse;
        }
    }

    logger.info(`[LLM Service] Cache MISS for ${modelId}. Calling API...`);

    const requestPayload: LLMApiCallOptions = {
        modelId,
        messages: finalMessages?.map(m => ({ role: m.role, content: m.content ?? '' })),
        systemPrompt,
        temperature,
        maxTokens,
        ...(typeof timeout === 'number' && isFinite(timeout) ? { timeout } : {}),
    };

    const apiCall = async () => {
        const response: ModelResponse = await dispatch(requestPayload);

        // Treat any missing or empty response as an error for resilience.
        if (response.error || !response.responseText || response.responseText.trim() === '') {
            throw new Error(response.error || 'Empty response from model');
        }
        return response.responseText;
    };

    try {
        const responseContent = await pRetry(apiCall, {
            retries: (typeof retries === 'number' && retries >= 0) ? retries : 1,
            onFailedAttempt: (error: any) => {
                logger.warn(`[LLM Service] API call failed. Attempt ${error.attemptNumber}. Retries left: ${error.retriesLeft}.`);
                logger.warn(`[LLM Service] Error: ${error.message}`);
            },
        });
        
        if (useCache) {
            llmCache.set(cacheKey, responseContent);
            logger.info(`[LLM Service] Cached response for ${modelId}.`);
        }
        
        return responseContent;
    } catch (error: any) {
        logger.error(`[LLM Service] API call failed after all retries for model ${modelId}. Error: ${error.message}`);
        throw error; // Re-throw the final error
    }
}

export async function* streamModelResponse(
  params: Omit<GetModelResponseParams, "useCache" | "retries">
): AsyncGenerator<StreamChunk, void, undefined> {
  const { messages, modelId, systemPrompt, temperature, maxTokens, timeout } =
    params;
  const { logger } = getConfig();

  const finalMessages: ConversationMessage[] | undefined = messages;

  const requestPayload: LLMApiCallOptions = {
      modelId,
      messages: finalMessages?.map(m => ({ role: m.role, content: m.content ?? '' })),
      systemPrompt,
      temperature,
      maxTokens,
      stream: true,
      ...(typeof timeout === 'number' && isFinite(timeout) ? { timeout } : {}),
  };

  logger.info(`[LLM Service] Starting stream for ${modelId}...`);
  
  try {
    const stream = dispatchStreamApiCall(requestPayload);
    for await (const chunk of stream) {
      yield chunk;
    }
  } catch (err: any) {
    const errorMsg = err.message || 'An unknown error occurred during the stream.';
    logger.error(`[llm-service] failed to stream response: ${errorMsg}`);
    yield { type: 'error', error: `Sorry, there was a problem communicating with the model. Please try again.\n\nDetails: ${errorMsg}` };
  }
} 