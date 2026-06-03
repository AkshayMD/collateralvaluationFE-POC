/**
 * Email Template Service
 * API calls for email template management
 */
import apiClient from './client';

/**
 * Get all email templates
 */
export const getAllTemplates = async (activeOnly = false) => {
  const response = await apiClient.get('/config/email/templates', {
    params: { activeOnly },
  });
  return response.data.data;
};

/**
 * Get template by type
 */
export const getTemplateByType = async (templateType) => {
  const response = await apiClient.get(`/config/email/templates/${templateType}`);
  return response.data.data;
};

/**
 * Create new template
 */
export const createTemplate = async (templateData) => {
  const response = await apiClient.post('/config/email/templates', templateData);
  return response.data.data;
};

/**
 * Update template
 */
export const updateTemplate = async (templateType, updates) => {
  const response = await apiClient.patch(`/config/email/templates/${templateType}`, updates);
  return response.data.data;
};

/**
 * Delete template (soft delete)
 */
export const deleteTemplate = async (templateType) => {
  const response = await apiClient.delete(`/config/email/templates/${templateType}`);
  return response.data.data;
};

/**
 * Preview template with sample data
 */
export const previewTemplate = async (templateType, sampleData = {}) => {
  const response = await apiClient.post(`/config/email/templates/${templateType}/preview`, {
    sampleData,
  });
  return response.data.data;
};

