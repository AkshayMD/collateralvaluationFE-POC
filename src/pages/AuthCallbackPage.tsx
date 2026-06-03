/**
 * Auth callback
 * Supports SSO callback (provider+code+state) and token handoff fallback.
 */
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { getSsoCallbackAbsoluteUrl } from '../config/env';
import {
  completeSsoCallback,
  getCurrentUser,
  persistLoginResponse,
} from '../services/api/authService';
import { getDefaultDashboardPath } from '../utils/authorization';
import Footer from '../components/shared/Footer';

const SSO_PROVIDER_KEY = 'vtrack-sso-provider';

const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setUserData } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fail = (message: string) => {
      if (cancelled) return;
      setError(message);
      setTimeout(() => navigate('/login?error=authentication_failed'), 2000);
    };

    (async () => {
      try {
        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const providerParam = searchParams.get('provider');
        const token = searchParams.get('token') ?? searchParams.get('accessToken');
        const refreshToken = searchParams.get('refreshToken');

        if (code && state) {
          const provider = providerParam || sessionStorage.getItem(SSO_PROVIDER_KEY) || '';
          sessionStorage.removeItem(SSO_PROVIDER_KEY);
          if (!provider) {
            fail('Missing SSO provider. Try signing in again.');
            return;
          }
          await completeSsoCallback({
            provider,
            code,
            state,
            redirectUri: getSsoCallbackAbsoluteUrl(),
          });
        } else if (token) {
          persistLoginResponse({ token, refreshToken: refreshToken || undefined });
        } else {
          fail('Authentication failed. No authorization code or token received.');
          return;
        }

        const user = await getCurrentUser();
        if (cancelled) return;

        setUserData(user);

        if (!Array.isArray(user.roles) || user.roles.length === 0) {
          // roles[] from /auth/me is the source of truth for access setup.
          navigate('/pending-role');
          return;
        }
        navigate(getDefaultDashboardPath(user));
      } catch (e) {
        console.error('Auth callback error:', e);
        fail('Failed to complete sign-in.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, navigate, setUserData]);

  if (error) {
    return (
      <Box sx={{ position: 'relative', minHeight: '100vh', pb: 4 }}>
        <Box
          sx={{
            minHeight: 'calc(100vh - 32px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography color="error" variant="h6" gutterBottom>
            {error}
          </Typography>
          <Typography color="text.secondary">Redirecting to login...</Typography>
        </Box>
        <Footer />
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', minHeight: '100vh', pb: 4 }}>
      <Box
        sx={{
          minHeight: 'calc(100vh - 32px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Completing authentication...
        </Typography>
      </Box>
      <Footer />
    </Box>
  );
};

export default AuthCallbackPage;
