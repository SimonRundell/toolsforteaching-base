/**
 * Hook for fetching the public apps list from the API.
 * @license CC BY-NC-SA 4.0
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import client from '../api/client';

/**
 * @param {Object} [params] Optional query params forwarded to GET /apps.php
 *   (e.g. { category, q, page, per_page }). Omit page/per_page to fetch
 *   every matching row in one response.
 * @returns {{ apps: Array, total: number, loading: boolean, error: string|null, reload: Function }}
 */
export function useApps(params = {}) {
  const [apps,    setApps]    = useState([]);
  const [total,   setTotal]   = useState(0);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // Guards against out-of-order responses: params can now change in quick
  // succession (chip toggles, debounced search, pagination), so a slower
  // older request must not be allowed to overwrite a newer one's result.
  const requestId = useRef(0);

  const paramsKey = JSON.stringify(params);

  const load = useCallback(async () => {
    const myId = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const { data, headers } = await client.get('/apps.php', { params });
      if (myId !== requestId.current) return; // superseded by a newer call
      const list = Array.isArray(data) ? data : [];
      setApps(list);
      const totalHeader = headers?.['x-total-count'];
      setTotal(totalHeader !== undefined ? parseInt(totalHeader, 10) : list.length);
    } catch (err) {
      if (myId !== requestId.current) return;
      setError(err.response?.data?.error ?? 'Failed to load tools');
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  useEffect(() => { load(); }, [load]);

  return { apps, total, loading, error, reload: load };
}
