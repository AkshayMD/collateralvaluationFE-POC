/**
 * Gold Configuration Tab
 * Displays and allows editing of gold configuration
 */
import React, { useState, useEffect } from 'react';
import { getGoldConfig, updateGoldConfig, triggerGoldSync, getAssetTypeSyncStatus } from '../../services/api/configService';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { formatTimestampIST } from '../../utils/dateUtils';
import './GoldConfigTab.css';

const GoldConfigTab = () => {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({});
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);

  useEffect(() => {
    loadConfig();
    loadSyncStatus();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const data = await getGoldConfig();
      setConfig(data);
      setError(null);
    } catch (error) {
      console.error('Error loading gold config:', error);
      setError('Failed to load gold configuration');
    } finally {
      setLoading(false);
    }
  };

  const loadSyncStatus = async () => {
    try {
      const status = await getAssetTypeSyncStatus('gold');
      setSyncStatus(status);
    } catch (e) {
      // Non-blocking; don't surface as global error
      console.warn('Failed to load gold sync status:', e);
    }
  };

  const handleSyncNow = async () => {
    try {
      setSyncLoading(true);
      const result = await triggerGoldSync();
      setSuccess(
        `Gold sync completed. Created: ${result?.totals?.created ?? 0}, Skipped: ${result?.totals?.skipped ?? 0}, Errors: ${result?.totals?.errors ?? 0}`
      );
      await loadConfig();
      await loadSyncStatus();
    } catch (e) {
      console.error('Error triggering valuation sync:', e);
      setError(e.response?.data?.message || 'Failed to trigger gold sync');
    } finally {
      setSyncLoading(false);
    }
  };

  const handleOpenDialog = () => {
    if (config) {
      setFormData({
        goldRatePerGram: config.gold_rate_per_gram || '',
        purity22k: config.purity_22k || '',
        purity24k: config.purity_24k || '',
        purity18k: config.purity_18k || '',
        haircutPercentage: config.haircut_percentage || '',
      });
      setDialogOpen(true);
    }
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setFormData({});
  };

  const handleSave = () => {
    setDialogOpen(false);
    setConfirmDialogOpen(true);
  };

  const handleConfirmSave = async () => {
    try {
      await updateGoldConfig(formData);
      setSuccess('Gold configuration updated successfully. All gold asset valuations will be recalculated.');
      setConfirmDialogOpen(false);
      await loadConfig();
    } catch (error) {
      console.error('Error updating gold config:', error);
      setError(error.response?.data?.message || 'Failed to update gold configuration');
      setConfirmDialogOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="gold-config-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  if (!config) {
    return (
      <div className="gold-config-page">
        {error ? <div className="gold-config-alert error">{error}</div> : null}
        <div className="gold-config-alert warn">Gold configuration not found</div>
        <Button type="button" variant="secondary" onClick={loadConfig}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="gold-config-page">
      {error && <div className="gold-config-alert error">{error}</div>}
      {success && <div className="gold-config-alert success">{success}</div>}

      <div className="gold-top-grid">
        <article className="gold-stat-card">
          <h4>Gold Rate</h4>
          <div className="gold-stat-value">₹{parseFloat(config.gold_rate_per_gram).toFixed(2)} per gram</div>
        </article>
        <article className="gold-stat-card">
          <h4>Haircut Percentage</h4>
          <div className="gold-stat-value">{parseFloat(config.haircut_percentage).toFixed(2)}%</div>
        </article>
      </div>

      <article className="gold-purity-card">
        <h4>Purity Factors</h4>
        <div className="gold-purity-grid">
          <div><span>22K</span><strong>{parseFloat(config.purity_22k).toFixed(4)}</strong></div>
          <div><span>24K</span><strong>{parseFloat(config.purity_24k).toFixed(4)}</strong></div>
          <div><span>18K</span><strong>{parseFloat(config.purity_18k).toFixed(4)}</strong></div>
        </div>
      </article>

      <article className="gold-meta-card">
        <div>Last Updated: {formatTimestampIST(config.updated_at)}</div>
        <div>Updated By: {config.updated_by || 'System'}</div>
      </article>

      <div className="gold-actions">
        <Button type="button" onClick={handleOpenDialog}>
          Edit Configuration
        </Button>
        <Button type="button" variant="secondary" onClick={handleSyncNow} disabled={syncLoading}>
          {syncLoading ? 'Syncing...' : 'Sync Gold (MetalpriceAPI)'}
        </Button>
      </div>

      {syncStatus && (
        <div className="gold-sync-status">
          <div>
            Last Sync Status: {syncStatus.price_feed_last_status || 'N/A'}
            {syncStatus.price_feed_last_synced_at
              ? ` • Last Synced: ${formatTimestampIST(syncStatus.price_feed_last_synced_at)}`
              : ''}
          </div>
          {syncStatus.price_feed_last_error && (
            <div className="gold-sync-error">Last Error: {syncStatus.price_feed_last_error}</div>
          )}
        </div>
      )}

      {dialogOpen && (
        <div className="gold-modal-overlay" role="presentation" onClick={handleCloseDialog}>
          <div className="gold-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="gold-modal-header"><h4>Edit Gold Configuration</h4></div>
            <div className="gold-modal-body">
              <div className="gold-field">
                <label>Gold Rate per Gram (INR)</label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formData.goldRatePerGram || ''}
                  onChange={(e) => setFormData({ ...formData, goldRatePerGram: parseFloat(e.target.value) || '' })}
                />
              </div>
              <div className="gold-field">
                <label>Purity 22K</label>
                <Input
                  type="number"
                  min="0"
                  max="1"
                  step="0.0001"
                  value={formData.purity22k || ''}
                  onChange={(e) => setFormData({ ...formData, purity22k: parseFloat(e.target.value) || '' })}
                />
              </div>
              <div className="gold-field">
                <label>Purity 24K</label>
                <Input
                  type="number"
                  min="0"
                  max="1"
                  step="0.0001"
                  value={formData.purity24k || ''}
                  onChange={(e) => setFormData({ ...formData, purity24k: parseFloat(e.target.value) || '' })}
                />
              </div>
              <div className="gold-field">
                <label>Purity 18K</label>
                <Input
                  type="number"
                  min="0"
                  max="1"
                  step="0.0001"
                  value={formData.purity18k || ''}
                  onChange={(e) => setFormData({ ...formData, purity18k: parseFloat(e.target.value) || '' })}
                />
              </div>
              <div className="gold-field">
                <label>Haircut Percentage</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.haircutPercentage || ''}
                  onChange={(e) => setFormData({ ...formData, haircutPercentage: parseFloat(e.target.value) || '' })}
                />
              </div>
            </div>
            <div className="gold-modal-footer">
              <Button type="button" variant="secondary" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSave}>
                Save
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmDialogOpen && (
        <div className="gold-modal-overlay" role="presentation" onClick={() => setConfirmDialogOpen(false)}>
          <div className="gold-modal gold-modal-sm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="gold-modal-header"><h4>Confirm Update</h4></div>
            <div className="gold-modal-body">
              <div className="gold-config-alert warn">
                Changing the gold configuration will trigger recalculation of all Gold asset valuations.
                This may take some time depending on the number of assets.
              </div>
              <p>Do you want to continue?</p>
            </div>
            <div className="gold-modal-footer">
              <Button type="button" variant="secondary" onClick={() => setConfirmDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleConfirmSave}>
                Confirm Update
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GoldConfigTab;

