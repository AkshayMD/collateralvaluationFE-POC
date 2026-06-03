import React, { useEffect, useMemo, useState } from 'react';
import { searchChangeRequests } from '../services/api/workflowConfigService';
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
import './ChangeRequestsPage.css';

type ChangeRequest = {
  id: number;
  entityType: string;
  entityTypeId: number;
  entityId: number | null;
  actionType: 'CREATE' | 'UPDATE' | 'DELETE';
  status: 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED';
  displayName: string | null;
  workflowId: string;
  workflowInstanceId: string | null;
  createdBy: { id: number; email: string | null };
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
};

type SortByKey =
  | 'createdAt'
  | 'updatedAt'
  | 'status'
  | 'entityType'
  | 'actionType'
  | 'displayName'
  | 'createdByEmail';

const ENTITY_TYPES = ['', 'asset', 'asset_type', 'email_template'];
const ACTION_TYPES = ['', 'CREATE', 'UPDATE', 'DELETE'];
const STATUS_TYPES = ['', 'PENDING', 'IN_PROGRESS', 'APPROVED', 'REJECTED'];

const ChangeRequestsPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    items: ChangeRequest[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  }>({
    items: [],
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  const [filters, setFilters] = useState({
    searchText: '',
    entityType: '',
    actionType: '',
    status: '',
    hasRemarks: '',
    startDate: '',
    endDate: '',
  });

  const [query, setQuery] = useState({
    page: 1,
    limit: 20,
    sortBy: 'createdAt' as SortByKey,
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const requestPayload = useMemo(() => {
    const payload: Record<string, unknown> = {};
    if (filters.searchText.trim()) payload.searchText = filters.searchText.trim();
    if (filters.entityType) payload.entityType = filters.entityType;
    if (filters.actionType) payload.actionType = filters.actionType;
    if (filters.status) payload.status = filters.status;
    if (filters.hasRemarks === 'true') payload.hasRemarks = true;
    if (filters.hasRemarks === 'false') payload.hasRemarks = false;
    if (filters.startDate || filters.endDate) {
      payload.dateRange = {};
      if (filters.startDate) {
        (payload.dateRange as Record<string, string>).startDate = `${filters.startDate}T00:00:00`;
      }
      if (filters.endDate) {
        (payload.dateRange as Record<string, string>).endDate = `${filters.endDate}T23:59:59`;
      }
    }
    return payload;
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await searchChangeRequests(requestPayload, query);
      setData({
        items: response?.items || [],
        page: response?.page || query.page,
        limit: response?.limit || query.limit,
        total: response?.total || 0,
        totalPages: response?.totalPages || 1,
        hasNext: Boolean(response?.hasNext),
        hasPrev: Boolean(response?.hasPrev),
      });
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || 'Failed to load change requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  /** Reset to page 1 and refetch (via useEffect). Used for keyword Search and after criterion changes. */
  const bumpQueryPage = () => {
    setQuery((prev) => ({ ...prev, page: 1 }));
  };

  const applyFilters = () => {
    bumpQueryPage();
  };

  const onCriterionChange = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    bumpQueryPage();
  };

  const clearFilters = () => {
    setFilters({
      searchText: '',
      entityType: '',
      actionType: '',
      status: '',
      hasRemarks: '',
      startDate: '',
      endDate: '',
    });
    setQuery((prev) => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortKey: SortByKey) => {
    setQuery((prev) => ({
      ...prev,
      page: 1,
      sortBy: sortKey,
      sortOrder: prev.sortBy === sortKey ? (prev.sortOrder === 'asc' ? 'desc' : 'asc') : 'asc',
    }));
  };

  const SortIndicator = ({ sortKey }: { sortKey: SortByKey }) => {
    const active = query.sortBy === sortKey;
    return (
      <span className={`change-requests-sort-icon ${active ? 'active' : ''}`} aria-hidden>
        {active ? (query.sortOrder === 'asc' ? '↑' : '↓') : '↕'}
      </span>
    );
  };

  return (
    <div className="change-requests-page">
      <PageHeader
        title="Change Requests"
        description="View and filter all maker-checker change requests across entities and actions."
      />

      {error && (
        <div className="change-requests-alert error" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close">
            ×
          </Button>
        </div>
      )}

      <section className="change-requests-card change-requests-filters-card">
        <h3 className="change-requests-filters-title">Filters</h3>

        <div className="change-requests-search-row">
          <Input
            type="search"
            className="change-requests-keywords-input"
            value={filters.searchText}
            onChange={(e) => setFilters((prev) => ({ ...prev, searchText: e.target.value }))}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            placeholder="Search keywords (name, email, id…)"
            aria-label="Search keywords"
          />
          <Button type="button" onClick={applyFilters} disabled={loading}>
            Search
          </Button>
        </div>

        <div className="change-requests-filters-full-line" role="group" aria-label="Filter criteria">
          <label className="change-requests-field change-requests-field--fill">
            <span>Start</span>
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => onCriterionChange('startDate', e.target.value)}
            />
          </label>
          <label className="change-requests-field change-requests-field--fill">
            <span>End</span>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => onCriterionChange('endDate', e.target.value)}
            />
          </label>
          <label className="change-requests-field change-requests-field--fill">
            <span>Entity</span>
            <Select
              value={toSelectValue(filters.entityType)}
              onValueChange={(v) => onCriterionChange('entityType', fromSelectValue(v))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {ENTITY_TYPES.filter(Boolean).map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="change-requests-field change-requests-field--fill">
            <span>Status</span>
            <Select
              value={toSelectValue(filters.status)}
              onValueChange={(v) => onCriterionChange('status', fromSelectValue(v))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {STATUS_TYPES.filter(Boolean).map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="change-requests-field change-requests-field--fill">
            <span>Action</span>
            <Select
              value={toSelectValue(filters.actionType)}
              onValueChange={(v) => onCriterionChange('actionType', fromSelectValue(v))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {ACTION_TYPES.filter(Boolean).map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="change-requests-field change-requests-field--fill">
            <span>Remarks</span>
            <Select
              value={toSelectValue(filters.hasRemarks)}
              onValueChange={(v) => onCriterionChange('hasRemarks', fromSelectValue(v))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                <SelectItem value="true">Yes</SelectItem>
                <SelectItem value="false">No</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <Button type="button" variant="ghost" size="sm" className="h-auto shrink-0 px-2 py-1" onClick={clearFilters} disabled={loading}>
            × Clear
          </Button>
        </div>
      </section>

      <section className="change-requests-card">
        <div className="change-requests-list-head">
          <h3>Results</h3>
          <div className="change-requests-controls">
            <label className="flex items-center gap-2">
              Rows
              <Select
                value={String(query.limit)}
                onValueChange={(v) => setQuery((prev) => ({ ...prev, limit: Number(v), page: 1 }))}
              >
                <SelectTrigger size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 20, 50, 100].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="change-requests-loading">
            <div className="auth-spinner" />
          </div>
        ) : (
          <div className="change-requests-table-wrap">
            <table className="change-requests-table">
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className="change-requests-th-sort"
                      onClick={() => handleSort('entityType')}
                      aria-sort={
                        query.sortBy === 'entityType'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>Entity</span>
                      <SortIndicator sortKey="entityType" />
                    </button>
                  </th>
                  <th className="change-requests-th-static">Entity ID</th>
                  <th>
                    <button
                      type="button"
                      className="change-requests-th-sort"
                      onClick={() => handleSort('actionType')}
                      aria-sort={
                        query.sortBy === 'actionType'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>Action</span>
                      <SortIndicator sortKey="actionType" />
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="change-requests-th-sort"
                      onClick={() => handleSort('status')}
                      aria-sort={
                        query.sortBy === 'status'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>Status</span>
                      <SortIndicator sortKey="status" />
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="change-requests-th-sort"
                      onClick={() => handleSort('displayName')}
                      aria-sort={
                        query.sortBy === 'displayName'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>Display Name</span>
                      <SortIndicator sortKey="displayName" />
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="change-requests-th-sort"
                      onClick={() => handleSort('createdByEmail')}
                      aria-sort={
                        query.sortBy === 'createdByEmail'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>Created By</span>
                      <SortIndicator sortKey="createdByEmail" />
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="change-requests-th-sort"
                      onClick={() => handleSort('createdAt')}
                      aria-sort={
                        query.sortBy === 'createdAt'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>Created At</span>
                      <SortIndicator sortKey="createdAt" />
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="change-requests-th-sort"
                      onClick={() => handleSort('updatedAt')}
                      aria-sort={
                        query.sortBy === 'updatedAt'
                          ? query.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <span>Updated At</span>
                      <SortIndicator sortKey="updatedAt" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.entityType}</td>
                    <td>{item.entityId ?? '—'}</td>
                    <td>{item.actionType}</td>
                    <td>
                      <span className={`change-requests-pill ${item.status.toLowerCase()}`}>{item.status}</span>
                    </td>
                    <td>{item.displayName || '—'}</td>
                    <td>{item.createdBy?.email || item.createdBy?.id || '—'}</td>
                    <td>{formatTimestampIST(item.createdAt)}</td>
                    <td>{formatTimestampIST(item.updatedAt)}</td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="change-requests-empty">
                      No change requests found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="change-requests-pagination">
          <span>
            Page {data.page} of {data.totalPages} • Total {data.total}
          </span>
          <div className="change-requests-page-actions">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!data.hasPrev || loading}
              onClick={() => setQuery((prev) => ({ ...prev, page: Math.max(prev.page - 1, 1) }))}
            >
              Prev
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!data.hasNext || loading}
              onClick={() => setQuery((prev) => ({ ...prev, page: prev.page + 1 }))}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ChangeRequestsPage;
