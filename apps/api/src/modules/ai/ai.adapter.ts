/** Unified AI Provider Adapter: the only code that talks to an AI provider. */
import { env } from '../../core/config/env';
import { BlockedUrlError, HttpResult, postJson } from '../../core/security/safe-request';
import { providers } from './providers';
import { Completion, CompletionRequest, Provider } from './providers/provider.types';

export type ErrorCode = 'invalid_key' | 'quota' | 'rate_limited' | 'bad_request' | 'busy' | 'unavailable' | 'timeout' | 'bad_response' | 'blocked_url';

// Fixed texts: a provider's own error body may echo the key, so it is never passed on.
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  invalid_key: 'The AI provider rejected the API key.',
  quota: 'The AI provider account has no quota or credit left.',
  rate_limited: 'The AI provider is rate limiting requests.',
  bad_request: 'The AI provider rejected the request. Check the model name and settings.',
  busy: 'The AI provider is overloaded or has a temporary fault. Try again in a minute, or use another model.',
  unavailable: 'The AI provider could not be reached.',
  timeout: 'The AI provider took too long to answer.',
  bad_response: 'The AI provider returned no usable answer.',
  blocked_url: 'The base URL must be a public HTTPS address.',
};

export class ProviderError extends Error {
  constructor(readonly code: ErrorCode) { super(ERROR_MESSAGES[code]); }
  get retryable() { return this.code === 'rate_limited' || this.code === 'busy' || this.code === 'unavailable' || this.code === 'timeout'; }
}

function classify({ status, body }: HttpResult): ErrorCode {
  // Google words a full minute like an empty account; only the former passes by itself.
  if (status === 429 && /PerMinute/i.test(body) && !/PerDay/i.test(body)) return 'rate_limited';
  if (/insufficient_quota|credit balance|billing/i.test(body)) return 'quota';
  if (status === 401 || status === 403 || /API_KEY_INVALID/.test(body)) return 'invalid_key';
  if (status === 402) return 'quota';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'busy';
  return 'bad_request';
}

export async function complete(request: CompletionRequest): Promise<Completion> {
  const provider = Object.hasOwn(providers, request.provider) ? providers[request.provider] : undefined;
  if (!provider) throw new ProviderError('bad_request');
  const { url, headers, body } = provider.build(request);
  let response: HttpResult;
  try {
    response = await postJson(url, {
      headers, body, timeoutMs: request.timeoutMs,
      allowPrivate: provider.customBaseUrl && env.allowPrivateProviderUrls,
    });
  } catch (error: any) {
    if (error instanceof BlockedUrlError) throw new ProviderError('blocked_url');
    console.warn(`AI ${request.provider}/${request.model}: no response (${error?.code ?? error?.name})`);
    throw new ProviderError(error?.name === 'AbortError' || error?.name === 'TimeoutError' ? 'timeout' : 'unavailable');
  }
  if (response.status < 200 || response.status >= 300) {
    // Status only: the body may echo the key.
    console.warn(`AI ${request.provider}/${request.model}: HTTP ${response.status}`);
    throw new ProviderError(classify(response));
  }
  let parsed: ReturnType<Provider['parse']>;
  try {
    parsed = provider.parse(JSON.parse(response.body));
  } catch {
    throw new ProviderError('bad_response');
  }
  // A cut-off or refused answer is not sent to a customer.
  if (!parsed.complete || typeof parsed.text !== 'string' || !parsed.text.trim()) throw new ProviderError('bad_response');
  return { text: parsed.text.trim(), inputTokens: parsed.inputTokens ?? 0, outputTokens: parsed.outputTokens ?? 0 };
}
