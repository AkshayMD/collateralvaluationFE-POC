/**
 * Workflow Mappings Service
 * API calls for Admin workflow mapping configuration
 */
import apiClient from './client';

export const getWorkflowEntityTypes = async () => {
  const response = await apiClient.get('/admin/workflow-config/entity-types');
  return response.data.data;
};

export const getWorkflowMappings = async (filters = {}) => {
  const params = {};
  if (filters.entityType) params.entityType = filters.entityType;
  if (filters.actionType) params.actionType = filters.actionType;
  if (filters.isActive !== '' && filters.isActive !== null && filters.isActive !== undefined) {
    params.isActive = String(filters.isActive);
  }

  const response = await apiClient.get('/admin/workflow-config/mappings', { params });
  return response.data.data;
};

export const upsertWorkflowMapping = async (payload) => {
  const response = await apiClient.post('/admin/workflow-config/mappings', payload);
  return response.data.data;
};

export const updateWorkflowMappingStatus = async (id, isActive) => {
  const response = await apiClient.patch(`/admin/workflow-config/mappings/${id}/status`, { isActive });
  return response.data.data;
};

export const deleteWorkflowMapping = async (id) => {
  const response = await apiClient.delete(`/admin/workflow-config/mappings/${id}`);
  return response.data;
};

export const checkWorkflowMappingExists = async (entityType, actionType) => {
  const response = await apiClient.get('/admin/workflow-config/mappings/exists', {
    params: { entityType, actionType },
  });
  return response.data.data;
};

export const getWorkflowTemplates = async () => {
  const response = await apiClient.get('/admin/workflow-config/workflow-templates');
  return response.data.data;
};

export const searchChangeRequests = async (
  filters = {},
  options = { page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' },
) => {
  const params = {
    page: options.page ?? 1,
    limit: options.limit ?? 20,
    sortBy: options.sortBy ?? 'createdAt',
    sortOrder: options.sortOrder ?? 'desc',
  };
  const response = await apiClient.post('/admin/workflow-config/change-requests/search', filters, { params });
  return response.data.data;
};
