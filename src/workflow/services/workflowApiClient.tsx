/**
 * Workflow API Client Configuration
 * Separate axios instance for external workflow API calls
 */
import axios from 'axios';

// Workflow API base URL (exported for workflow login call)
export const getWorkflowApiUrl = () => {
  const configuredUrl = import.meta.env.VITE_WORKFLOW_API_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, '');
  }
  throw new Error('VITE_WORKFLOW_API_URL is not set');
};

const WORKFLOW_API_URL = getWorkflowApiUrl();

const workflowApiClient = axios.create({
  baseURL: `${WORKFLOW_API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

const getWorkflowTokenOrThrow = () => {
  const token = localStorage.getItem('workflow-token');
  if (!token) {
    throw new Error('Missing workflow-token in localStorage. Please sign in again.');
  }
  return token;
};

// Auth: Bearer token from localStorage "workflow-token"
workflowApiClient.interceptors.request.use(
  (config) => {
    const token = getWorkflowTokenOrThrow();
    config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
workflowApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log error but don't redirect (this is an external API)
    console.error('Workflow API error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default workflowApiClient;
