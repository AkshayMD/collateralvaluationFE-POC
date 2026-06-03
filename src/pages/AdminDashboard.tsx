/**
 * Admin Dashboard
 * System overview and management dashboard
 */
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { useAuth } from '../contexts/AuthContext';
import { getStatusSummary } from '../services/api/statusService';
import { CreditPageHeader } from '@/shared/components/credit/CreditPageHeader';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusSummary, setStatusSummary] = useState(null);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);
        const summary = await getStatusSummary();
        setStatusSummary(summary);
      } catch (e) {
        console.error('Error loading dashboard:', e);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const totalAssets = (statusSummary?.totals?.active || 0) + (statusSummary?.totals?.released || 0);

  return (
    <>
      <section className="mb-6 rounded-[14px] border border-[#eceff4] bg-white px-6 py-5">
        <div className="[&_header]:mb-3">
          <CreditPageHeader
            title={`Welcome, ${user?.displayName || 'Admin User'}`}
            items={[{ label: 'Dashboard' }]}
            description="Manage users, roles, workflow settings, audit logs, and core platform configuration from one place."
          />
        </div>
        <p className="mt-2 text-sm text-[#6b7280]">{todayLabel}</p>
      </section>

      {error && (
        <div className="admin-dashboard-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close error">
            ×
          </Button>
        </div>
      )}

      <section className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="flex h-full min-h-[200px] flex-col">
          <CardHeader className="flex flex-1 flex-col">
            <div className="mb-1 text-slate-900" aria-hidden="true">
              <ShieldOutlinedIcon sx={{ fontSize: 18 }} />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
              Masters &amp; Base <span className="text-slate-400">Configuration</span>
            </CardTitle>
            <CardDescription className="mt-2 max-w-[90%] text-sm leading-relaxed">
              Manage users, roles, workflow settings, and core platform configuration.
            </CardDescription>
          </CardHeader>
          <CardFooter className="mt-auto flex flex-wrap gap-2 border-t-0 p-6 pt-0">
            <Button type="button" onClick={() => navigate('/admin/config')}>
              Manage Configuration →
            </Button>
          </CardFooter>
        </Card>

        <Card className="flex h-full min-h-[200px] flex-col">
          <CardHeader className="flex flex-1 flex-col">
            <div className="mb-1 text-slate-900" aria-hidden="true">
              <ShieldOutlinedIcon sx={{ fontSize: 18 }} />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
              Admin <span className="text-slate-400">Quick Actions</span>
            </CardTitle>
            <CardDescription className="mt-2 max-w-[90%] text-sm leading-relaxed">
              Use your existing actions for users, audit logs, and administration tools.
            </CardDescription>
          </CardHeader>
          <CardFooter className="mt-auto flex flex-wrap gap-2 border-t-0 p-6 pt-0">
            <Button type="button" variant="secondary" onClick={() => navigate('/admin/audit/logs')}>
              View Audit Logs
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/admin/config')}>
              Manage Configurations
            </Button>
          </CardFooter>
        </Card>
      </section>

      <section className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="p-4">
            <p className="text-sm font-semibold text-slate-900">
              Total <span className="text-slate-400">Assets</span>
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {loading ? <span className="admin-skeleton-number" aria-hidden /> : totalAssets}
            </p>
          </CardHeader>
        </Card>
      </section>

      <Card
        role="button"
        tabIndex={0}
        className="cursor-pointer transition-colors hover:bg-slate-50/80"
        onClick={() => navigate('/admin/alerts/history')}
        onKeyDown={(e) => e.key === 'Enter' && navigate('/admin/alerts/history')}
      >
        <CardHeader>
          <CardTitle className="text-xl font-bold tracking-tight text-slate-900">
            Valuation Alert <span className="text-slate-400">History</span>
          </CardTitle>
          <CardDescription className="mt-2">
            Review movement alerts and valuation changes from your existing history page.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex flex-col items-stretch border-t-0">
          <Button
            type="button"
            className="w-full sm:w-auto"
            onClick={(e) => {
              e.stopPropagation();
              navigate('/admin/alerts/history');
            }}
          >
            View Alert History →
          </Button>
        </CardFooter>
      </Card>
    </>
  );
};

export default AdminDashboard;

