/**
 * Alert History Tab
 * Displays movement alert history
 */
import React, { useState } from 'react';
import { getMovementAlerts } from '../../services/api/alertService';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select/select';
import { fromSelectValue, toSelectValue, SELECT_EMPTY } from '@/shared/lib/selectEmpty';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { formatDateIST } from '../../utils/dateUtils';
import './AlertHistoryTab.css';
import { displayAssetId } from '../../utils/assetId';

const ROWS_PER_PAGE = 10;

const AlertHistoryTab = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: ROWS_PER_PAGE, offset: 0, hasMore: false });
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    assetType: '',
    alertType: '',
  });

  const loadAlerts = async (offsetOverride = null) => {
    try {
      setLoading(true);
      setError(null);
      
      const offset = offsetOverride !== null ? offsetOverride : pagination.offset;
      const filterParams = {
        limit: ROWS_PER_PAGE,
        offset: offset,
      };
      
      if (filters.startDate) filterParams.startDate = filters.startDate;
      if (filters.endDate) filterParams.endDate = filters.endDate;
      if (filters.assetType) {
        filterParams.assetType = filters.assetType;
      }
      if (filters.alertType) {
        filterParams.alertType = filters.alertType;
      }

      const data = await getMovementAlerts(filterParams);
      setAlerts(data.alerts || []);
      setPagination((prev) => ({
        ...prev,
        ...(data.pagination || {}),
        offset: offset,
      }));
    } catch (error) {
      console.error('Error loading alerts:', error);
      setError('Failed to load movement alerts');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadAlerts(0); // Reset to first page
  };

  const handlePageChange = (page) => {
    const newOffset = (page - 1) * ROWS_PER_PAGE;
    loadAlerts(newOffset);
  };

  const handleClearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      assetType: '',
      alertType: '',
    });
    setAlerts([]);
    setPagination({ total: 0, limit: ROWS_PER_PAGE, offset: 0, hasMore: false });
  };

  const currentPage = Math.floor(pagination.offset / ROWS_PER_PAGE) + 1;
  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / ROWS_PER_PAGE));

  return (
    <div className="alert-history-tab">
      {error && (
        <div className="alert-history-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" className="alert-history-alert-dismiss" onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </Button>
        </div>
      )}

      <section className="alert-history-filter-card">
        <h3>Filters</h3>
        <div className="alert-history-filter-row">
          <label className="shad-filter-field">
            <span>Start Date</span>
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            />
          </label>
          <label className="shad-filter-field">
            <span>End Date</span>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            />
          </label>
          <label className="shad-filter-field">
            <span>Asset Type</span>
            <Select
              value={toSelectValue(filters.assetType)}
              onValueChange={(v) => setFilters({ ...filters, assetType: fromSelectValue(v) })}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All Types</SelectItem>
                <SelectItem value="Real Estate">Real Estate</SelectItem>
                <SelectItem value="Plant & Machinery">Plant & Machinery</SelectItem>
                <SelectItem value="Inventory/Stock">Inventory/Stock</SelectItem>
                <SelectItem value="Gold">Gold</SelectItem>
                <SelectItem value="Listed Equity">Listed Equity</SelectItem>
                <SelectItem value="Fixed Deposit">Fixed Deposit</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <label className="shad-filter-field">
            <span>Alert Type</span>
            <Select
              value={toSelectValue(filters.alertType)}
              onValueChange={(v) => setFilters({ ...filters, alertType: fromSelectValue(v) })}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All Types</SelectItem>
                <SelectItem value="Upward">Upward</SelectItem>
                <SelectItem value="Downward">Downward</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <Button type="button" onClick={handleSearch} disabled={loading}>
            Search
          </Button>
        </div>
        <Button type="button" variant="ghost" size="sm" className="h-auto px-2 py-1" onClick={handleClearFilters}>
          × Clear Filters
        </Button>
      </section>

      <section className="alert-history-table-card">
        <div className="alert-history-table-wrap">
          <table className="alert-history-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Asset ID</th>
                <th>Asset Type</th>
                <th>Alert Type</th>
                <th>Previous Valuation</th>
                <th>Current Valuation</th>
                <th>Change %</th>
                <th>Email Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="alert-history-loading-cell">
                    <div className="auth-spinner" />
                  </td>
                </tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="alert-history-empty">No alerts found</td>
                </tr>
              ) : (
                alerts.map((alert) => (
                  <tr key={alert.id}>
                    <td>{formatDateIST(alert.alert_date)}</td>
                    <td>{displayAssetId(alert.valued_asset_id)}</td>
                    <td>{alert.asset_type}</td>
                    <td>
                      <span className={`alert-pill ${alert.alert_type === 'Upward' ? 'upward' : 'downward'}`}>
                        {alert.alert_type}
                      </span>
                    </td>
                    <td>
                      {alert.currency} {parseFloat(alert.previous_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td>
                      {alert.currency} {parseFloat(alert.new_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className={alert.alert_type === 'Upward' ? 'percent-up' : 'percent-down'}>
                      {alert.alert_type === 'Upward' ? '+' : ''}
                      {parseFloat(alert.percentage_change).toFixed(2)}%
                    </td>
                    <td>
                      <span className={`alert-pill ${alert.email_status === 'sent' ? 'sent' : alert.email_status === 'failed' ? 'failed' : 'default'}`}>
                        {alert.email_status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {pagination.total > 0 && (
        <div className="alert-history-pagination-row">
          <div className="alert-history-pagination-text">
            Showing {pagination.offset + 1} to {Math.min(pagination.offset + alerts.length, pagination.total)} of {pagination.total} alerts
          </div>
          <div className="alert-history-pagination-actions">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={loading || currentPage <= 1}
            >
              Previous
            </Button>
            <span>Page {currentPage} of {totalPages}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={loading || currentPage >= totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertHistoryTab;

