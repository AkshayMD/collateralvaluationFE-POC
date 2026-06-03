/**
 * Alert Service
 * API calls for movement alerts
 */
import apiClient from './client';

/**
 * Get movement alerts
 */
export const getMovementAlerts = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);
  if (filters.assetType) params.append('assetType', filters.assetType);
  if (filters.alertType) params.append('alertType', filters.alertType);
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.offset) params.append('offset', filters.offset);

  const response = await apiClient.get(`/alerts/movement?${params.toString()}`);
  return response.data.data;
};

/**
 * Get asset alerts
 */
export const getAssetAlerts = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/alerts`);
  return response.data.data;
};

