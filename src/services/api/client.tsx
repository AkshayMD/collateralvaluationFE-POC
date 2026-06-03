/**
 * API Client Configuration
 * Centralized axios instance with interceptors
 */
import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';

import { getApiBaseUrl } from '../../config/env';
import { getVTrackAccessToken } from '../../utils/authToken';

const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

const stripQuery = (url = '') => url.split('?')[0];

/** Path segment after `/api` for matching (requests use paths like `/assets`). */
function normalizeRequestPath(config: InternalAxiosRequestConfig): string {
  const raw = stripQuery(config.url || '');
  if (raw.startsWith('http')) {
    try {
      const pathname = new URL(raw).pathname;
      return pathname.replace(/^\/api(?=\/)/, '') || '/';
    } catch {
      return '/';
    }
  }
  const p = raw.startsWith('/') ? raw : `/${raw}`;
  return p.replace(/^\/api(?=\/)/, '');
}

/** Login stores `workflow_token` here; value may be raw JWT or `Bearer <jwt>` (Backend normalizes). */
const getWorkflowTokenOptional = () => localStorage.getItem('workflow-token')?.trim() || '';

/**
 * Mutations that send `X-Workflow-Token` when set (maker-checker → workflow engine).
 * App JWT stays on `Authorization` only. Omitted header → Backend may use `WORKFLOW_ENGINE_API_TOKEN`.
 *
 * Contract parity: assets CRUD/release, asset-type config, email templates, admin users,
 * gold config, API integrations, manual valuation (JSON + multipart-with-document), valuation doc upload.
 */
const shouldAttachWorkflowToken = (method = '', config: InternalAxiosRequestConfig): boolean => {
  const m = method.toUpperCase();
  const path = normalizeRequestPath(config);

  // Assets
  if (m === 'POST' && path === '/assets') return true;
  if (m === 'PATCH' && /^\/assets\/[^/]+$/.test(path)) return true;
  if (m === 'DELETE' && /^\/assets\/[^/]+$/.test(path)) return true;
  if (m === 'PATCH' && /^\/assets\/[^/]+\/release$/.test(path)) return true;

  // Manual valuation + valuation document upload (entity valuation / CREATE)
  if (m === 'POST' && /^\/assets\/[^/]+\/valuations\/manual$/.test(path)) return true;
  if (m === 'POST' && /^\/assets\/[^/]+\/valuations\/manual-with-document$/.test(path)) return true;
  if (m === 'POST' && /^\/documents\/valuation\/[^/]+$/.test(path)) return true;

  // Asset type config
  if (m === 'POST' && path === '/config/asset-types') return true;
  if (m === 'PATCH' && /^\/config\/asset-types\/[^/]+$/.test(path)) return true;

  // Email templates
  if (m === 'POST' && path === '/config/email/templates') return true;
  if (m === 'PATCH' && /^\/config\/email\/templates\/[^/]+$/.test(path)) return true;
  if (m === 'DELETE' && /^\/config\/email\/templates\/[^/]+$/.test(path)) return true;

  // Users (admin)
  if (m === 'POST' && /^\/users\/[^/]+\/assign-role$/.test(path)) return true;
  if (m === 'PATCH' && /^\/users\/[^/]+\/role$/.test(path)) return true;
  if (m === 'PATCH' && /^\/users\/[^/]+\/deactivate$/.test(path)) return true;
  if (m === 'PATCH' && /^\/users\/[^/]+\/reactivate$/.test(path)) return true;

  // Gold configuration (admin)
  if (m === 'PATCH' && path === '/config/gold') return true;

  // API integration (admin)
  if (m === 'POST' && path === '/config/api-configurations') return true;
  if (m === 'PATCH' && /^\/config\/api-configurations\/[^/]+$/.test(path)) return true;
  if (m === 'DELETE' && /^\/config\/api-configurations\/[^/]+$/.test(path)) return true;

  return false;
};

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = getVTrackAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const wf = getWorkflowTokenOptional();
    if (wf && shouldAttachWorkflowToken(config.method || 'GET', config)) {
      config.headers['X-Workflow-Token'] = wf;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Do not force logout on every API 401.
    // Auth session state is validated via /auth/me in AuthContext.
    return Promise.reject(error);
  },
);

export default apiClient;
