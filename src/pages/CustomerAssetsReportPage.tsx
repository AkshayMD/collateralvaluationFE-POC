/**
 * Customer Assets Report Page
 * Credit users can view assets by Customer ID, PAN, or CIF.
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { getCustomerAssetsReport } from '../services/api/customerReportService';
import { PageHeader } from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './CustomerAssetsReportPage.css';
import { displayAssetId } from '../utils/assetId';

/** First non-empty string among API fields (snake_case or camelCase). */
function firstNonEmpty(...vals: unknown[]): string | null {
  for (const v of vals) {
    if (v == null) continue;
    const s = String(v).trim();
    if (s !== '') return s;
  }
  return null;
}

function formatLastValuationAmount(asset: Record<string, unknown>): string {
  const raw = asset.last_valuation_amount ?? asset.lastValuationAmount;
  if (raw == null || String(raw).trim() === '') return 'not available';
  const n = parseFloat(String(raw).replace(/,/g, ''));
  if (Number.isNaN(n)) return 'not available';
  const currency = firstNonEmpty(asset.currency, asset.Currency) ?? 'INR';
  return `${currency} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const CustomerAssetsReportPage = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    customerId: '',
    pan: '',
    cif: '',
    assetId: '',
    facilityId: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleChange = (field) => (e) => {
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
    setError('');
  };

  const handleSearch = async () => {
    const customerId  = (filters.customerId  || '').trim();
    const pan         = (filters.pan         || '').trim();
    const cif         = (filters.cif         || '').trim();
    const assetId     = (filters.assetId     || '').trim();
    const facilityId  = (filters.facilityId  || '').trim();

    if (!customerId && !pan && !cif && !assetId && !facilityId) {
      setError('Enter at least one filter: Customer ID, PAN, CIF, Asset ID, or Facility ID');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await getCustomerAssetsReport({
        customerId:  customerId  || undefined,
        pan:         pan         || undefined,
        cif:         cif         || undefined,
        assetId:     assetId     || undefined,
        facilityId:  facilityId  || undefined,
      });
      setResult(data);
    } catch (e) {
      const msg =
        e.response?.data?.message ||
        e.response?.data?.error?.message ||
        e.response?.data?.error ||
        e.message ||
        'Failed to fetch report';
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const assets = result?.assets || [];

  return (
    <div className="customer-report-page">
      <PageHeader
        title="Customer Assets"
        description="PAN/CIF are used for reporting/search only. Searching by PAN/CIF may return multiple Assets."
      />

      <section className="customer-report-filter-card">
        {error && (
          <div className="customer-report-alert" role="alert">
            <span>{error}</span>
            <Button type="button" variant="ghost" size="icon" onClick={() => setError('')} aria-label="Close error">
              ×
            </Button>
          </div>
        )}

        <div className="shad-filter-row">
          <label className="shad-filter-field">
            <span>Customer ID</span>
            <Input
              value={filters.customerId}
              onChange={handleChange('customerId')}
              disabled={loading}
              placeholder="e.g., 123"
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
          <label className="shad-filter-field">
            <span>PAN</span>
            <Input
              value={filters.pan}
              onChange={handleChange('pan')}
              disabled={loading}
              placeholder="e.g., AAAAA1234A"
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
          <label className="shad-filter-field">
            <span>CIF</span>
            <Input
              value={filters.cif}
              onChange={handleChange('cif')}
              disabled={loading}
              placeholder="e.g., 12345"
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
          <label className="shad-filter-field">
            <span>Asset ID</span>
            <Input
              value={filters.assetId}
              onChange={handleChange('assetId')}
              disabled={loading}
              placeholder="e.g., COLL-001"
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
          <label className="shad-filter-field">
            <span>Facility ID</span>
            <Input
              value={filters.facilityId}
              onChange={handleChange('facilityId')}
              disabled={loading}
              placeholder="e.g., FAC-001"
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </label>
        </div>

        <div className="customer-report-actions">
          <Button type="button" onClick={handleSearch} disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </Button>
        </div>
      </section>

      {result && (
        <section className="customer-report-results-card">
          <div className="customer-report-results-title">Found {assets.length} asset(s)</div>
          <div className="customer-report-table-wrap">
            <table className="customer-report-table">
              <thead>
                <tr>
                  <th>Asset ID</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Facility ID</th>
                  <th>Facility Amount</th>
                  <th>Collateral %</th>
                  <th>LTV %</th>
                  <th>Last Valuation Amount</th>
                  <th>Customer ID</th>
                  <th>Customer Ref</th>
                  <th>PAN</th>
                  <th>CIF</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a) => {
                  const customerIdCell =
                    firstNonEmpty(a.customer_id, a.customerId) ??
                    firstNonEmpty(a.borrower_id, a.borrowerId, a.group_borrower_id, a.groupBorrowerId);

                  const panCell =
                    firstNonEmpty(a.pan, a.borrower_pan, a.borrowerPan, a.group_borrower_pan, a.groupBorrowerPan);

                  const cifCell =
                    firstNonEmpty(a.cif, a.borrower_cif, a.borrowerCif, a.group_borrower_cif, a.groupBorrowerCif);

                  let customerRefCell: string | null = null;
                  if (firstNonEmpty(a.customer_reference, a.customerReference)) {
                    const ref = firstNonEmpty(a.customer_reference, a.customerReference);
                    const src = firstNonEmpty(a.customer_source_system, a.customerSourceSystem);
                    customerRefCell = src ? `${src}:${ref}` : ref;
                  } else {
                    customerRefCell = firstNonEmpty(
                      a.borrower_name,
                      a.borrowerName,
                      a.group_borrower_name,
                      a.groupBorrowerName,
                      a.borrower_id,
                      a.borrowerId,
                      a.group_borrower_id,
                      a.groupBorrowerId,
                    );
                  }

                  return (
                  <tr
                    key={a.id}
                    className="clickable"
                    onClick={() => navigate(`/asset/${a.id}`)}
                  >
                    <td>{displayAssetId(a.valued_asset_id)}</td>
                    <td>{a.asset_type}</td>
                    <td>{a.status}</td>
                    <td>{a.facility_id ?? '-'}</td>
                    <td>{a.facility_amount != null ? `${firstNonEmpty(a.facility_currency, a.currency) ?? 'INR'} ${Number(a.facility_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}</td>
                    <td>{a.collateral_percentage != null ? `${a.collateral_percentage}%` : '-'}</td>
                    <td>{a.ltv_ratio != null ? `${Number(a.ltv_ratio).toFixed(2)}%` : '-'}</td>
                    <td>{formatLastValuationAmount(a)}</td>
                    <td>{customerIdCell ?? '-'}</td>
                    <td>{customerRefCell ?? '-'}</td>
                    <td>{panCell ?? '-'}</td>
                    <td>{cifCell ?? '-'}</td>
                  </tr>
                  );
                })}
                {assets.length === 0 && (
                  <tr>
                    <td colSpan={12}>No assets found for the given filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export default CustomerAssetsReportPage;

