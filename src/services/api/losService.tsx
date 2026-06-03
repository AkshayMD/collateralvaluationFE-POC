/**
 * LOS Service
 * API calls for LOS uploads and discrepancy reports
 */
import apiClient from './client';

/**
 * Upload LOS snapshot file
 */
export const uploadLosFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post('/los/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data.data;
};

/**
 * Get upload history
 */
export const getUploadHistory = async (filters = {}) => {
  const params = {
    limit: filters.limit ?? 10,
    offset: filters.offset ?? 0,
  };
  if (filters.startDate) params.startDate = filters.startDate;
  if (filters.endDate) params.endDate = filters.endDate;

  const response = await apiClient.get('/los/uploads', { params });
  return response.data.data;
};

/**
 * Get upload details
 */
export const getUploadDetails = async (uploadId) => {
  const response = await apiClient.get(`/los/uploads/${uploadId}`);
  return response.data.data;
};

/**
 * Get upload validation errors
 */
export const getUploadErrors = async (uploadId) => {
  const response = await apiClient.get(`/los/uploads/${uploadId}/errors`);
  return response.data.data;
};

/**
 * Generate discrepancy report
 */
export const generateDiscrepancyReport = async (uploadId, filters = {}) => {
  const response = await apiClient.post('/los/discrepancy-report', {
    uploadId,
    filters,
  });
  return response.data.data;
};

/**
 * Get discrepancy report
 */
export const getDiscrepancyReport = async (reportId, filters = {}) => {
  const params = new URLSearchParams();
  if (filters.discrepancyType) params.append('discrepancyType', filters.discrepancyType);
  if (filters.assetType) params.append('assetType', filters.assetType);
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.offset) params.append('offset', filters.offset);

  const response = await apiClient.get(`/los/discrepancy-report/${reportId}?${params.toString()}`);
  return response.data.data;
};

/**
 * Export discrepancy report
 */
export const exportDiscrepancyReport = async (reportId, discrepancyType = null) => {
  const params = discrepancyType ? `?discrepancyType=${discrepancyType}` : '';
  const response = await apiClient.get(`/los/discrepancy-report/${reportId}/export${params}`, {
    responseType: 'blob',
  });

  // Format date as YYYY-MM-DD_HH-MM-SS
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
  link.setAttribute('download', `Discrepancy Report - ${dateTime}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Get report history
 */
export const getReportHistory = async (limit = 100, offset = 0) => {
  const response = await apiClient.get(`/los/discrepancy-reports?limit=${limit}&offset=${offset}`);
  return response.data.data;
};

