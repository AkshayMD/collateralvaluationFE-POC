const ACCESS_TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refreshToken';
const WORKFLOW_TOKEN_KEY = 'workflow-token';
export const getVTrackAccessToken = () => localStorage.getItem(ACCESS_TOKEN_KEY);

export const setVTrackAccessToken = (token) => {
  if (!token) return;
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
};

export const clearVTrackAccessToken = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(WORKFLOW_TOKEN_KEY);
};

export const getVTrackRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_KEY);

export const setVTrackRefreshToken = (token) => {
  if (!token) return;
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
};

export const clearVTrackRefreshToken = () => {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};

export const clearVTrackSessionTokens = () => {
  clearVTrackAccessToken();
  clearVTrackRefreshToken();
};

