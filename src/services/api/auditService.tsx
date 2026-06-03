/**
 * Audit Service
 * API calls for audit log queries
 */
import apiClient from './client';

/**
 * Search audit logs
 */
export const searchAuditLogs = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);
  if (filters.category) params.append('category', filters.category);
  if (filters.eventType) params.append('eventType', filters.eventType);
  if (filters.entityType) params.append('entityType', filters.entityType);
  if (filters.entityId) params.append('entityId', filters.entityId);
  if (filters.actorEmail) params.append('actorEmail', filters.actorEmail);
  if (filters.searchText) params.append('searchText', filters.searchText);
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.offset) params.append('offset', filters.offset);

  const response = await apiClient.get(`/audit/logs?${params.toString()}`);
  return response.data.data;
};

/**
 * Get entity audit trail
 */
export const getEntityAuditTrail = async (entityType, entityId) => {
  const response = await apiClient.get(`/audit/entity/${entityType}/${entityId}`);
  return response.data.data;
};

/**
 * Get user activity log
 */
export const getUserActivityLog = async (userEmail, filters = {}) => {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);
  if (filters.eventType) params.append('eventType', filters.eventType);
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.offset) params.append('offset', filters.offset);

  const response = await apiClient.get(`/audit/user/${userEmail}?${params.toString()}`);
  return response.data.data;
};

/**
 * Get audit statistics
 */
export const getAuditStatistics = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);

  const response = await apiClient.get(`/audit/stats?${params.toString()}`);
  return response.data.data;
};

/**
 * Export audit logs
 */
export const exportAuditLogs = async (filters = {}) => {
  const response = await apiClient.post('/audit/export', filters, {
    responseType: 'blob',
  });

  // Format date as YYYY-MM-DD_HH:MM:SS
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const dateTime = `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;

  // Create download link
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `audit-logs-${dateTime}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

