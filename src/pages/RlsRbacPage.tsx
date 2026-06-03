/**
 * User Security admin UI embedded in an iframe (same pattern as Workflow Engine).
 * Base URL: VITE_RLS_RBAC_APP_URL, or http://localhost:3000 when unset.
 * Passes the app JWT from localStorage (`token`) as ?token= for the embedded app.
 * Recomputes when auth state settles so the iframe is not stuck with a stale URL from first mount.
 */
import React, { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getVTrackAccessToken } from '../utils/authToken';
import { PageHeader } from '@/shared/components/PageHeader';
import './RlsRbacPage.css';

const DEFAULT_RLS_RBAC_URL = 'http://localhost:3000';

const RLS_RBAC_APP_URL = () => {
  const configuredUrl = import.meta.env.VITE_RLS_RBAC_APP_URL?.trim();
  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, '');
  }
  return DEFAULT_RLS_RBAC_URL;
};
const RlsRbacPage = () => {
  const { loading, isAuthenticated } = useAuth();

  const iframeSrc = useMemo(() => {
    const base = RLS_RBAC_APP_URL();
    const token = getVTrackAccessToken()?.trim();
    if (!token) return base;
    const separator = base.includes('?') ? '&' : '?';
    return `${base}${separator}token=${encodeURIComponent(token)}`;
  }, [loading, isAuthenticated]);

  return (
    <div className="rls-rbac-page">
      <PageHeader title="User Security" />
      <div className="rls-rbac-frame-wrap">
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          title="RLS and RBAC"
        />
      </div>
    </div>
  );
};

export default RlsRbacPage;
