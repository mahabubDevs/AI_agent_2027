import { Provider } from './provider.types';

export const gemini: Provider = {
  label: 'Google Gemini',
  customBaseUrl: false,
  build: (r) => ({
    url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(r.model)}:generateContent`,
    headers: { 'x-goog-api-key': r.apiKey },
    body: {
      systemInstruction: { parts: [{ text: r.system }] },
      contents: r.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: r.maxTokens, ...(r.temperature != null && { temperature: r.temperature }) },
    },
  }),
  parse: (j) => ({
    text: j.candidates?.[0]?.content?.parts?.filter((p: any) => !p.thought).map((p: any) => p.text ?? '').join(''),
    complete: j.candidates?.[0]?.finishReason === 'STOP',
    inputTokens: j.usageMetadata?.promptTokenCount,
    // Thinking is billed as output too.
    outputTokens: (j.usageMetadata?.candidatesTokenCount ?? 0) + (j.usageMetadata?.thoughtsTokenCount ?? 0),
  }),
};
