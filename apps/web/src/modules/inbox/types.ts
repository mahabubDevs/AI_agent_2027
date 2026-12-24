export interface ConversationRow { _id: string; contact: string; via: string; mode: 'ai' | 'human'; threadId: string }
export interface Message { _id: string; direction: 'in' | 'out'; source: string; body: string; status: string; error: string | null; createdAt: string }
export interface Conversation { _id: string; contact: string; via: string; mode: 'ai' | 'human'; handoverReason: string | null; canReply: boolean; messages: Message[] }
