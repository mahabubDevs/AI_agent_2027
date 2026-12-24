import { request } from '../../shared/api/client';

export const businessesApi = {
  update: (id: string, body: unknown) => request(`/admin/businesses/${id}`, 'PATCH', body),
  requestAccess: (businessId: string, reason: string) => request('/admin/access', 'POST', { businessId, reason }),
};
