export interface PlatformDashboard {
  today: { totalBusinesses: number; activeToday: number; replies: number; uniqueCustomers: number; facebookPages: number; whatsappNumbers: number };
  businesses: Record<string, number>;
  growth: { conversionRate: number | null; churnRate: number | null };
  registrations: { byDay: Record<string, number>; byWeek: Record<string, number>; byMonth: Record<string, number> };
  byIndustry: Record<string, number>;
  byChannel: Record<string, number>;
  days: { day: string; aiReplies: number; cachedReplies: number; faqReplies: number }[];
}
