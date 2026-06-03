/**
 * Viewer Dashboard
 * Read-only dashboard for Viewer role
 */
import React, { useState, useEffect } from 'react';
import {
  Search as SearchIcon,
  Clear as ClearIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getStatusSummary, getAssetsByStatus } from '../services/api/statusService';
import MetricCard from '../components/shared/MetricCard';
import StatusBadge from '../components/shared/StatusBadge';
import { formatDateIST, formatTimestampIST } from '../utils/dateUtils';
import { CreditPageHeader } from '@/shared/components/credit/CreditPageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { Button } from '@/shared/components/ui/button';
import './ViewerDashboard.css';
import { displayAssetId } from '../utils/assetId';

type StatusTotals = {
  active?: number;
  due?: number;
  overdue?: number;
  released?: number;
};

const ViewerDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusSummary, setStatusSummary] = useState<{ totals?: StatusTotals } | null>(null);
  const [recentAssets, setRecentAssets] = useState<Record<string, unknown>[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [summary, activeAssets] = await Promise.all([
        getStatusSummary(),
        getAssetsByStatus('Active', null, 10, 0).catch(() => ({ assets: [] })),
      ]);
      setStatusSummary(summary);
      
      // Load recent active assets
      setRecentAssets(activeAssets.assets || []);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
  };

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const totals = statusSummary?.totals;

  if (loading) {
    return (
      <div className="viewer-dashboard-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  return (
    <>
      <section className="mb-6 rounded-[14px] border border-[#eceff4] bg-white px-6 py-5">
        <div className="[&_header]:mb-3">
          <CreditPageHeader
            title={`Welcome, ${user?.displayName || user?.email || 'Viewer User'}`}
            items={[{ label: 'Dashboard' }]}
            description="Search collateral assets and track valuation status with a read-only dashboard view."
          />
        </div>
        <p className="mt-2 text-sm text-[#6b7280]">{todayLabel}</p>
      </section>

      {error && (
        <div className="viewer-dashboard-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </Button>
        </div>
      )}

      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2">
            <Input
              className="min-h-10 flex-[1_1_360px] rounded-lg"
              placeholder="Search by Asset ID, Source System, or Source Asset ID"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button type="button" className="min-h-10 gap-1.5" onClick={handleSearch}>
              <SearchIcon sx={{ fontSize: 16 }} />
              Search
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="min-h-10 gap-1.5"
              onClick={handleClearSearch}
              disabled={!searchQuery.trim()}
            >
              <ClearIcon sx={{ fontSize: 16 }} />
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      <section className="viewer-metrics-grid">
        <div className="viewer-metric-tile">
          <MetricCard
            title="Active Assets"
            value={totals?.active || 0}
            action={
              (totals?.active || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/search?status=Active')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
        <div className="viewer-metric-tile viewer-metric-tile--due">
          <MetricCard
            title="Due for Revaluation"
            value={totals?.due || 0}
            action={
              (totals?.due || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/search?status=Due')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
        <div className="viewer-metric-tile viewer-metric-tile--overdue">
          <MetricCard
            title="Overdue"
            value={totals?.overdue || 0}
            action={
              (totals?.overdue || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/search?status=Overdue')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
        <div className="viewer-metric-tile viewer-metric-tile--released">
          <MetricCard
            title="Released"
            value={totals?.released || 0}
            action={
              (totals?.released || 0) > 0 ? (
                <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => navigate('/search?status=Released')}>
                  View All
                </Button>
              ) : null
            }
          />
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold text-slate-900">Recent Assets</CardTitle>
        </CardHeader>
        <CardContent>
        {recentAssets.length === 0 ? (
          <p className="m-0 text-sm text-slate-500">No assets found. Use search to find assets.</p>
        ) : (
          <div className="viewer-table-wrap">
            <table className="viewer-table">
              <thead>
                <tr>
                  <th>Asset ID</th>
                  <th>Asset Type</th>
                  <th>Source System</th>
                  <th>Source Asset ID</th>
                  <th>Status</th>
                  <th>Last Valuation Date</th>
                  <th>Next Valuation Date</th>
                  <th>Last Valuation Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentAssets.map((asset) => (
                  <tr key={String(asset.id)} className="clickable" onClick={() => navigate(`/asset/${asset.id}`)}>
                    <td>{displayAssetId(asset.valued_asset_id as string)}</td>
                    <td>{asset.asset_type as string}</td>
                    <td>{asset.source_system as string}</td>
                    <td>{asset.source_asset_id as string}</td>
                    <td>
                      <StatusBadge
                        status={(asset.calculatedStatus as string) || (asset.status as string)}
                        daysOverdue={asset.daysOverdue as number}
                        daysUntilDue={asset.daysUntilDue as number}
                      />
                    </td>
                    <td>
                      {asset.last_valuation_date
                        ? formatTimestampIST(asset.last_valuation_date as string)
                        : '-'}
                    </td>
                    <td>
                      {asset.next_valuation_date
                        ? formatDateIST(asset.next_valuation_date as string)
                        : '-'}
                    </td>
                    <td>
                      {asset.last_valuation_amount
                        ? `${asset.currency as string} ${parseFloat(asset.last_valuation_amount as string).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/asset/${asset.id}`)}
                        title="View Details"
                      >
                        View
                      </Button>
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

export default ViewerDashboard;

