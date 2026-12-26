export interface Learned { _id: string; question: string; answer: string; reused: number; updatedAt: string; outdated: boolean }
export interface Usage { totals: { aiReplies: number; cachedReplies: number; faqReplies: number } }
