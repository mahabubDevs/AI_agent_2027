import { session } from './session';

export async function request<T = void>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const isFile = body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(!isFile && { 'content-type': 'application/json' }),
      ...(session.token && { authorization: `Bearer ${session.token}` }),
    },
    body: isFile ? body : body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (response.status === 401 && session.token) session.end();
  if (!response.ok) throw new Error([data?.message].flat().filter(Boolean).join(', ') || `Request failed (${response.status})`);
  return data as T;
}
