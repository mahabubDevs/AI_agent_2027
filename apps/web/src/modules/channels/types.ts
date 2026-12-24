export interface MetaAppView { webhookPath: string; verifyToken: string; hasSecret: boolean }
export interface Channel {
  _id: string; type: 'facebook' | 'whatsapp'; externalId: string; name: string; automation: boolean; commentMode: 'off' | 'public' | 'private';
}
export interface CheckResult { ok: boolean; text: string }
