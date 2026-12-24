export interface ChatMessage { role: 'user' | 'assistant'; content: string }
export interface CompletionRequest {
  provider: string;
  model: string;
  apiKey: string;
  baseUrl?: string | null;
  temperature?: number | null;
  maxTokens: number;
  timeoutMs: number;
  system: string;
  messages: ChatMessage[];
}
export interface Completion { text: string; inputTokens: number; outputTokens: number }

export interface Provider {
  label: string;
  customBaseUrl: boolean;
  build(r: CompletionRequest): { url: string; headers: Record<string, string>; body: unknown };
  parse(json: any): { text: unknown; complete: boolean; inputTokens?: number; outputTokens?: number };
}
