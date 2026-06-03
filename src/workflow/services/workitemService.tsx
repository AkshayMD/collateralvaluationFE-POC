/**
 * Workitem Service
 * API calls for workitem operations
 */
import workflowApiClient from './workflowApiClient';

/**
 * Submit a workitem to start a workflow
 * @param {Object} payload - Workitem payload
 * @param {string} payload.type - Workitem type (asset type name)
 * @param {string} payload.contentRef - Content reference URL
 * @param {Object} payload.variables - Workflow variables
 * @param {boolean} payload.startWorkflow - Whether to start the workflow
 * @param {string} payload.workflowDefId - Workflow definition ID
 * @returns {Promise<Object>} Response data
 */
export const submitWorkitem = async (payload) => {
  const response = await workflowApiClient.post('/work-items/submit', payload);
  return response.data;
};

/**
 * Get workflow progress for a workitem
 * @param {string} workItemId - Work item ID
 * @returns {Promise<Object>} Response data with workflow progress
 */
export const getWorkflowProgress = async (workItemId) => {
  const response = await workflowApiClient.get(`/work-items/${workItemId}/workflow-progress`);
  return response.data;
};

export type WorkflowDefinitionSummary = {
  workflowId: string;
  name: string;
  version: number;
  status: string;
  steps: number;
};

export type WorkflowSummariesPage = {
  content: WorkflowDefinitionSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

/**
 * Paginated workflow definition summaries (search + sort + page).
 * GET /workflow-definitions/summaries
 */
export const listWorkflowDefinitionSummaries = async (params: {
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}): Promise<WorkflowSummariesPage> => {
  const { search = '', page = 0, size = 10, sort = 'name,asc' } = params;
  const response = await workflowApiClient.get('/workflow-definitions/summaries', {
    params: { search, sort, page, size },
    headers: { Accept: 'application/json' },
  });
  const d = response.data ?? {};
  const content = Array.isArray(d.content) ? d.content : [];
  const mapped = content.map((item: Record<string, unknown>) => ({
    workflowId: String(item.workflowId ?? item.id ?? ''),
    name: String(item.name ?? 'Unnamed'),
    version: Number(item.version ?? 0),
    status: String(item.status ?? ''),
    steps: Number(item.steps ?? 0),
  }));
  return {
    content: mapped.filter((row) => row.workflowId.length > 0),
    page: Number(d.page ?? page),
    size: Number(d.size ?? size),
    totalElements: Number(d.totalElements ?? content.length),
    totalPages: Number(d.totalPages ?? 0),
    hasNext: Boolean(d.hasNext),
    hasPrevious: Boolean(d.hasPrevious),
  };
};

/**
 * List workflow definitions (for dropdowns / selection)
 * @returns {Promise<Array<{ id: string, name?: string, key?: string, isActive?: boolean }>>} List of workflow definitions
 */
export const listWorkflowDefinitions = async () => {
  const response = await workflowApiClient.get('/workflow-definitions');
  const data = response.data;
  // Support: array, { content: [] }, { data: [] }, or single object { workflowId, name, ... }
  let list = Array.isArray(data) ? data : data?.content ?? data?.data ?? [];
  if (list.length === 0 && data && typeof data === 'object' && (data.workflowId || data.id)) {
    list = [data];
  }
  return list.map((item) => ({
    // Prefer UUID-like identifiers when present.
    id: item.id ?? item.workflowDefinitionId ?? item.workflowId ?? item.key,
    name: item.name ?? item.definitionName ?? item.key ?? item.workflowId ?? item.id ?? 'Unnamed',
    key: item.key ?? item.workflowId ?? item.id,
    // Default to active when backend omits the flag.
    isActive: item.isActive ?? true,
  })).filter((item) => item.id);
};

/**
 * Get workflow definition by ID
 * @param {string} workflowId - Workflow definition ID
 * @returns {Promise<Object>} Response data with workflow definition
 */
export const getWorkflowDefinition = async (workflowId) => {
  const response = await workflowApiClient.get(`/workflow-definitions/${workflowId}`);
  return response.data;
};
