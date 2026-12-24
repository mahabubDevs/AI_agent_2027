import { Provider } from './provider.types';

export const anthropic: Provider = {
  label: 'Anthropic Claude',
  customBaseUrl: false,
  build: (r) => ({
    url: 'https://api.anthropic.com/v1/messages',
    headers: { 'x-api-key': r.apiKey, 'anthropic-version': '2023-06-01' },
    body: {
      model: r.model, system: r.system, messages: r.messages, max_tokens: r.maxTokens,
      ...(r.temperature != null && { temperature: r.temperature }),
    },
  }),
  parse: (j) => ({
    text: j.content?.filter((b: any) => b.type === 'text').map((b: any) => b.text).join(''),
    complete: j.stop_reason === 'end_turn' || j.stop_reason === 'stop_sequence',
    inputTokens: j.usage?.input_tokens,
    outputTokens: j.usage?.output_tokens,
  }),
};
