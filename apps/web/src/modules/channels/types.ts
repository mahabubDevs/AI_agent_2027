export interface MetaAppView { webhookPath: string; verifyToken: string; hasSecret: boolean }
export interface Channel {
  _id: string; type: 'facebook' | 'whatsapp'; externalId: string; name: string; automation: boolean; viaPlatform: boolean; commentMode: 'off' | 'public' | 'private';
  lastCommentMode?: 'public' | 'private';
}
export interface CheckResult { ok: boolean; text: string }
export interface LoginChoices { error: string | null; pages: { id: string; name: string }[] }
