import { AsyncLocalStorage } from 'node:async_hooks';

const storage = new AsyncLocalStorage<string>();

/** Every query on tenant data made inside `work` is limited to this tenant. */
export const runInTenant = <T>(tenantId: unknown, work: () => Promise<T>): Promise<T> =>
  storage.run(String(tenantId), async () => await work());

export function currentTenant(): string {
  const tenantId = storage.getStore();
  if (!tenantId) throw new Error('Tenant data was accessed without a tenant context');
  return tenantId;
}
