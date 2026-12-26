export interface Learned { _id: string; question: string; answer: string; reused: number; updatedAt: string; status: 'used' | 'outdated' | 'suggested' }
export interface Usage { totals: { aiReplies: number; cachedReplies: number; faqReplies: number } }
