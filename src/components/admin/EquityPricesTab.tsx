/**
 * Equity Prices Tab
 * Manages Share prices for Listed Equity assets
 */
import React, { useState, useEffect } from 'react';
import {
  getAllEquityPrices,
  upsertEquityPrice,
  deleteEquityPrice,
  bulkUpdateEquityPrices,
  triggerEquitySync,
  triggerEquitySyncYahoo,
  getAssetTypeSyncStatus,
} from '../../services/api/configService';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { formatTimestampIST } from '../../utils/dateUtils';
import './EquityPricesTab.css';

const EquityPricesTab = () => {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPrice, setSelectedPrice] = useState(null);
  const [formData, setFormData] = useState({ symbol: '', price: '', haircut: '' });
  const [bulkData, setBulkData] = useState('');
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncLoadingYahoo, setSyncLoadingYahoo] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);

  useEffect(() => {
    loadPrices();
    loadSyncStatus();
  }, []);

  const loadPrices = async () => {
    try {
      setLoading(true);
      const data = await getAllEquityPrices();
      setPrices(data);
      setError(null);
    } catch (error) {
      console.error('Error loading prices:', error);
      setError('Failed to load share prices');
    } finally {
      setLoading(false);
    }
  };

  const loadSyncStatus = async () => {
    try {
      const status = await getAssetTypeSyncStatus('listed-equity');
      setSyncStatus(status);
    } catch (e) {
      console.warn('Failed to load equity sync status:', e);
    }
  };

  const handleSyncNow = async () => {
    try {
      setSyncLoading(true);
      const result = await triggerEquitySync();
      setSuccess(
        `Equity sync (Twelve Data) completed. Created: ${result?.totals?.created ?? 0}, Skipped: ${result?.totals?.skipped ?? 0}, Errors: ${result?.totals?.errors ?? 0}`
      );
      await loadPrices();
      await loadSyncStatus();
    } catch (e) {
      console.error('Error triggering equity sync:', e);
      setError(e.response?.data?.message || 'Failed to trigger equity sync');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleSyncYahoo = async () => {
    try {
      setSyncLoadingYahoo(true);
      const result = await triggerEquitySyncYahoo();
      setSuccess(
        `Equity sync (Yahoo Finance) completed. Created: ${result?.totals?.created ?? 0}, Skipped: ${result?.totals?.skipped ?? 0}, Errors: ${result?.totals?.errors ?? 0}`
      );
      await loadPrices();
      await loadSyncStatus();
    } catch (e) {
      console.error('Error triggering Yahoo Finance sync:', e);
      setError(e.response?.data?.message || 'Failed to trigger Yahoo Finance sync');
    } finally {
      setSyncLoadingYahoo(false);
    }
  };

  const handleOpenDialog = (price = null) => {
    if (price) {
      setSelectedPrice(price);
      setFormData({
        symbol: price.stock_symbol,
        price: price.price_per_share,
        haircut: price.haircut_percentage,
      });
    } else {
      setSelectedPrice(null);
      setFormData({ symbol: '', price: '', haircut: '' });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedPrice(null);
    setFormData({ symbol: '', price: '', haircut: '' });
  };

  const handleSave = async () => {
    try {
      await upsertEquityPrice(
        formData.symbol.toUpperCase(),
        parseFloat(formData.price),
        parseFloat(formData.haircut)
      );
      setSuccess('Share price updated successfully');
      handleCloseDialog();
      await loadPrices();
    } catch (error) {
      console.error('Error saving price:', error);
      setError(error.response?.data?.message || 'Failed to update share price');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteEquityPrice(selectedPrice.stock_symbol);
      setSuccess('Share price deleted successfully');
      setDeleteDialogOpen(false);
      setSelectedPrice(null);
      await loadPrices();
    } catch (error) {
      console.error('Error deleting price:', error);
      setError(error.response?.data?.message || 'Failed to delete share price');
      setDeleteDialogOpen(false);
    }
  };

  const handleBulkUpdate = async () => {
    try {
      // Parse bulk data (CSV format: symbol,price,haircut)
      const lines = bulkData.split('\n').filter((line) => line.trim());
      const parsedPrices = lines.map((line) => {
        const [symbol, price, haircut] = line.split(',').map((s) => s.trim());
        return {
          symbol: symbol.toUpperCase(),
          price: parseFloat(price),
          haircut: parseFloat(haircut || 0),
        };
      });

      await bulkUpdateEquityPrices(parsedPrices);
      setSuccess(`Bulk update completed: ${parsedPrices.length} shares updated`);
      setBulkDialogOpen(false);
      setBulkData('');
      await loadPrices();
    } catch (error) {
      console.error('Error bulk updating:', error);
      setError(error.response?.data?.message || 'Failed to bulk update stock prices');
    }
  };

  if (loading) {
    return (
      <div className="equity-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  return (
    <div className="equity-page">
      {error && <div className="equity-alert error">{error}</div>}
      {success && <div className="equity-alert success">{success}</div>}

      <div className="equity-toolbar flex flex-wrap gap-2">
        <Button type="button" onClick={() => handleOpenDialog()}>
          + Add Shares
        </Button>
        <Button type="button" variant="secondary" onClick={() => setBulkDialogOpen(true)}>
          Bulk Update
        </Button>
        <Button type="button" variant="secondary" onClick={handleSyncNow} disabled={syncLoading || syncLoadingYahoo}>
          {syncLoading ? 'Syncing...' : 'Sync Equity (Twelve Data)'}
        </Button>
        <Button type="button" variant="secondary" onClick={handleSyncYahoo} disabled={syncLoading || syncLoadingYahoo}>
          {syncLoadingYahoo ? 'Syncing...' : 'Sync Equity (Yahoo Finance)'}
        </Button>
      </div>

      {syncStatus && (
        <div className="equity-sync">
          <div>
            Last Sync Status: {syncStatus.price_feed_last_status || 'N/A'}
            {syncStatus.price_feed_last_synced_at
              ? ` • Last Synced: ${formatTimestampIST(syncStatus.price_feed_last_synced_at)}`
              : ''}
          </div>
          {syncStatus.price_feed_last_error && <div className="equity-sync-error">Last Error: {syncStatus.price_feed_last_error}</div>}
        </div>
      )}

      <section className="equity-table-card">
        <div className="equity-table-wrap">
          <table className="equity-table">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Price per Share (INR)</th>
                <th>Haircut (%)</th>
                <th>Last Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {prices.map((price) => (
                <tr key={price.id}>
                  <td><strong>{price.stock_symbol}</strong></td>
                  <td>₹{parseFloat(price.price_per_share).toFixed(2)}</td>
                  <td>{parseFloat(price.haircut_percentage).toFixed(2)}%</td>
                  <td>{formatTimestampIST(price.updated_at)}</td>
                  <td>
                    <div className="equity-actions flex flex-wrap gap-1">
                      <Button type="button" variant="outline" size="sm" onClick={() => handleOpenDialog(price)}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructiveSoft"
                        size="sm"
                        onClick={() => {
                          setSelectedPrice(price);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {prices.length === 0 && (
                <tr>
                  <td colSpan={5} className="equity-empty">No shares prices configured</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {dialogOpen && (
        <div className="equity-modal-overlay" role="presentation" onClick={handleCloseDialog}>
          <div className="equity-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="equity-modal-header">
              <h4>{selectedPrice ? 'Edit Share Price' : 'Add Share Price'}</h4>
            </div>
            <div className="equity-modal-body">
              <div className="equity-field">
                <label>Share Symbol</label>
                <Input
                  value={formData.symbol}
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                  disabled={!!selectedPrice}
                />
              </div>
              <div className="equity-field">
                <label>Price per Share (INR)</label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
              <div className="equity-field">
                <label>Haircut Percentage</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.haircut}
                  onChange={(e) => setFormData({ ...formData, haircut: e.target.value })}
                />
              </div>
            </div>
            <div className="equity-modal-footer">
              <Button type="button" variant="secondary" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSave}>
                {selectedPrice ? 'Update' : 'Add'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {bulkDialogOpen && (
        <div className="equity-modal-overlay" role="presentation" onClick={() => setBulkDialogOpen(false)}>
          <div className="equity-modal equity-modal-wide" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="equity-modal-header"><h4>Bulk Update Shares Prices</h4></div>
            <div className="equity-modal-body">
              <div className="equity-alert info">
                Enter CSV format per line: Symbol,Price,Haircut (Example: RELIANCE,2500.50,5.00)
              </div>
              <textarea
                rows={10}
                value={bulkData}
                onChange={(e) => setBulkData(e.target.value)}
                placeholder={'RELIANCE,2500.50,5.00\nTCS,3500.75,5.00\nINFY,1800.25,5.00'}
              />
            </div>
            <div className="equity-modal-footer">
              <Button type="button" variant="secondary" onClick={() => setBulkDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleBulkUpdate}>
                Update All
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteDialogOpen && (
        <div className="equity-modal-overlay" role="presentation" onClick={() => setDeleteDialogOpen(false)}>
          <div className="equity-modal equity-modal-sm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="equity-modal-header"><h4>Delete Shares Price</h4></div>
            <div className="equity-modal-body">
              <div className="equity-alert warn">
                Are you sure you want to delete {selectedPrice?.stock_symbol}? This action cannot be undone.
              </div>
            </div>
            <div className="equity-modal-footer">
              <Button type="button" variant="secondary" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" variant="destructive" onClick={handleDelete}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EquityPricesTab;

