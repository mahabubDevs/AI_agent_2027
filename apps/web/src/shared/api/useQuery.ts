import { useCallback, useEffect, useState } from 'react';
import { request } from './client';

/** Loads a path, optionally refreshing while the page is open. */
export function useQuery<T>(path: string, refreshMs = 0) {
  const [state, setState] = useState<{ path: string; data: T | null; error: string }>({ path, data: null, error: '' });
  const reload = useCallback(() => {
    request<T>(path).then(
      (data) => setState({ path, data, error: '' }),
      (e: Error) => setState((old) => ({ ...old, path, error: e.message })),
    );
  }, [path]);
  useEffect(() => {
    reload();
    if (!refreshMs) return;
    const timer = setInterval(reload, refreshMs);
    return () => clearInterval(timer);
  }, [reload, refreshMs]);
  const current = state.path === path;
  return { data: current ? state.data : null, error: current ? state.error : '', reload };
}
