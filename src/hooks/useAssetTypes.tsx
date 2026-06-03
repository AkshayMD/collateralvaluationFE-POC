/**
 * useAssetTypes
 * Fetches asset types from config API for dropdowns/filters. Use this instead of hardcoded lists.
 */
import { useState, useEffect } from 'react';
import { getAllAssetTypeConfigs } from '../services/api/configService';

/**
 * @param {Object} options
 * @param {boolean} [options.activeOnly=true] - If true, only return configs where active === true
 * @returns {{ assetTypes: string[], loading: boolean, error: string | null }}
 */
export function useAssetTypes({ activeOnly = true } = {}) {
  const [assetTypes, setAssetTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const configs = await getAllAssetTypeConfigs();
        if (cancelled) return;
        const filtered = activeOnly
          ? configs.filter((c) => c.active)
          : configs;
        const types = filtered
          .map((c) => c.asset_type)
          .filter(Boolean)
          .sort();
        setAssetTypes(types);
      } catch (err) {
        if (!cancelled) {
          console.error('Error loading asset types:', err);
          setError(err.response?.data?.message || 'Failed to load asset types');
          setAssetTypes([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [activeOnly]);

  return { assetTypes, loading, error };
}
