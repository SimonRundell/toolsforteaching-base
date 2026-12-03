/**
 * Hook for fetching the managed category taxonomy from the API.
 * @license CC BY-NC-SA 4.0
 */
import { useState, useEffect } from 'react';
import client from '../api/client';

/**
 * @returns {{ categories: Array, setCategories: Function, loading: boolean, error: string|null, reload: Function }}
 */
export function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await client.get('/categories.php');
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return { categories, setCategories, loading, error, reload: load };
}
