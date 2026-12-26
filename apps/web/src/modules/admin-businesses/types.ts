export interface Business {
  _id: string; name: string; industry: string; status: 'active' | 'suspended'; billingStatus: 'trial' | 'paid' | 'inactive';
  planId: string | null; validUntil: string | null; provider: string | null; model: string | null; channels: number; createdAt: string;
}
