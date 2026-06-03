/**
 * Audit Log Page
 * Admin interface for viewing and searching audit logs
 */
import React, { useState, useCallback, useEffect } from 'react';
import { searchAuditLogs, exportAuditLogs } from '../services/api/auditService';
import { PageHeader } from '@/shared/components/PageHeader';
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
import { formatTimestampIST } from '../utils/dateUtils';
import './AuditLogPage.css';

const EVENT_CATEGORIES = ['Valuation', 'Configuration', 'Notification', 'LOS', 'User', 'System'];

const ENTITY_TYPES = [
  'Asset Reference',
  'User',
  'Asset Type Config',
  'Gold Config',
  'Equity Price',
  'Currency',
  'Email Config',
  'Email Template',
  'Recipient List',
  'System Task',
];

const EVENT_TYPES = [
  'VALUATION_CREATED',
  'VALUATION_UPDATED',
  'ASSET_CREATED',
  'ASSET_UPDATED',
  'ASSET_RELEASED',
  'ASSET_TYPE_CONFIG_UPDATED',
  'GOLD_RATE_UPDATED',
  'STOCK_PRICE_UPDATED',
  'CURRENCY_CONFIG_UPDATED',
  'EMAIL_CONFIG_UPDATED',
  'EMAIL_TEMPLATE_CREATED',
  'EMAIL_TEMPLATE_UPDATED',
  'EMAIL_TEMPLATE_DELETED',
  'RECIPIENT_LIST_UPDATED',
  'LOS_UPLOAD',
  'DISCREPANCY_REPORT_GENERATED',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_ROLE_ASSIGNED',
  'USER_DEACTIVATED',
  'EMAIL_SENT',
  'EMAIL_FAILED',
  'DAILY_RECALCULATION_RUN',
  'REMINDER_SENT',
  'ALERT_TRIGGERED',
];

type AuditLogRow = {
  id: string;
  event_timestamp: string;
  event_category: string;
  event_type: string;
  entity_type?: string;
  entity_id?: string;
  actor_email?: string;
  actor_id?: string;
  changes_summary?: { action?: string };
  before_state?: unknown;
  after_state?: unknown;
  additional_context?: unknown;
};

const getCategoryClass = (category: string) => {
  const map: Record<string, string> = {
    Valuation: 'valuation',
    Configuration: 'configuration',
    Notification: 'notification',
    LOS: 'los',
    User: 'user',
    System: 'system',
  };
  return map[category] || 'default';
};

const AuditLogPage = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [pagination, setPagination] = useState({ total: 0, limit: 100, offset: 0, hasMore: false });
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    category: '',
    eventType: '',
    entityType: '',
    entityId: '',
    actorEmail: '',
    searchText: '',
  });

  const loadLogs = useCallback(
    async (offsetOverride: number | null = null, limitOverride: number | null = null) => {
      try {
        setLoading(true);
        setError(null);

        const offset = offsetOverride !== null ? offsetOverride : pagination.offset;
        const limit = limitOverride !== null ? limitOverride : pagination.limit;

        const data = await searchAuditLogs({
          ...filters,
          limit,
          offset,
        });

        setLogs(data.logs || []);
        setPagination((prev) => ({
          ...prev,
          ...(data.pagination || {}),
          offset,
          limit,
        }));
      } catch (err) {
        console.error('Error loading audit logs:', err);
        setError('Failed to load audit logs');
      } finally {
        setLoading(false);
      }
    },
    [filters, pagination.limit, pagination.offset],
  );

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters({ ...filters, [field]: value });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleSearch = () => {
    loadLogs(0);
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      startDate: '',
      endDate: '',
      category: '',
      eventType: '',
      entityType: '',
      entityId: '',
      actorEmail: '',
      searchText: '',
    };
    setFilters(clearedFilters);
    setLogs([]);
    setPagination({ total: 0, limit: 100, offset: 0, hasMore: false });
  };

  useEffect(() => {
    const handleGlobalKeyPress = (e: KeyboardEvent) => {
      if (
        e.key === 'Enter' &&
        e.target instanceof HTMLElement &&
        e.target.tagName !== 'INPUT' &&
        e.target.tagName !== 'TEXTAREA' &&
        e.target.tagName !== 'SELECT' &&
        !e.target.isContentEditable
      ) {
        e.preventDefault();
        loadLogs(0);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyPress);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyPress);
    };
  }, [loadLogs]);

  const handleExport = async () => {
    try {
      await exportAuditLogs(filters);
    } catch (err) {
      console.error('Export error:', err);
      setError('Failed to export audit logs');
    }
  };

  const currentPage = Math.max(1, Math.floor(pagination.offset / pagination.limit) + 1);
  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / pagination.limit));

  const goToPage = (page: number) => {
    const newOffset = (page - 1) * pagination.limit;
    loadLogs(newOffset);
  };

  const handleViewDetails = (log: AuditLogRow) => {
    setSelectedLog(log);
    setDetailsDialogOpen(true);
  };

  const handleCloseDetails = () => {
    setDetailsDialogOpen(false);
    setSelectedLog(null);
  };

  const formatJson = (json: unknown) => {
    if (json === undefined || json === null) return 'N/A';
    try {
      return JSON.stringify(json, null, 2);
    } catch {
      return String(json);
    }
  };

  return (
    <div className="audit-page">
      <PageHeader title="Audit Logs" />

      <section className="audit-filter-card">
        <div className="audit-filter-grid">
          <div className="audit-field span-3">
            <label htmlFor="audit-start">Start Date</label>
            <Input
              id="audit-start"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
          <div className="audit-field span-3">
            <label htmlFor="audit-end">End Date</label>
            <Input
              id="audit-end"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>
          <div className="audit-field span-2">
            <label htmlFor="audit-cat">Category</label>
            <Select
              value={toSelectValue(filters.category)}
              onValueChange={(v) => handleFilterChange('category', fromSelectValue(v))}
            >
              <SelectTrigger id="audit-cat" className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {EVENT_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="audit-field span-2">
            <label htmlFor="audit-entity">Entity Type</label>
            <Select
              value={toSelectValue(filters.entityType)}
              onValueChange={(v) => handleFilterChange('entityType', fromSelectValue(v))}
            >
              <SelectTrigger id="audit-entity" className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {ENTITY_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="audit-field span-2">
            <label htmlFor="audit-event">Event Type</label>
            <Select
              value={toSelectValue(filters.eventType)}
              onValueChange={(v) => handleFilterChange('eventType', fromSelectValue(v))}
            >
              <SelectTrigger id="audit-event" className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {EVENT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="audit-field span-3">
            <label htmlFor="audit-email">User Email</label>
            <Input
              id="audit-email"
              type="text"
              value={filters.actorEmail}
              onChange={(e) => handleFilterChange('actorEmail', e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
          </div>
          <div className="audit-field span-3">
            <label htmlFor="audit-search">Search Text</label>
            <Input
              id="audit-search"
              type="text"
              value={filters.searchText}
              onChange={(e) => handleFilterChange('searchText', e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
          </div>
          <div className="audit-field span-6">
            <div className="audit-actions">
              <Button type="button" onClick={handleSearch}>
                Search
              </Button>
              <Button type="button" variant="secondary" onClick={handleClearFilters}>
                Clear Filters
              </Button>
              <Button type="button" variant="secondary" onClick={handleExport}>
                Export
              </Button>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="audit-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" className="audit-alert-dismiss" onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </Button>
        </div>
      )}

      {loading ? (
        <div className="audit-loading">
          <div className="auth-spinner" />
        </div>
      ) : logs.length > 0 ? (
        <>
          <section className="audit-table-card">
            <div className="audit-table-wrap">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Category</th>
                    <th>Event Type</th>
                    <th>Entity</th>
                    <th>User</th>
                    <th>Summary</th>
                    <th style={{ textAlign: 'center' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td>{formatTimestampIST(log.event_timestamp)}</td>
                      <td>
                        <span className={`audit-cat audit-cat-${getCategoryClass(log.event_category)}`}>
                          {log.event_category}
                        </span>
                      </td>
                      <td>
                        <div className="cell-ellipsis cell-ellipsis-md" title={log.event_type}>
                          {log.event_type}
                        </div>
                      </td>
                      <td>
                        <div
                          className="cell-ellipsis cell-ellipsis-md"
                          title={`${log.entity_type || ''}${log.entity_id ? ` #${log.entity_id}` : ''}`}
                        >
                          {log.entity_type}
                          {log.entity_id && ` #${log.entity_id}`}
                        </div>
                      </td>
                      <td>
                        <div
                          className="cell-ellipsis"
                          title={log.actor_email || log.actor_id || 'System'}
                        >
                          {log.actor_email || log.actor_id || 'System'}
                        </div>
                      </td>
                      <td>
                        <div className="cell-ellipsis cell-ellipsis-sm" title={log.changes_summary?.action || 'N/A'}>
                          {log.changes_summary?.action || 'N/A'}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <Button type="button" variant="outline" size="sm" onClick={() => handleViewDetails(log)} title="View details">
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {pagination.total > 0 && (
            <div className="audit-pagination-wrap">
              <Button type="button" variant="secondary" size="sm" onClick={() => goToPage(1)} disabled={currentPage <= 1}>
                {'<<'}
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => goToPage(currentPage - 1)} disabled={currentPage <= 1}>
                {'<'}
              </Button>
              <span className="audit-page-info">
                Page {currentPage} / {totalPages}
              </span>
              <Button type="button" variant="secondary" size="sm" onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= totalPages}>
                {'>'}
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => goToPage(totalPages)} disabled={currentPage >= totalPages}>
                {'>>'}
              </Button>
            </div>
          )}
        </>
      ) : (
        !loading && (
          <div className="audit-empty-card">
            Enter search filters and click &quot;Search&quot; to view audit logs
          </div>
        )
      )}

      {detailsDialogOpen && selectedLog && (
        <div className="audit-modal-overlay" role="presentation" onClick={handleCloseDetails}>
          <div className="audit-modal" role="dialog" aria-modal="true" aria-labelledby="audit-detail-title" onClick={(e) => e.stopPropagation()}>
            <div className="audit-modal-header">
              <div>
                <h2 id="audit-detail-title">Audit Log Details</h2>
                <p className="audit-modal-sub">{formatTimestampIST(selectedLog.event_timestamp)}</p>
              </div>
              <Button type="button" variant="ghost" size="icon" onClick={handleCloseDetails} aria-label="Close dialog">
                ×
              </Button>
            </div>
            <div className="audit-modal-body">
              <div className="audit-detail-grid">
                <div>
                  <span className="label">Category</span>
                  <span className={`audit-cat audit-cat-${getCategoryClass(selectedLog.event_category)}`} style={{ alignSelf: 'flex-start' }}>
                    {selectedLog.event_category}
                  </span>
                </div>
                <div>
                  <span className="label">Event Type</span>
                  <span className="value">{selectedLog.event_type}</span>
                </div>
                <div>
                  <span className="label">Entity</span>
                  <span className="value">
                    {selectedLog.entity_type}
                    {selectedLog.entity_id && ` #${selectedLog.entity_id}`}
                  </span>
                </div>
                <div>
                  <span className="label">User</span>
                  <span className="value">{selectedLog.actor_email || selectedLog.actor_id || 'System'}</span>
                </div>
                {selectedLog.changes_summary?.action && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <span className="label">Summary</span>
                    <span className="value">{selectedLog.changes_summary.action}</span>
                  </div>
                )}
              </div>

              <div className="audit-json-block">
                <h4>Before State</h4>
                <pre className="audit-json-pre">{formatJson(selectedLog.before_state)}</pre>
              </div>

              <div className="audit-json-block">
                <h4>After State</h4>
                <pre className="audit-json-pre">{formatJson(selectedLog.after_state)}</pre>
              </div>

              {selectedLog.additional_context && (
                <div className="audit-json-block">
                  <h4>Additional Context</h4>
                  <pre className="audit-json-pre">{formatJson(selectedLog.additional_context)}</pre>
                </div>
              )}
            </div>
            <div className="audit-modal-footer">
              <Button type="button" variant="secondary" onClick={handleCloseDetails}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogPage;
