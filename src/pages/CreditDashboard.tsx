/**
 * Credit Dashboard
 * Operational dashboard for Credit role
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { useAuth } from '../contexts/AuthContext';
import { getStatusSummary } from '../services/api/statusService';
import { getUploadHistory } from '../services/api/losService';
import MetricCard from '../components/shared/MetricCard';
import { formatTimestampIST } from '../utils/dateUtils';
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
import './CreditDashboard.css';

type StatusTotals = {
  active?: number;
  due?: number;
  overdue?: number;
  released?: number;
};

const CreditDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusSummary, setStatusSummary] = useState<{ totals?: StatusTotals } | null>(null);
  const [recentUploads, setRecentUploads] = useState<Record<string, unknown>[]>([]);

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [summary, uploads] = await Promise.all([getStatusSummary(), getUploadHistory({ limit: 5 })]);
      setStatusSummary(summary);
      setRecentUploads((uploads.uploads as Record<string, unknown>[]) || []);
    } catch (err) {
      console.error('Error loading dashboard:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getUploadStatusClass = (status: string) => {
    if (status === 'Completed') return 'status-success';
    if (status === 'Failed') return 'status-error';
    if (status === 'Processing') return 'status-warning';
    return 'status-default';
  };

  const totals = statusSummary?.totals;

  return (
    <>
      <section className="mb-6 rounded-[14px] border border-[#eceff4] bg-white px-6 py-5">
        <div className="[&_header]:mb-3">
          <CreditPageHeader
            title={`Welcome, ${user?.displayName || user?.email || 'Credit User'}`}
            items={[{ label: 'Dashboard' }]}
            description="Track valuation status, upload LOS data, and monitor asset revaluation activity from one place."
          />
        </div>
        <p className="mt-2 text-sm text-[#6b7280]">{todayLabel}</p>
      </section>

      {error && (
        <div className="credit-dashboard-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Dismiss">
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
              Assets &amp; <span className="text-slate-400">valuations</span>
            </CardTitle>
            <CardDescription className="mt-2 max-w-[90%] text-sm leading-relaxed">
              Create collateral assets and review active, due, overdue, and released positions.
            </CardDescription>
          </CardHeader>
          <CardFooter className="mt-auto flex flex-wrap gap-2 border-t-0 p-6 pt-0">
            <Button type="button" onClick={() => navigate('/credit/assets/active')}>
              Manage
            </Button>
          </CardFooter>
        </Card>

        <Card className="flex h-full min-h-[200px] flex-col">
          <CardHeader className="flex flex-1 flex-col">
            <div className="mb-1 text-slate-900" aria-hidden="true">
              <ShieldOutlinedIcon sx={{ fontSize: 18 }} />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
              LOS uploads &amp; <span className="text-slate-400">History</span>
            </CardTitle>
            <CardDescription className="mt-2 max-w-[90%] text-sm leading-relaxed">
              Upload line-of-sight files and open valuation reports from recent uploads.
            </CardDescription>
          </CardHeader>
          <CardFooter className="mt-auto flex flex-wrap gap-2 border-t-0 p-6 pt-0">
            <Button type="button" onClick={() => navigate('/credit/los/upload')}>
              Upload
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/credit/los/uploads')}>
              Upload History
            </Button>
          </CardFooter>
        </Card>
      </section>

      <section className="credit-metrics-grid">
        <div className="credit-metric-tile">
          <MetricCard
            title="Active Assets"
            value={loading ? '...' : (totals?.active || 0)}
            action={
              !loading && (totals?.active || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/credit/assets/active')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
        <div className="credit-metric-tile credit-metric-tile--due">
          <MetricCard
            title="Assets Due for Revaluation"
            value={loading ? '...' : (totals?.due || 0)}
            action={
              !loading && (totals?.due || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/credit/assets/due')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
        <div className="credit-metric-tile credit-metric-tile--overdue">
          <MetricCard
            title="Assets Overdue for Revaluation"
            value={loading ? '...' : (totals?.overdue || 0)}
            action={
              !loading && (totals?.overdue || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/credit/assets/overdue')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
        <div className="credit-metric-tile credit-metric-tile--released">
          <MetricCard
            title="Released Assets"
            value={loading ? '...' : (totals?.released || 0)}
            action={
              !loading && (totals?.released || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/credit/assets/released')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold text-slate-900">Recent LOS Uploads</CardTitle>
        </CardHeader>
        <CardContent>
        {loading ? (
          <div className="credit-table-wrap">
            <table className="credit-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Filename</th>
                  <th>Total Records</th>
                  <th>Valid</th>
                  <th>Invalid</th>
                  <th>Status</th>
                  <th>Uploaded By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`upload-skeleton-${index}`}>
                    <td><div className="credit-skeleton-line" /></td>
                    <td><div className="credit-skeleton-line credit-skeleton-line-wide" /></td>
                    <td><div className="credit-skeleton-line credit-skeleton-line-short" /></td>
                    <td><div className="credit-skeleton-line credit-skeleton-line-short" /></td>
                    <td><div className="credit-skeleton-line credit-skeleton-line-short" /></td>
                    <td><div className="credit-skeleton-pill" /></td>
                    <td><div className="credit-skeleton-line" /></td>
                    <td><div className="credit-skeleton-actions" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : recentUploads.length === 0 ? (
          <p className="m-0 text-sm text-slate-500">No recent uploads</p>
        ) : (
          <div className="credit-table-wrap">
            <table className="credit-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Filename</th>
                  <th>Total Records</th>
                  <th>Valid</th>
                  <th>Invalid</th>
                  <th>Status</th>
                  <th>Uploaded By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentUploads.map((upload) => (
                  <tr key={String(upload.id)}>
                    <td>{formatTimestampIST(upload.upload_timestamp as string)}</td>
                    <td>{upload.filename as string}</td>
                    <td>{upload.total_records as number}</td>
                    <td className="credit-valid">{upload.valid_records_count as number}</td>
                    <td className={(upload.invalid_records_count as number) > 0 ? 'credit-invalid' : ''}>
                      {upload.invalid_records_count as number}
                    </td>
                    <td>
                      <span className={`status-badge status-sm ${getUploadStatusClass(String(upload.upload_status))}`}>
                        {String(upload.upload_status)}
                      </span>
                    </td>
                    <td>{(upload.uploaded_by as string) || 'N/A'}</td>
                    <td>
                      <div className="credit-row-actions">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate(`/credit/los/uploads/${upload.id}`)}
                          title="View details"
                        >
                          View
                        </Button>
                        {upload.upload_status === 'Completed' && (upload.valid_records_count as number) > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => navigate(`/credit/los/reports/generate?uploadId=${upload.id}`)}
                            title="Generate report"
                          >
                            Report
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </CardContent>
      </Card>
    </>
  );
};

export default CreditDashboard;
