import React, { useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { searchAssets } from '../../services/api/assetService';
import AssetCard from './AssetCard';

/**
 * AssetSearch Component
 * Search interface for finding assets
 */
const AssetSearch = ({ onAssetSelect }) => {
  const [searchParams, setSearchParams] = useState({
    valuedAssetId: '',
    sourceSystem: '',
    sourceAssetId: '',
    customerId: '',
    pan: '',
    cif: '',
  });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const handleChange = (field) => (event) => {
    setSearchParams({
      ...searchParams,
      [field]: event.target.value,
    });
    setError('');
  };

  const validateSearch = () => {
    const hasAtLeastOne = 
      searchParams.valuedAssetId.trim() ||
      searchParams.sourceSystem.trim() ||
      searchParams.sourceAssetId.trim() ||
      searchParams.customerId.trim() ||
      searchParams.pan.trim() ||
      searchParams.cif.trim();

    if (!hasAtLeastOne) {
      setError('Please enter at least one search parameter');
      return false;
    }

    return true;
  };

  const handleSearch = async () => {
    if (!validateSearch()) {
      return;
    }

    setLoading(true);
    setError('');
    setSearched(true);

    try {
      const response = await searchAssets(searchParams);
      setResults(response?.assets || []);
      
      if (response?.assets?.length === 0) {
        setError('No assets found matching your search criteria');
      }
    } catch (err) {
      const message = err.response?.data?.message || err.response?.data?.error || 'Failed to search assets';
      setError(message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleAssetClick = (asset) => {
    if (onAssetSelect) {
      onAssetSelect(asset);
    }
  };

  const handleClearFilters = () => {
    setSearchParams({
      valuedAssetId: '',
      sourceSystem: '',
      sourceAssetId: '',
      customerId: '',
      pan: '',
      cif: '',
    });
    setResults([]);
    setError('');
    setSearched(false);
  };

  return (
    <div>
      <section className="mb-3 rounded-xl border border-[#e6ebf2] bg-white p-5">
        <h3 className="text-sm font-medium text-[#111827]">Search Assets</h3>

        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[#6b7280]">Asset ID</span>
            <Input
              value={searchParams.valuedAssetId}
              onChange={handleChange('valuedAssetId')}
              onKeyPress={handleKeyPress}
              disabled={loading}
              placeholder="e.g., LOS1_PROP-12345"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[#6b7280]">Source System</span>
            <Input
              value={searchParams.sourceSystem}
              onChange={handleChange('sourceSystem')}
              onKeyPress={handleKeyPress}
              disabled={loading}
              placeholder="e.g., LOS1, CORE"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[#6b7280]">Source Asset ID</span>
            <Input
              value={searchParams.sourceAssetId}
              onChange={handleChange('sourceAssetId')}
              onKeyPress={handleKeyPress}
              disabled={loading}
              placeholder="e.g., PROP-12345"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[#6b7280]">V-Track Customer ID</span>
            <Input
              value={searchParams.customerId}
              onChange={handleChange('customerId')}
              onKeyPress={handleKeyPress}
              disabled={loading}
              placeholder="e.g., 123"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[#6b7280]">PAN</span>
            <Input
              value={searchParams.pan}
              onChange={handleChange('pan')}
              onKeyPress={handleKeyPress}
              disabled={loading}
              placeholder="e.g., AAAAA1234A"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-[#6b7280]">CIF</span>
            <Input
              value={searchParams.cif}
              onChange={handleChange('cif')}
              onKeyPress={handleKeyPress}
              disabled={loading}
              placeholder="e.g., 12345"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <Button type="button" className="flex-1 font-semibold" onClick={handleSearch} disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </Button>
          <Button type="button" variant="secondary" className="font-semibold" onClick={handleClearFilters} disabled={loading}>
            Clear Filters
          </Button>
        </div>
      </section>

      {error && (
        <div
          className={`mb-2 rounded-lg border px-3 py-2 text-sm ${
            error.includes('No assets found')
              ? 'border-[#c7d2fe] bg-[#eef2ff] text-[#3730a3]'
              : 'border-[#ef9a9a] bg-[#ffebee] text-[#c62828]'
          }`}
        >
          {error}
        </div>
      )}

      {searched && !loading && results.length > 0 && (
        <div>
          <div className="mb-2 text-sm font-medium text-[#374151]">Found {results.length} asset(s)</div>
          {results.map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              onClick={() => handleAssetClick(asset)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AssetSearch;

