export interface Plan {
  _id: string; name: string; priceMonthly: number; currency: string; maxChannels: number; maxRepliesPerMonth: number;
  allowedProviders: string[]; allowedModels: string[]; active: boolean;
}
export interface BillingOverview {
  status: 'trial' | 'paid' | 'inactive'; trialEndsAt: string | null; active: boolean; plan: Plan | null; repliesThisMonth: number;
  plans: Plan[]; requests: { _id: string; planId: string; method: string; reference: string; status: string; createdAt: string }[];
}
