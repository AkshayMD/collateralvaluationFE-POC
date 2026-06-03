/**
 * Email Service
 * API calls for email configuration and notifications
 */
import apiClient from './client';

/**
 * Get email configuration
 */
export const getEmailConfig = async () => {
  const response = await apiClient.get('/config/email');
  return response.data.data;
};

/**
 * Update email configuration
 */
export const updateEmailConfig = async (updates) => {
  const response = await apiClient.patch('/config/email', updates);
  return response.data.data;
};

/**
 * Update recipients for asset type
 */
export const updateRecipientsForAssetType = async (assetType, recipients) => {
  // URL encode the asset type to handle special characters like "/" in "Inventory/Stock"
  const encodedAssetType = encodeURIComponent(assetType);
  const response = await apiClient.patch(`/config/email/recipients/${encodedAssetType}`, { recipients });
  return response.data.data;
};

/**
 * Test email configuration
 */
export const testEmailConfig = async (testRecipient) => {
  const response = await apiClient.post('/config/email/test', { testRecipient });
  return response.data.data;
};

/**
 * Get email notifications
 */
export const getEmailNotifications = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.startDate) params.append('startDate', filters.startDate);
  if (filters.endDate) params.append('endDate', filters.endDate);
  if (filters.status) params.append('status', filters.status);
  if (filters.notificationType) params.append('notificationType', filters.notificationType);
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.offset) params.append('offset', filters.offset);

  const response = await apiClient.get(`/notifications/emails?${params.toString()}`);
  return response.data.data;
};

/**
 * Get asset notifications
 */
export const getAssetNotifications = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/notifications`);
  return response.data.data;
};

/**
 * Retry failed email
 */
export const retryFailedEmail = async (emailId) => {
  const response = await apiClient.post(`/notifications/emails/${emailId}/retry`);
  return response.data.data;
};

