import { request } from '../../shared/api/client';

export const learnedApi = {
  approve: (id: string, faq: { question: string; answer: string }) => request(`/learned-answers/${id}/approve`, 'POST', faq),
  block: (id: string) => request(`/learned-answers/${id}/block`, 'POST'),
};
