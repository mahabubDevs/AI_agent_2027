export interface AiSettings {
  provider: string; model: string; baseUrl: string | null; temperature: number | null; maxTokens: number; timeoutMs: number; dailyLimit: number;
}
export interface AiSettingsView {
  providers: { id: string; label: string; customBaseUrl: boolean }[];
  settings: AiSettings | null;
  maskedKey: string | null;
}
