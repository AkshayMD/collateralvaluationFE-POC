/**
 * Task Service
 * API calls for task/approval operations
 * Uses workflowApiClient since these are workflow API endpoints
 */
import workflowApiClient from './workflowApiClient';

const normalizeFlatTask = (task) => {
  if (!task || typeof task !== 'object') return task;

  return {
    ...task,
    stepInstance: task.stepInstance || {
      stepId: task.stepInstance_stepId || null,
      stepName: task.stepInstance_stepName || null,
      stepOrder: task.stepInstance_stepOrder ?? null,
    },
    workflowInstance: task.workflowInstance || {
      workflowInstanceId: task.workflowInstance_workflowInstanceId || null,
      workflowId: task.workflowInstance_workflowId || null,
      workflowName: task.workflowInstance_workflowName || null,
      workflowStatus: task.workflowInstance_workflowStatus || null,
    },
    workItem: task.workItem || {
      workItemId: task.workItem_workItemId || null,
      type: task.workItem_type || null,
      currentVersion: task.workItem_currentVersion ?? null,
      workItemStatus: task.workItem_workItemStatus || null,
    },
  };
};

/**
 * Search tasks for an approver
 * @param {Object} params - Search parameters
 * @param {string} params.approverId - Approver ID
 * @param {string} params.status - Task status (PENDING, APPROVED, REJECTED)
 * @param {string} params.search - Search text
 * @param {number} params.startTime - Start time timestamp
 * @param {number} params.endTime - End time timestamp
 * @param {string} params.timeCheckIn - Time field to check (createdAt, dueAt)
 * @param {number} params.page - Page number (0-based)
 * @param {number} params.size - Page size
 * @returns {Promise<Object>} Paginated task response
 */
export const searchTasks = async (params) => {
  // Build query parameters for pagination (page and size)
  const queryParams = new URLSearchParams();
  if (params.page !== undefined) {
    queryParams.append('page', params.page);
  }
  if (params.size !== undefined) {
    queryParams.append('size', params.size);
  }
  queryParams.append('sortBy', params.sortBy || 'createdAt');
  queryParams.append('sortDirection', params.sortDirection || 'DESC');

  // Build request body with search criteria
  const requestBody: Record<string, unknown> = {};
  if (params.approverId) {
    requestBody.approverId = params.approverId;
  }
  if (params.status) {
    requestBody.status = params.status;
  }
  if (params.search) {
    requestBody.search = params.search;
  }
  if (params.startTime) {
    requestBody.startTime = params.startTime;
  }
  if (params.endTime) {
    requestBody.endTime = params.endTime;
  }
  if (params.timeCheckIn) {
    requestBody.timeCheckIn = params.timeCheckIn;
  }

  const queryString = queryParams.toString();
  const url = `/tasks/search/flat${queryString ? `?${queryString}` : ''}`;
  const response = await workflowApiClient.post(url, requestBody);
  return {
    ...response.data,
    content: Array.isArray(response.data?.content)
      ? response.data.content.map(normalizeFlatTask)
      : [],
  };
};

/**
 * Approve or reject a task
 * @param {string} taskId - Task ID
 * @param {Object} actionData - Action data
 * @param {string} actionData.comments - Comments/notes
 * @param {string} actionData.decisionType - Decision type (APPROVED or REJECTED)
 * @returns {Promise<Object>} Response data
 */
export const taskAction = async (taskId, actionData) => {
  const response = await workflowApiClient.post(`/tasks/${taskId}/actions`, actionData);
  return response.data;
};

/**
 * Fetch comments for a task
 * @param {string} taskId - Task ID
 * @param {Object} pagination - Pagination config
 * @param {number} pagination.page - Page number
 * @param {number} pagination.size - Page size
 * @returns {Promise<Object>} Paginated comments response
 */
export const getTaskComments = async (taskId, pagination: { page?: number; size?: number } = {}) => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', String(pagination.page ?? 0));
  queryParams.append('size', String(pagination.size ?? 10));

  const response = await workflowApiClient.get(`/tasks/${taskId}/comments?${queryParams.toString()}`);
  return response.data;
};

/**
 * Fetch decisions for a task
 * @param {string} taskId - Task ID
 * @param {Object} pagination - Pagination config
 * @param {number} pagination.page - Page number
 * @param {number} pagination.size - Page size
 * @returns {Promise<Object>} Paginated decisions response
 */
export const getTaskDecisions = async (taskId, pagination: { page?: number; size?: number } = {}) => {
  const queryParams = new URLSearchParams();
  queryParams.append('page', String(pagination.page ?? 0));
  queryParams.append('size', String(pagination.size ?? 10));

  const response = await workflowApiClient.get(`/tasks/${taskId}/decisions?${queryParams.toString()}`);
  return response.data;
};
