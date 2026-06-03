/**
 * Protected Route Component
 * Wraps routes that require authentication and/or permissions
 */
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  hasAnyPermission,
  hasAnyRole,
  getDefaultDashboardPath,
} from '../../utils/authorization';
import './SharedShell.css';

const ProtectedRoute = ({
  children,
  requiredPermissions = null,
  requiredRole = null,
  requiredRoleNames = null,
}) => {
  const { user, loading, isAuthenticated } = useAuth();

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-spinner" />
        <div className="auth-loading-label">Loading workspace...</div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Show pending page only when no roles are assigned.
  if (!Array.isArray(user?.roles) || user.roles.length === 0) {
    return <Navigate to="/pending-role" replace />;
  }

  // Check if user has required permissions
  const resolvedPermissions = requiredPermissions
    ? (Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions])
    : [];

  if (resolvedPermissions.length > 0) {
    const needed = resolvedPermissions;
    if (!hasAnyPermission(user, needed)) {
      return <Navigate to={getDefaultDashboardPath(user)} replace />;
    }
  }

  if (requiredRoleNames) {
    const neededRoles = Array.isArray(requiredRoleNames) ? requiredRoleNames : [requiredRoleNames];
    if (!hasAnyRole(user, neededRoles)) {
      return <Navigate to={getDefaultDashboardPath(user)} replace />;
    }
  }

  // Legacy prop compatibility: map requiredRole directly to role names from auth/me.
  if (requiredRole) {
    const neededRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!hasAnyRole(user, neededRoles)) {
      return <Navigate to={getDefaultDashboardPath(user)} replace />;
    }
  }

  return children;
};

export default ProtectedRoute;

