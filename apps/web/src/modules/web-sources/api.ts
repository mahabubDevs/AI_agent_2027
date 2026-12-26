import { request } from '../../shared/api/client';

export const webSourcesApi = {
  addWebsite: (address: string) => request('/web-sources/website', 'POST', { address }),
  addPage: (channelId: string) => request('/web-sources/page', 'POST', { channelId }),
  readAgain: (id: string) => request(`/web-sources/${id}/read`, 'POST'),
  remove: (id: string) => request(`/web-sources/${id}`, 'DELETE'),
};
