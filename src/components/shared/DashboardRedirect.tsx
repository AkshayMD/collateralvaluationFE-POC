/**
 * Dashboard Redirect Component
 * Redirects users to their permission-appropriate dashboard
 */
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getDefaultDashboardPath } from '../../utils/authorization';

const DashboardRedirect = () => {
  const { user } = useAuth();
  return <Navigate to={getDefaultDashboardPath(user)} replace />;
};

export default DashboardRedirect;

