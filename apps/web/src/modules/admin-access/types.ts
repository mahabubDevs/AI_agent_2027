export interface AdminAccess { _id: string; business?: string; reason: string; status: string; open: boolean; expiresAt: string | null }
export interface PrivateDocument { _id: string; title: string; content: string }
