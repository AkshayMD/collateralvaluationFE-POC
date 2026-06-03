/**
 * Authentication — paths under {AUTH_API}/auth/* where AUTH_API = getAuthServiceBaseUrl().
 */
import axios from 'axios';
import { getAuthServiceBaseUrl } from '../../config/env';
import { getSsoCallbackAbsoluteUrl } from '../../config/env';
import {
  getVTrackAccessToken,
  setVTrackAccessToken,
  setVTrackRefreshToken,
} from '../../utils/authToken';

const authAxios = axios.create({
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

function unwrapPayload(res) {
  const d = res?.data;
  if (d && typeof d === 'object' && 'data' in d && d.data !== undefined) {
    return d.data;
  }
  return d;
}

export function extractAccessToken(body) {
  if (!body || typeof body !== 'object') return null;
  return body.accessToken ?? body.token ?? null;
}

export function persistLoginResponse(body) {
  const access = extractAccessToken(body);
  if (access) {
    setVTrackAccessToken(access);
  }
  const wf = body?.workflow_token ?? body?.workflowToken;
  if (typeof wf === 'string' && wf.trim()) {
    localStorage.setItem('workflow-token', wf.trim());
  } else if (access) {
    // Legacy: main API JWT as workflow context until backend returns a dedicated workflow_token.
    localStorage.setItem('workflow-token', access);
  }
  if (body?.refreshToken) {
    setVTrackRefreshToken(body.refreshToken);
  }
}

/**
 * Normalize /auth/me (or inline SSO user) to AuthContext user shape.
 */
export function normalizeAuthUser(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      id: undefined,
      email: undefined,
      displayName: undefined,
      role: null,
      requiresRoleAssignment: true,
      roles: [],
      permissions: [],
    };
  }

  const roles = Array.isArray(raw.roles) ? raw.roles : (raw.role ? [raw.role] : []);
  const role = typeof raw.role === 'string' ? raw.role : (roles[0] ?? null);
  const id = raw.userId ?? raw.id;
  const email = raw.email;
  const displayName = raw.name ?? raw.displayName ?? email;

  return {
    id,
    email,
    displayName,
    role,
    requiresRoleAssignment: !role,
    roles,
    permissions: Array.isArray(raw.permissions) ? raw.permissions : [],
  };
}

/**
 * POST /api/auth/login — email + password
 */
export async function loginWithPassword(email, password) {
  const base = getAuthServiceBaseUrl();
  const res = await authAxios.post(`${base}/api/auth/login`, { email, password });
  const body = unwrapPayload(res);
  persistLoginResponse(body);
  return body;
}

/**
 * GET /api/auth/sso/providers
 */
export async function listSsoProviders() {
  const base = getAuthServiceBaseUrl();
  const res = await authAxios.get(`${base}/api/auth/sso/providers`, {
    // Public endpoint: do not send bearer.
    headers: {
      Accept: 'application/json',
      Authorization: undefined,
    },
  });
  const data = unwrapPayload(res);
  return Array.isArray(data) ? data : [];
}

/**
 * GET /api/auth/sso/login-url?provider=&mode=&redirectUri=
 */
export async function fetchSsoStartUrl(providerKey, mode = 'login', redirectUri) {
  const base = getAuthServiceBaseUrl();
  const uri = redirectUri ?? getSsoCallbackAbsoluteUrl();
  const res = await authAxios.get(`${base}/api/auth/sso/login-url`, {
    params: { provider: providerKey, mode, redirectUri: uri },
  });
  const data = unwrapPayload(res);
  const url = data?.loginUrl ?? data?.authorizationUrl;
  return typeof url === 'string' ? url : null;
}

/**
 * GET /api/auth/sso/callback?provider=&code=&state=&redirectUri=
 */
export async function completeSsoCallback({ provider, code, state, redirectUri }) {
  const base = getAuthServiceBaseUrl();
  const uri = redirectUri ?? getSsoCallbackAbsoluteUrl();
  const res = await authAxios.get(`${base}/api/auth/sso/callback`, {
    params: {
      provider,
      code,
      state,
      redirectUri: uri,
    },
  });
  const body = unwrapPayload(res);
  persistLoginResponse(body);
  return body;
}

/**
 * GET /auth/me — Bearer access token (or cookies if backend uses them).
 */
export async function getCurrentUser() {
  const token = getVTrackAccessToken();
  const base = getAuthServiceBaseUrl();
  const res = await authAxios.get(`${base}/api/auth/me`, {
    withCredentials: true,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const raw = unwrapPayload(res);
  return normalizeAuthUser(raw);
}

/**
 * POST /auth/logout
 */
export async function logoutRemote() {
  const token = getVTrackAccessToken();
  const base = getAuthServiceBaseUrl();
  try {
    await authAxios.post(
      `${base}/api/auth/logout`,
      {},
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
  } catch (e) {
    console.error('Logout error:', e);
  }
}
