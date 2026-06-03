/**
 * Status Service
 * API calls for status and lifecycle management
 */
import apiClient from './client';

/**
 * Get asset status
 */
export const getAssetStatus = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/status`);
  return response.data.data;
};

/**
 * Get due assets
 */
export const getDueAssets = async (assetType = null, limit = 10, offset = 0) => {
  const params = { limit, offset };
  if (assetType) params.assetType = assetType;
  const response = await apiClient.get('/assets/status/due', { params });
  return response.data.data;
};

/**
 * Get overdue assets
 */
export const getOverdueAssets = async (assetType = null, limit = 10, offset = 0) => {
  const params = { limit, offset };
  if (assetType) params.assetType = assetType;
  const response = await apiClient.get('/assets/status/overdue', { params });
  return response.data.data;
};

/**
 * Get assets by status
 */
export const getAssetsByStatus = async (status, assetType = null, limit = 10, offset = 0) => {
  const params: Record<string, unknown> = { status, limit, offset, view: 'list' };
  if (assetType) params.assetType = assetType;
  const response = await apiClient.get('/v2/assets/status/filter', { params });
  return response.data.data;
};

/**
 * Get status summary dashboard
 */
export const getStatusSummary = async () => {
  const response = await apiClient.get('/dashboard/status-summary');
  return response.data.data;
};

/**
 * Get released assets
 */
export const getReleasedAssets = async (limit = 100, offset = 0) => {
  const response = await apiClient.get('/assets/released', { params: { limit, offset } });
  return response.data.data;
};

/**
 * Bulk release assets
 */
export const bulkReleaseAssets = async (assetIds, releaseDate, releaseNotes) => {
  const response = await apiClient.post('/assets/release/bulk', {
    assetIds,
    releaseDate,
    releaseNotes,
  });
  return response.data.data;
};

