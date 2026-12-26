import { request } from '../../shared/api/client';
import type { Channel } from '../channels/types';

export const autoReplyApi = {
  setAll: (on: boolean) => request('/business/auto-reply', 'PUT', { on }),
  update: (id: string, body: Partial<Pick<Channel, 'automation' | 'commentMode'>>) => request(`/channels/${id}`, 'PATCH', body),
};
