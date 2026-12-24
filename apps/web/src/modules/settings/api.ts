import { request } from '../../shared/api/client';

export const settingsApi = {
  saveProfile: (body: unknown) => request('/business/profile', 'PUT', body),
  deleteBusiness: (password: string) => request('/business/delete', 'POST', { password }),
  async download() {
    const data = await request<unknown>('/business/export');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'business-data.json' }).click();
    URL.revokeObjectURL(url);
  },
};
