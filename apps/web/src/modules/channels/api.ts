import { request } from '../../shared/api/client';
import type { CheckResult } from './types';

export const channelsApi = {
  connect: (body: unknown) => request<{ warning?: string }>('/channels', 'POST', body),
  check: (id: string) => request<CheckResult[]>(`/channels/${id}/check`, 'POST'),
  setUpWebhook: (id: string, address: string) => request<CheckResult[]>(`/channels/${id}/webhook`, 'POST', { address }),
  startLogin: () => request<{ url: string }>('/facebook/start', 'POST'),
  connectFromLogin: (loginId: string, body: unknown) => request<{ warning?: string }>(`/facebook/logins/${loginId}/connect`, 'POST', body),
  disconnect: (id: string) => request(`/channels/${id}`, 'DELETE'),
};
