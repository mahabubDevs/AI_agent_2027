import { request } from '../../shared/api/client';

export const inboxApi = {
  setMode: (id: string, mode: 'takeover' | 'handback') => request(`/conversations/${id}/${mode}`, 'POST'),
  reply: (id: string, text: string) => request(`/conversations/${id}/reply`, 'POST', { text }),
};
