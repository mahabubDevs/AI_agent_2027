import { request } from '../../shared/api/client';
import type { Channel, CheckResult } from './types';

export const channelsApi = {
  connect: (body: unknown) => request<{ warning?: string }>('/channels', 'POST', body),
  update: (id: string, body: Partial<Pick<Channel, 'automation' | 'commentMode'>>) => request(`/channels/${id}`, 'PATCH', body),
  check: (id: string) => request<CheckResult[]>(`/channels/${id}/check`, 'POST'),
  setUpWebhook: (id: string, address: string) => request<CheckResult[]>(`/channels/${id}/webhook`, 'POST', { address }),
  startLogin: () => request<{ url: string }>('/facebook/start', 'POST'),
  connectFromLogin: (loginId: string, body: unknown) => request<{ warning?: string }>(`/facebook/logins/${loginId}/connect`, 'POST', body),
  disconnect: (id: string) => request(`/channels/${id}`, 'DELETE'),
};
