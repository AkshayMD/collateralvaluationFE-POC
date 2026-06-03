/**
 * Active Assets Page
 * Page showing all active assets
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getAssetsByStatus, getDueAssets, getOverdueAssets, getStatusSummary } from '../services/api/statusService';
import { useAssetTypes } from '../hooks/useAssetTypes';
import StatusBadge from '../components/shared/StatusBadge';
import ManualValuationForm from '../components/shared/ManualValuationForm';
import { formatDateIST, formatTimestampIST } from '../utils/dateUtils';
import AddIcon from '@mui/icons-material/Add';
import CreateAssetForm from './CreateAssetForm';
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
import './ActiveAssetsPage.css';
import { Upload } from 'lucide-react';
import { UploadAssetDialog } from '../components/shared/UploadAssetDialog';
import { displayAssetId } from '../utils/assetId';

const formatLtvRatio = (value: any) => {
  if (value === null || value === undefined || value === '') return 'Not available';
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `${numericValue.toFixed(2)}%` : 'Not available';
};

/** List views may omit valuation_category or use camelCase — treat missing as eligible; hide only when explicitly not manual. */
const showUpdateValuationForRow = (asset: any) => {
  if (asset?.status === 'Released') return false;
  const raw = asset?.valuation_category ?? asset?.valuationCategory;
  if (raw == null || String(raw).trim() === '') return true;
  return String(raw).trim().toLowerCase() === 'manual valuation';
};

const PAGE_SIZE = 10;
const TABLE_SKELETON_ROWS = 8;

const ActiveAssetsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [filterAssetType, setFilterAssetType] = useState('');
  const [filterAssetId, setFilterAssetId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [showValuationDialog, setShowValuationDialog] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [filteredTotalCount, setFilteredTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [pageOffset, setPageOffset] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  /** null | create | edit — single modal for Add / Edit asset wizard */
  const [assetFormModal, setAssetFormModal] = useState<
    null | { type: 'create' } | { type: 'edit'; assetId: string }
  >(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

  const loadStatusSummary = useCallback(async () => {
    try {
      const summary = await getStatusSummary();
      const total = (summary?.totals?.active || 0) +
        (summary?.totals?.due || 0) +
        (summary?.totals?.overdue || 0);
      setTotalCount(total);
    } catch (err) {
      console.error('Error loading status summary:', err);
    }
  }, []);

  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);
      const selectedStatus = filterStatus || 'All';
      const offset = (currentPage - 1) * PAGE_SIZE;
      const assetsPromise =
        selectedStatus === 'Due'
          ? getDueAssets(filterAssetType || null, PAGE_SIZE, offset)
          : selectedStatus === 'Overdue'
            ? getOverdueAssets(filterAssetType || null, PAGE_SIZE, offset)
            : getAssetsByStatus(selectedStatus, filterAssetType || null, PAGE_SIZE, offset);

      const assetsResponse = await assetsPromise;

      const combined = Array.isArray(assetsResponse)
        ? assetsResponse
        : (assetsResponse?.assets || []);
      const uniqueAssets = Array.from(
        new Map(combined.map((asset: any) => [asset.id, asset])).values()
      ) as any[];

      let filteredAssets = uniqueAssets;
      if (filterAssetId) {
        const searchTerm = filterAssetId.toLowerCase();
        filteredAssets = uniqueAssets.filter((asset: any) =>
          displayAssetId(asset.valued_asset_id)?.toLowerCase().includes(searchTerm)
        );
      }

      setAssets(filteredAssets);
      const resolvedTotalCount = Array.isArray(assetsResponse)
        ? filteredAssets.length
        : (assetsResponse?.total ?? assetsResponse?.count ?? filteredAssets.length);
      setFilteredTotalCount(resolvedTotalCount);
      setHasNextPage(Boolean(!Array.isArray(assetsResponse) && assetsResponse?.hasNext));
      setPageOffset(Array.isArray(assetsResponse) ? offset : (assetsResponse?.offset ?? offset));
      setPageCount(Array.isArray(assetsResponse) ? filteredAssets.length : (assetsResponse?.count ?? filteredAssets.length));
      setError(null);
    } catch (err) {
      console.error('Error loading assets:', err);
      setError('Failed to load active assets');
    } finally {
      setLoading(false);
    }
  }, [currentPage, filterAssetId, filterAssetType, filterStatus]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  useEffect(() => {
    loadStatusSummary();
  }, [loadStatusSummary]);

  useEffect(() => {
    const st = location.state as { openCreateAsset?: boolean; openEditAsset?: string } | null;
    if (st?.openCreateAsset) {
      setAssetFormModal({ type: 'create' });
      navigate(location.pathname, { replace: true, state: {} });
    } else if (st?.openEditAsset) {
      const id = String(st.openEditAsset).trim();
      if (id) setAssetFormModal({ type: 'edit', assetId: id });
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterAssetId, filterAssetType, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredTotalCount / PAGE_SIZE));
  const hasPreviousPage = currentPage > 1;

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const pageStart = pageCount === 0 ? 0 : pageOffset + 1;
  const pageEnd = pageCount === 0 ? 0 : pageOffset + pageCount;

  const handleUpdateValuation = (asset: any) => {
    setSelectedAsset(asset);
    setShowValuationDialog(true);
  };

  const handleEditAsset = (e: React.MouseEvent, asset: any) => {
    e.stopPropagation();
    setAssetFormModal({ type: 'edit', assetId: asset.id });
  };

  const handleValuationSuccess = (meta?: { staged?: boolean }) => {
    if (meta?.staged) {
      loadAssets();
      loadStatusSummary();
      return;
    }
    setShowValuationDialog(false);
    setSelectedAsset(null);
    loadAssets();
    loadStatusSummary();
  };

  const { assetTypes } = useAssetTypes();

  return (
    <div className="active-assets-page">
      <PageHeader title="Active Assets" />

      {error && (
        <div className="active-assets-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close error">
            ×
          </Button>
        </div>
      )}

      <section className="active-assets-card">
        <div className="active-assets-card-header">
          <h2>Filters</h2>
          <div className="active-assets-filters-actions">
            <Button type="button" className="gap-1.5" onClick={() => setUploadDialogOpen(true)}>
              <Upload />
              Upload Asset
            </Button>
            <Button type="button" className="gap-1.5" onClick={() => setAssetFormModal({ type: 'create' })}>
              <AddIcon sx={{ fontSize: 18, flexShrink: 0 }} aria-hidden />
              Add Asset
            </Button>
            <span className="active-assets-chip">Asset Monitoring</span>
          </div>
        </div>
        <div className="active-assets-divider" />
        <div className="active-assets-filters-row">
          <label className="active-assets-field">
            <span>Asset ID</span>
            <Input
              className="active-assets-input"
              value={filterAssetId}
              onChange={(e) => setFilterAssetId(e.target.value)}
              placeholder="Search by Asset ID"
            />
          </label>
          <label className="active-assets-field">
            <span>Status</span>
            <Select value={toSelectValue(filterStatus)} onValueChange={(v) => setFilterStatus(fromSelectValue(v))}>
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Due">Due</SelectItem>
                <SelectItem value="Overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <label className="active-assets-field">
            <span>Filter by Asset Type</span>
            <Select value={toSelectValue(filterAssetType)} onValueChange={(v) => setFilterAssetType(fromSelectValue(v))}>
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All Types</SelectItem>
                {assetTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-auto shrink-0 px-2 py-1"
            onClick={() => {
              setFilterAssetType('');
              setFilterAssetId('');
              setFilterStatus('');
            }}
          >
            × Clear Filters
          </Button>
          <div className="active-assets-count">
            {loading
              ? 'Loading assets...'
              : `${filteredTotalCount} asset${filteredTotalCount !== 1 ? 's' : ''} found (Total: ${totalCount})`}
          </div>
        </div>
      </section>

      <section className="active-assets-table-card">
        <div className="active-assets-table-wrap">
          <table className="active-assets-table">
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Asset Type</th>
                <th>Status</th>
                <th>Last Valuation Date</th>
                <th>Next Valuation Date</th>
                <th>Last Valuation Amount</th>
                <th>LTV Ratio (%)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: TABLE_SKELETON_ROWS }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="active-assets-skeleton-row">
                    <td><div className="active-assets-skeleton-line" /></td>
                    <td><div className="active-assets-skeleton-line" /></td>
                    <td><div className="active-assets-skeleton-badge" /></td>
                    <td><div className="active-assets-skeleton-line" /></td>
                    <td><div className="active-assets-skeleton-line" /></td>
                    <td><div className="active-assets-skeleton-line" /></td>
                    <td><div className="active-assets-skeleton-line" /></td>
                    <td><div className="active-assets-skeleton-actions" /></td>
                  </tr>
                ))
                : assets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="active-assets-row"
                    onClick={() => navigate(`/asset/${asset.id}`)}
                  >
                    <td>{displayAssetId(asset.valued_asset_id)}</td>
                    <td>{asset.asset_type}</td>
                    <td>
                      <StatusBadge
                        status={asset.calculatedStatus || asset.status}
                        daysOverdue={asset.daysOverdue}
                        daysUntilDue={asset.daysUntilDue}
                      />
                    </td>
                    <td>
                      {asset.last_valuation_date
                        ? formatTimestampIST(asset.last_valuation_date)
                        : '-'}
                    </td>
                    <td>
                      {asset.next_valuation_date
                        ? formatDateIST(asset.next_valuation_date)
                        : '-'}
                    </td>
                    <td>
                      {asset.last_valuation_amount
                        ? `${parseFloat(asset.last_valuation_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'}
                    </td>
                    <td>{formatLtvRatio(asset.ltvRatio ?? asset.ltv_ratio)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="active-assets-actions">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => handleEditAsset(e, asset)}
                          title="Edit Asset"
                        >
                          Edit
                        </Button>
                        {showUpdateValuationForRow(asset) ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="border-amber-200 text-amber-900 hover:bg-amber-50"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdateValuation(asset);
                            }}
                            title="Update Valuation"
                          >
                            Update Valuation
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              {!loading && assets.length === 0 && (
                <tr>
                  <td colSpan={8} className="active-assets-empty">
                    No active assets found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="active-assets-pagination">
          <div className="active-assets-pagination-info">
            Showing {pageStart}-{pageEnd} of {filteredTotalCount}
          </div>
          <div className="active-assets-pagination-controls">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={loading || !hasPreviousPage}
            >
              Previous
            </Button>
            <span className="active-assets-pagination-page">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={loading || !hasNextPage}
            >
              Next
            </Button>
          </div>
        </div>
      </section>

      {showValuationDialog && selectedAsset && (
        <ManualValuationForm
          asset={selectedAsset}
          open={showValuationDialog}
          onClose={() => {
            setShowValuationDialog(false);
            setSelectedAsset(null);
          }}
          onSuccess={handleValuationSuccess}
        />
      )}

      {assetFormModal && (
        <CreateAssetForm
          key={assetFormModal.type === 'edit' ? assetFormModal.assetId : 'create'}
          assetId={assetFormModal.type === 'edit' ? assetFormModal.assetId : undefined}
          onDismiss={() => setAssetFormModal(null)}
          onSuccess={(assetId, meta) => {
            loadAssets();
            loadStatusSummary();
            if (meta?.staged) {
              return;
            }
            setAssetFormModal(null);
            if (assetId != null && String(assetId).length > 0) {
              navigate(`/asset/${assetId}`);
            }
          }}
        />
      )}
      <UploadAssetDialog
        open={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        onSuccess={() => {
          loadAssets();
          loadStatusSummary();
        }}
      />
    </div>
  );
};

export default ActiveAssetsPage;

