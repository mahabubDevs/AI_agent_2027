export interface AccessRequest { _id: string; reason: string; status: 'pending' | 'approved' | 'denied' | 'revoked'; expiresAt: string | null; createdAt: string }
