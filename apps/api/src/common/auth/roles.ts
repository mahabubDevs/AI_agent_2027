export type Role = 'super_admin' | 'business_admin' | 'agent';
export interface AuthUser { id: string; role: Role; tenantId: string }
