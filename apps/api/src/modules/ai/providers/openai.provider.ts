import { Provider } from './provider.types';

const chatCompletions = (label: string, base: string | null, maxTokensField: string): Provider => ({
  label,
  customBaseUrl: base === null,
  build: (r) => ({
    url: `${(base ?? r.baseUrl ?? '').replace(/\/+$/, '')}/chat/completions`,
    headers: { authorization: `Bearer ${r.apiKey}` },
    body: {
      model: r.model,
      messages: [{ role: 'system', content: r.system }, ...r.messages],
      [maxTokensField]: r.maxTokens,
      ...(r.temperature != null && { temperature: r.temperature }),
    },
  }),
  parse: (j) => ({
    text: j.choices?.[0]?.message?.content,
    complete: !['length', 'content_filter'].includes(j.choices?.[0]?.finish_reason),
    inputTokens: j.usage?.prompt_tokens,
    outputTokens: j.usage?.completion_tokens,
  }),
});

export const openai = chatCompletions('OpenAI', 'https://api.openai.com/v1', 'max_completion_tokens');
export const openaiCompatible = chatCompletions('OpenAI-compatible API', null, 'max_tokens');
