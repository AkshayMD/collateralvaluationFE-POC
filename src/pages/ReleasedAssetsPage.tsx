/**
 * Released Assets Page
 * Page showing all released assets
 */
import React, { useState, useEffect, useCallback } from 'react';
import { searchAssets, getAssetById } from '../services/api/assetService';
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
import StatusBadge from '../components/shared/StatusBadge';
import { useAssetTypes } from '../hooks/useAssetTypes';
import { formatTimestampIST } from '../utils/dateUtils';
import './ReleasedAssetsPage.css';
import { displayAssetId } from '../utils/assetId';

const ReleasedAssetsPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [filterAssetType, setFilterAssetType] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);
      const searchParams: any = { status: 'Released' };
      if (filterAssetType) searchParams.assetType = filterAssetType;
      const result = await searchAssets(searchParams);
      setAssets(result.assets || []);
      setError(null);
    } catch (err) {
      console.error('Error loading assets:', err);
      setError('Failed to load released assets');
    } finally {
      setLoading(false);
    }
  }, [filterAssetType]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const { assetTypes } = useAssetTypes();

  const handleViewDetails = async (assetId: string) => {
    try {
      setLoadingDetails(true);
      const assetDetails = await getAssetById(assetId);
      setSelectedAsset(assetDetails);
      setShowDetailsDialog(true);
    } catch (err) {
      console.error('Error loading asset details:', err);
      setError('Failed to load asset details');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleCloseDialog = () => {
    setShowDetailsDialog(false);
    setSelectedAsset(null);
  };

  if (loading) {
    return (
      <div className="released-page">
        <div className="released-loading">
          <div className="auth-spinner" />
          <div className="auth-loading-label">Loading released assets...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="released-page">
      <PageHeader
        title="Released Assets"
        description="Assets that have been released and are no longer being tracked in V-Track for revaluation"
      />

      {error && (
        <div className="released-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close error">
            ×
          </Button>
        </div>
      )}

      <div className="shad-filter-row">
        <label className="shad-filter-field">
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
        <Button type="button" variant="ghost" size="sm" className="h-auto px-2 py-1" onClick={() => setFilterAssetType('')}>
          × Clear Filter
        </Button>
        <div className="shad-filter-count">
          {assets.length} asset{assets.length !== 1 ? 's' : ''} found
        </div>
      </div>

      <section className="released-table-card">
        <div className="released-table-wrap">
          <table className="released-table">
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Asset Type</th>
                <th>Source System</th>
                <th>Source Asset ID</th>
                <th>Status</th>
                <th>Last Valuation Date</th>
                <th>Last Valuation Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.id}>
                  <td>{displayAssetId(asset.valued_asset_id)}</td>
                  <td>{asset.asset_type}</td>
                  <td>{asset.source_system}</td>
                  <td>{asset.source_asset_id}</td>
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
                    {asset.last_valuation_amount
                      ? `${asset.currency} ${parseFloat(asset.last_valuation_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : '-'}
                  </td>
                  <td>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewDetails(asset.id)}
                      title="View Details"
                      disabled={loadingDetails}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
              {assets.length === 0 && (
                <tr>
                  <td colSpan={8} className="released-empty">No released assets found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showDetailsDialog && (
        <div className="released-modal-overlay" onClick={handleCloseDialog} aria-hidden="true">
          <div className="released-modal" onClick={(e) => e.stopPropagation()}>
            <div className="released-modal-header">
              <h3>Released Asset Details</h3>
              <Button type="button" variant="ghost" size="icon" onClick={handleCloseDialog} aria-label="Close">
                ×
              </Button>
            </div>
            <div className="released-modal-body">
              {loadingDetails ? (
                <div className="released-loading-inline">
                  <div className="auth-spinner" />
                </div>
              ) : selectedAsset ? (
                <div className="released-details-grid">
                  <div><span>Asset ID</span><strong>{displayAssetId(selectedAsset.valued_asset_id)}</strong></div>
                  <div><span>Asset Type</span><strong>{selectedAsset.asset_type}</strong></div>
                  <div><span>Source System</span><strong>{selectedAsset.source_system}</strong></div>
                  <div><span>Source Asset ID</span><strong>{selectedAsset.source_asset_id}</strong></div>
                  <div><span>Status</span><div><StatusBadge status={selectedAsset.status} /></div></div>
                  <div><span>Currency</span><strong>{selectedAsset.currency || 'INR'}</strong></div>
                  <div><span>Last Valuation Date</span><strong>{selectedAsset.last_valuation_date ? formatTimestampIST(selectedAsset.last_valuation_date) : '-'}</strong></div>
                  <div><span>Last Valuation Amount</span><strong>{selectedAsset.last_valuation_amount ? `${selectedAsset.currency} ${parseFloat(selectedAsset.last_valuation_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}</strong></div>
                  <div><span>Release Date</span><strong>{selectedAsset.release_date ? formatTimestampIST(selectedAsset.release_date) : '-'}</strong></div>
                  <div><span>Released By</span><strong>{selectedAsset.updated_by || '-'}</strong></div>
                  <div className="full"><span>Release Notes</span><p>{selectedAsset.release_notes || 'No release notes provided'}</p></div>
                </div>
              ) : null}
            </div>
            <div className="released-modal-footer">
              <Button type="button" variant="secondary" onClick={handleCloseDialog}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReleasedAssetsPage;
