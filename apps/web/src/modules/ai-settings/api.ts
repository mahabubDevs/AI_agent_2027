import { request } from '../../shared/api/client';

export const aiApi = {
  save: (body: unknown) => request('/ai-settings', 'PUT', body),
  test: () => request<{ ok: boolean; message: string }>('/ai-settings/test', 'POST'),
  deleteKey: () => request('/ai-settings/key', 'DELETE'),
};
