/**
 * Main API base URL for non-auth REST calls (includes trailing `/api`).
 *
 * Priority:
 * 1. VITE_API_BASE_URL (legacy host-only; `/api` appended)
 * 3. Azure host detection (deployed SPA)
 * 4. Default http://localhost:5000
 */
export function getApiBaseUrl(): string {
  const legacyHost = import.meta.env.VITE_API_BASE_URL?.trim();
  if (legacyHost) {
    const host = legacyHost.replace(/\/$/, '');
    return `${host}/api`;
  }else{
    throw new Error('VITE_API_BASE_URL is not set');
  }
}

/**
 * Dedicated auth service host base for auth calls.
 *
 * Priority:
 * 1. VITE_AUTHSERVICE_BASE_URL
 * 2. Default http://localhost:8083
 */
export function getAuthServiceBaseUrl(): string {
  const authBase = import.meta.env.VITE_AUTHSERVICE_BASE_URL?.trim();
  if (authBase) {
    return authBase.replace(/\/$/, '');
  }else{
    throw new Error('VITE_AUTHSERVICE_BASE_URL is not set');
  }
}

/** Where the IdP / backend should send the browser after SSO (query: code, state, optional provider). */
export function getSsoCallbackAbsoluteUrl(): string {
  if (typeof window === 'undefined') {
    return '/auth/callback';
  }
  return `${window.location.origin}/auth/callback`;
}
