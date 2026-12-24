export interface Counters {
  received: number; aiReplies: number; cachedReplies: number; faqReplies: number; humanReplies: number; failed: number; handovers: number;
  apiRequests: number; inputTokens: number; outputTokens: number; estimatedCost: number; uniqueContacts: number; newContacts: number;
  returningContacts: number; interested: number; productInquiries: number; priceInquiries: number; orderIntents: number; abandonedInquiries: number;
}
export interface UsageReport {
  totals: Counters & { averageAiMs: number };
  byChannel: Record<string, number>;
  days: (Counters & { day: string })[];
}
