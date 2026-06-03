const normalize = (value) => String(value || '').trim().toLowerCase();
const normalizeRole = (value) => normalize(value).replace(/[\s_]+/g, ' ');


export const hasPermission = (user, permission) => {
  const wanted = normalize(permission);
  if (!wanted) return false;
  const perms = Array.isArray(user?.permissions) ? user.permissions : [];
  return perms.some((p) => normalize(p) === wanted);
};

export const hasAnyPermission = (user, permissions = []) => {
  if (!Array.isArray(permissions) || permissions.length === 0) return true;
  return permissions.some((p) => hasPermission(user, p));
};

export const hasAnyRole = (user, expectedRoles = []) => {
  const roles = Array.isArray(user?.roles) ? user.roles : [];
  if (!Array.isArray(expectedRoles) || expectedRoles.length === 0) return true;
  const normalizedCurrent = roles.map(normalizeRole);
  return expectedRoles.some((r) => normalizedCurrent.includes(normalizeRole(r)));
};

export const canAccessAdminDashboard = (user) =>
  hasAnyRole(user, ['AdminMaker', 'AdminChecker']) && hasPermission(user, 'dashboard:view');

export const canAccessCreditDashboard = (user) =>
  hasAnyRole(user, ['CreditAnalyst', 'CreditManager']) && hasPermission(user, 'dashboard:view');

export const canAccessViewerDashboard = (user) => hasPermission(user, 'dashboard:view');

export const canManageAssets = (user) =>
  hasAnyPermission(user, [
    'assets:create',
    'assets:update',
    'valuations:create',
    'insurance:update',
  ]);

export const getPrimaryRoleLabel = (user) => {
  const roles = Array.isArray(user?.roles) ? user.roles : [];
  if (roles.length > 0) return roles[0];
  return user?.role || 'User';
};

export const getDefaultDashboardPath = (user) => {
  if (canAccessAdminDashboard(user)) return '/admin/dashboard';
  if (canAccessCreditDashboard(user)) return '/credit/dashboard';
  if (canAccessViewerDashboard(user)) return '/viewer/dashboard';
  return '/pending-role';
};

