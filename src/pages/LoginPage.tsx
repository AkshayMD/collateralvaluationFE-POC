/**
 * Login — SSO from GET /api/auth/sso/providers (+ optional /api/auth/sso/login-url)
 * and email/password via POST /api/auth/login.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getSsoCallbackAbsoluteUrl } from '../config/env';
import {
  listSsoProviders,
  fetchSsoStartUrl,
  loginWithPassword,
  getCurrentUser,
} from '../services/api/authService';
import { useAuth } from '../contexts/AuthContext';
import { getDefaultDashboardPath } from '../utils/authorization';
import Footer from '../components/shared/Footer';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './LoginPage.css';

const SSO_PROVIDER_KEY = 'vtrack-sso-provider';

type SsoProvider = {
  key: string;
  displayName: string;
  loginUrl?: string;
};

const LoginPage = () => {
  const navigate = useNavigate();
  const { setUserData } = useAuth();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [providers, setProviders] = useState<SsoProvider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [ssoStarting, setSsoStarting] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam === 'authentication_failed') {
      setError('Authentication failed. Please try again.');
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await listSsoProviders();
        if (!cancelled) setProviders(list);
      } catch (e) {
        console.error('Failed to load SSO providers:', e);
        if (!cancelled) setProviders([]);
      } finally {
        if (!cancelled) setLoadingProviders(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleProviderClick = useCallback(async (provider: SsoProvider) => {
    setError(null);
    setSsoStarting(provider.key);
    try {
      sessionStorage.setItem(SSO_PROVIDER_KEY, provider.key);
      if (provider.loginUrl) {
        window.location.href = provider.loginUrl;
        return;
      }
      const redirectUri = getSsoCallbackAbsoluteUrl();
      const url = await fetchSsoStartUrl(provider.key, 'login', redirectUri);
      if (url) {
        window.location.href = url;
        return;
      }
      sessionStorage.removeItem(SSO_PROVIDER_KEY);
      setError('This provider did not return a login URL. Configure loginUrl on the server or implement GET /api/auth/sso/login-url.');
    } catch (e) {
      console.error('SSO start error:', e);
      sessionStorage.removeItem(SSO_PROVIDER_KEY);
      setError('Failed to start sign-in. Please try again.');
    } finally {
      setSsoStarting(null);
    }
  }, []);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter email and password.');
      return;
    }
    setPasswordSubmitting(true);
    try {
      await loginWithPassword(email.trim(), password);
      const user = await getCurrentUser();
      setUserData(user);
      if (!Array.isArray(user.roles) || user.roles.length === 0) {
        navigate('/pending-role');
        return;
      }
      navigate(getDefaultDashboardPath(user));
    } catch (err) {
      console.error(err);
      setError('Invalid email or password.');
    } finally {
      setPasswordSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <main className="login-layout">
        <section className="login-left-panel">
          <div className="login-brand-wrap">
            <div className="login-brand">
              <img src="/FractalHive_Logo_Website.png" alt="V-Track by FractalHive" className="login-logo" />
            </div>
            <h1 className="login-title">V-Track</h1>
            <p className="login-byline">By FractalHive Inc.</p>
          </div>

          <div className="login-intro">
            <h2 className="login-subtitle">Login</h2>
            <p className="login-subtext">Enter your details below to login</p>
          </div>

          {error && (
            <div className="login-alert" role="alert">
              <p className="login-alert-title">Login Failed</p>
              <p className="login-alert-message">{error}</p>
            </div>
          )}

          {/* SSO login (including Microsoft) intentionally hidden for now.
          {loadingProviders ? (
            <p className="login-hint">Loading sign-in options…</p>
          ) : providers.length === 0 ? (
            <p className="login-hint">No SSO providers returned from the server. Use email and password below.</p>
          ) : (
            <ul className="login-sso-list">
              {providers.map((p) => (
                <li key={p.key}>
                  <button
                    type="button"
                    className="login-btn login-btn-primary login-sso-btn"
                    disabled={!!ssoStarting}
                    onClick={() => handleProviderClick(p)}
                  >
                    {ssoStarting === p.key ? 'Redirecting…' : `Sign in with ${p.displayName}`}
                  </button>
                </li>
              ))}
            </ul>
          )} */}

          {/* <div className="login-divider">
            <span>or</span>
          </div> */}

          <form className="login-password-form" onSubmit={handlePasswordLogin}>
            <div className="login-field-group">
              <label className="login-label" htmlFor="login-email">
                Email
              </label>
              <Input
                id="login-email"
                type="email"
                autoComplete="username"
                className="login-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={passwordSubmitting}
              />
            </div>
            <div className="login-field-group">
              <label className="login-label" htmlFor="login-password">
                Password
              </label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                className="login-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={passwordSubmitting}
              />
            </div>
            <Button type="submit" className="w-full" disabled={passwordSubmitting}>
              {passwordSubmitting ? 'Logging in...' : 'Login'}
            </Button>
          </form>

          <div className="login-copyright">© 2026 FractalHive</div>
        </section>

        <section className="login-right-panel" aria-hidden="true">
          <div className="login-right-glow login-right-glow-1" />
          <div className="login-right-glow login-right-glow-2" />
          <div className="login-right-glow login-right-glow-3" />
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default LoginPage;
