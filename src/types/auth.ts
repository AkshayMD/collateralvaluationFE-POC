/**
 * Auth API shapes — backend may add fields; keep types permissive where noted.
 * Paths are relative to API base (e.g. http://localhost:8080/api).
 */

export interface LoginResponse {
  accessToken?: string;
  token?: string;
  refreshToken?: string;
  accessTokenExpiresIn?: number;
  refreshTokenExpiresIn?: number;
  user?: InlineAuthUser;
}

export interface InlineAuthUser {
  id?: string;
  userId?: string;
  name?: string;
  displayName?: string;
  email?: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
}

export interface SsoProvider {
  key: string;
  displayName: string;
  /** If present, redirect the browser here to start SSO */
  loginUrl?: string;
}

export interface SsoLoginUrlResponse {
  loginUrl?: string;
  authorizationUrl?: string;
}

export interface AuthMeResponse {
  userId?: string;
  applicationId?: string;
  orgUnitId?: string;
  email?: string;
  name?: string;
  roles?: string[];
  permissions?: string[];
}

/** App-wide user object (AuthContext / JWT-era compatibility). */
export interface AppUser {
  id?: string;
  email?: string;
  displayName?: string;
  role: string | null;
  requiresRoleAssignment: boolean;
  roles?: string[];
  permissions?: string[];
}
