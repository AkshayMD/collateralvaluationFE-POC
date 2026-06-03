/**
 * Asset Release Dialog Component
 * Modal dialog for releasing assets
 */
import React, { useState } from 'react';
import { formatStagedWorkflowNotice } from '../../services/api/mutationOutcome';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './SharedDialogs.css';
import { displayAssetId } from '../../utils/assetId';

const AssetReleaseDialog = ({ open, onClose, asset, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stagedNotice, setStagedNotice] = useState(null);
  const [formData, setFormData] = useState({
    releaseDate: new Date().toISOString().split('T')[0],
    releaseNotes: '',
  });

  React.useEffect(() => {
    if (open) {
      setFormData({
        releaseDate: new Date().toISOString().split('T')[0],
        releaseNotes: '',
      });
      setError(null);
      setStagedNotice(null);
    }
  }, [open]);

  const handleClose = () => {
    setFormData({
      releaseDate: new Date().toISOString().split('T')[0],
      releaseNotes: '',
    });
    setError(null);
    setStagedNotice(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!asset) return;

    // Check if release date is in future
    // Compare only date portion (year, month, day) ignoring time and timezone
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const releaseDate = new Date(`${formData.releaseDate}T00:00:00`);
    releaseDate.setHours(0, 0, 0, 0);
    
    // Compare dates in local timezone (not UTC) to avoid timezone conversion issues
    // Format as YYYY-MM-DD in local timezone
    const formatDateLocal = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    const todayStr = formatDateLocal(today);
    const releaseDateStr = formatDateLocal(releaseDate);
    
    if (releaseDateStr > todayStr) {
      setError('Release timestamp cannot be in the future');
      return;
    }

    if (formData.releaseNotes && formData.releaseNotes.length > 2000) {
      setError('Release notes must be 2000 characters or less');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setStagedNotice(null);

      // `releaseDate` from <input type="date"> is a YYYY-MM-DD string; normalize to local calendar for API
      const formatDateForAPI = (value) => {
        const d =
          value instanceof Date
            ? value
            : new Date(`${String(value).trim()}T00:00:00`);
        if (Number.isNaN(d.getTime())) {
          return String(value).trim();
        }
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      // Import the release function from assetService
      const { releaseAsset } = await import('../../services/api/assetService');
      const releaseResult = await releaseAsset(asset.id, {
        releaseDate: formatDateForAPI(formData.releaseDate),
        releaseNotes: formData.releaseNotes || undefined,
      });

      if (releaseResult.staged) {
        setStagedNotice(formatStagedWorkflowNotice(releaseResult));
        if (onSuccess) {
          onSuccess();
        }
        return;
      }

      if (onSuccess) {
        onSuccess();
      }
      handleClose();
    } catch (error) {
      console.error('Error releasing asset:', error);
      setError(error.response?.data?.message || 'Failed to release asset');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="shad-modal-overlay" onClick={handleClose} aria-hidden="true">
      <div className="shad-modal sm" onClick={(e) => e.stopPropagation()}>
        <div className="shad-modal-header">
          <h3>Release Asset</h3>
          <Button type="button" variant="ghost" size="icon" className="shad-modal-close" onClick={handleClose} aria-label="Close">
            ×
          </Button>
        </div>
        <div className="shad-modal-body">
          {asset && (
            <>
              <div className="shad-alert warn" style={{ marginBottom: 10 }}>
                <strong>This action cannot be undone.</strong>
                <div style={{ marginTop: 6 }}>Releasing this asset will:</div>
                <ul style={{ marginTop: 8, marginBottom: 0, paddingLeft: 20 }}>
                  <li>Stop all future automatic recalculations</li>
                  <li>Cancel all pending reminders</li>
                  <li>Prevent manual valuation updates</li>
                  <li>Preserve all valuation history</li>
                </ul>
              </div>

              <div className="shad-muted" style={{ marginBottom: 10 }}>
                Asset: {displayAssetId(asset.valued_asset_id)} ({asset.asset_type})
              </div>

              {stagedNotice && (
                <div className="shad-staged-notice" role="status">
                  {stagedNotice}
                </div>
              )}
              {error && <div className="shad-alert" style={{ marginBottom: 10 }}>{error}</div>}

              <label className="shad-field">
                <span>Release Date *</span>
                <Input
                  type="date"
                  value={formData.releaseDate}
                  onChange={(e) => setFormData({ ...formData, releaseDate: e.target.value })}
                  max={new Date().toISOString().split('T')[0]}
                  required
                />
              </label>

              <label className="shad-field">
                <span>Release Notes (Optional)</span>
                <textarea
                  className="shad-textarea"
                  rows={4}
                  value={formData.releaseNotes}
                  onChange={(e) => setFormData({ ...formData, releaseNotes: e.target.value })}
                  maxLength={2000}
                />
                <small className="shad-muted">{formData.releaseNotes.length}/2000 characters</small>
              </label>
            </>
          )}
        </div>
        <div className="shad-modal-footer">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={loading}>
            {stagedNotice ? 'Close' : 'Cancel'}
          </Button>
          <Button type="button" variant="destructive" onClick={handleSubmit} disabled={loading || !!stagedNotice}>
            {loading ? 'Processing...' : 'Release Asset'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AssetReleaseDialog;

