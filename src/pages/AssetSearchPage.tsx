/**
 * Asset Search Page
 * Enhanced search with filters and results display
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { canManageAssets } from '../utils/authorization';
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
import { searchAssets } from '../services/api/assetService';
import { useAssetTypes } from '../hooks/useAssetTypes';
import StatusBadge from '../components/shared/StatusBadge';
import ManualValuationForm from '../components/shared/ManualValuationForm';
import { formatDateIST, formatTimestampIST } from '../utils/dateUtils';
import './AssetSearchPage.css';
import { displayAssetId } from '../utils/assetId';

const AssetSearchPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [assets, setAssets] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showValuationDialog, setShowValuationDialog] = useState(false);
  const { assetTypes } = useAssetTypes();

  const [filters, setFilters] = useState({
    valuedAssetId: searchParams.get('valuedAssetId') || '',
    sourceSystem: searchParams.get('sourceSystem') || '',
    sourceAssetId: searchParams.get('sourceAssetId') || '',
    assetType: searchParams.get('assetType') || '',
    status: searchParams.get('status') || '',
    q: searchParams.get('q') || '',
  });

  const handleFilterChange = (field, value) => {
    setFilters({ ...filters, [field]: value });
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      valuedAssetId: '',
      sourceSystem: '',
      sourceAssetId: '',
      assetType: '',
      status: '',
      q: '',
    };
    setFilters(clearedFilters);
    setAssets([]);
    setHasSearched(false);
    setError(null);
  };

  const handleSearch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setHasSearched(true);

      const searchParams = {
        valuedAssetId: filters.valuedAssetId || filters.q,
        sourceSystem: filters.sourceSystem,
        sourceAssetId: filters.sourceAssetId || filters.q,
        assetType: filters.assetType,
        status: filters.status,
      };

      // Remove empty params
      Object.keys(searchParams).forEach(key => {
        if (!searchParams[key]) delete searchParams[key];
      });

      // Allow search with no parameters (will return all assets)
      const result = await searchAssets(searchParams);
      setAssets(result.assets || []);
    } catch (error) {
      console.error('Search error:', error);
      console.error('Error response:', error.response?.data);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to search assets';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    // If there's a query param, search automatically
    const q = searchParams.get('q');
    const valuedAssetId = searchParams.get('valuedAssetId');
    const sourceSystem = searchParams.get('sourceSystem');
    const sourceAssetId = searchParams.get('sourceAssetId');
    const assetType = searchParams.get('assetType');
    const status = searchParams.get('status');

    // Check if any search parameter is present
    if (q || valuedAssetId || sourceSystem || sourceAssetId || assetType || status) {
      // Build search params from URL - only include non-empty values
      const urlSearchParams: Record<string, string> = {};

      if (valuedAssetId) {
        urlSearchParams.valuedAssetId = valuedAssetId;
      } else if (q) {
        urlSearchParams.valuedAssetId = q;
      }

      if (sourceSystem) {
        urlSearchParams.sourceSystem = sourceSystem;
      }

      if (sourceAssetId) {
        urlSearchParams.sourceAssetId = sourceAssetId;
      } else if (q && !valuedAssetId) {
        urlSearchParams.sourceAssetId = q;
      }

      if (assetType) {
        urlSearchParams.assetType = assetType;
      }

      if (status) {
        urlSearchParams.status = status;
      }

      // Only search if we have at least one parameter
      if (Object.keys(urlSearchParams).length > 0) {
        setLoading(true);
        setHasSearched(true);
        searchAssets(urlSearchParams)
          .then(result => {
            setAssets(result.assets || []);
            setError(null);
          })
          .catch(error => {
            console.error('Search error:', error);
            const errorMessage = error.response?.data?.message ||
              error.response?.data?.error ||
              'Failed to search assets';
            setError(errorMessage);
            setAssets([]);
          })
          .finally(() => {
            setLoading(false);
          });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleViewAsset = (assetId) => {
    navigate(`/asset/${assetId}`);
  };

  const handleUpdateValuation = (asset) => {
    setSelectedAsset(asset);
    setShowValuationDialog(true);
  };

  const handleValuationSuccess = (meta?: { staged?: boolean }) => {
    if (meta?.staged) {
      handleSearch();
      return;
    }
    setShowValuationDialog(false);
    setSelectedAsset(null);
    handleSearch();
  };

  const isCreditOrAdmin = canManageAssets(user);

  return (
    <div className="asset-search-page">
      <PageHeader title="Search Assets" />

      <section className="asset-search-filter-card">
        <div className="shad-filter-row">
          <label className="shad-filter-field">
            <span>Asset ID</span>
            <Input
              value={filters.valuedAssetId}
              onChange={(e) => handleFilterChange('valuedAssetId', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
          <label className="shad-filter-field">
            <span>Source System</span>
            <Input
              value={filters.sourceSystem}
              onChange={(e) => handleFilterChange('sourceSystem', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
          <label className="shad-filter-field">
            <span>Source Asset ID</span>
            <Input
              value={filters.sourceAssetId}
              onChange={(e) => handleFilterChange('sourceAssetId', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
          <label className="shad-filter-field">
            <span>Asset Type</span>
            <Select
              value={toSelectValue(filters.assetType)}
              onValueChange={(v) => handleFilterChange('assetType', fromSelectValue(v))}
            >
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
          <label className="shad-filter-field">
            <span>Status</span>
            <Select
              value={toSelectValue(filters.status)}
              onValueChange={(v) => handleFilterChange('status', fromSelectValue(v))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Released">Released</SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>
        <div className="shad-filter-row">
          <Button type="button" onClick={handleSearch} disabled={loading}>
            Search
          </Button>
          <Button type="button" variant="secondary" onClick={handleClearFilters} disabled={loading}>
            × Clear Filters
          </Button>
        </div>
      </section>

      {error && (
        <div className="asset-search-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close error">
            ×
          </Button>
        </div>
      )}

      {loading ? (
        <div className="asset-search-loading">
          <div className="auth-spinner" />
        </div>
      ) : hasSearched && assets.length > 0 ? (
        <section className="asset-search-table-card">
          <div className="asset-search-table-wrap">
            <table className="asset-search-table">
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
                {assets.map((asset) => (
                  <tr key={asset.id} className="clickable" onClick={() => handleViewAsset(asset.id)}>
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
                    <td>{asset.last_valuation_date ? formatTimestampIST(asset.last_valuation_date) : '-'}</td>
                    <td>{asset.next_valuation_date ? formatDateIST(asset.next_valuation_date) : '-'}</td>
                    <td>
                      {asset.last_valuation_amount
                        ? `${asset.currency} ${parseFloat(asset.last_valuation_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="asset-search-row-actions">
                        <Button type="button" variant="outline" size="sm" onClick={() => handleViewAsset(asset.id)} title="View Details">
                          View
                        </Button>
                        {isCreditOrAdmin && asset.status !== 'Released' && asset.valuation_category === 'Manual Valuation' && (
                          <Button type="button" variant="outline" size="sm" onClick={() => handleUpdateValuation(asset)} title="Update Valuation">
                            Edit
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : hasSearched && assets.length === 0 ? (
        <section className="asset-search-empty-card">
          <div className="asset-search-empty-info">No assets found. Try adjusting your search criteria.</div>
        </section>
      ) : null}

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
    </div>
  );
};

export default AssetSearchPage;
