/**
 * Manual Valuation Form Component
 * Dialog form for entering manual valuations (Credit role)
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  createManualValuation,
  createManualValuationWithDocument,
  getValuationComparison,
} from '../../services/api/valuationService';
import { formatStagedWorkflowNotice } from '../../services/api/mutationOutcome';
import { getAllAssetTypeConfigs } from '../../services/api/configService';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './SharedDialogs.css';
import { displayAssetId } from '../../utils/assetId';

export type ManualValuationFormProps = {
  open: boolean;
  onClose: () => void;
  /** Row or detail asset (must include `id`, `valued_asset_id`, `asset_type`, `currency` for this form). */
  asset: Record<string, unknown>;
  /** Reserved for future use (e.g. prefill); safe to omit. */
  currentValuation?: unknown;
  /** After a direct save: called then modal closes. When staged (202): called with `{ staged: true }` so parent can refresh without closing. */
  onSuccess?: (meta?: { staged?: boolean }) => void;
};

const ManualValuationForm = ({ open, onClose, asset, onSuccess }: ManualValuationFormProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stagedNotice, setStagedNotice] = useState(null);
  const [formData, setFormData] = useState({
    valuationAmount: '',
    valuationDate: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [comparison, setComparison] = useState(null);
  const [loadingComparison, setLoadingComparison] = useState(false);
  const [valuationDocumentFile, setValuationDocumentFile] = useState(null);
  const [assetTypeConfig, setAssetTypeConfig] = useState(null);

  const loadComparison = useCallback(async () => {
    if (!asset?.id) return;
    try {
      setLoadingComparison(true);
      const data = await getValuationComparison(asset.id);
      setComparison(data);
    } catch (error) {
      // Ignore errors for comparison
      console.error('Error loading comparison:', error);
    } finally {
      setLoadingComparison(false);
    }
  }, [asset]);

  useEffect(() => {
    if (open && asset) {
      loadComparison();
      // Load asset type config to check if valuation document is required
      const loadAssetTypeConfig = async () => {
        try {
          const configs = await getAllAssetTypeConfigs();
          const config = configs.find(c => c.asset_type === asset.asset_type);
          setAssetTypeConfig(config);
        } catch (error) {
          console.error('Error loading asset type config:', error);
        }
      };
      loadAssetTypeConfig();
    }
  }, [open, asset, loadComparison]);

  const handleClose = () => {
    setFormData({
      valuationAmount: '',
      valuationDate: new Date().toISOString().split('T')[0],
      notes: '',
    });
    setError(null);
    setStagedNotice(null);
    setComparison(null);
    setValuationDocumentFile(null);
    setAssetTypeConfig(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!formData.valuationAmount || formData.valuationAmount <= 0) {
      setError('Valuation amount must be positive');
      return;
    }

    if (!formData.valuationDate) {
      setError('Valuation date is required');
      return;
    }

    // Check if date is in future
    // Compare only date portion (year, month, day) ignoring time and timezone
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const valuationDate = new Date(`${formData.valuationDate}T00:00:00`);
    valuationDate.setHours(0, 0, 0, 0);

    // Compare dates in local timezone (not UTC) to avoid timezone conversion issues
    // Format as YYYY-MM-DD in local timezone
    const formatDateLocal = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const todayStr = formatDateLocal(today);
    const valuationDateStr = formatDateLocal(valuationDate);

    if (valuationDateStr > todayStr) {
      setError('Valuation date cannot be in the future');
      return;
    }

    if (formData.notes && formData.notes.length > 1000) {
      setError('Notes must be 1000 characters or less');
      return;
    }

    // Check if valuation document is required
    const requiresValuationDocument = assetTypeConfig?.valuation_document_required || false;
    if (requiresValuationDocument && !valuationDocumentFile) {
      setError('Valuation document is required for this asset type');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setStagedNotice(null);

      const amount = parseFloat(formData.valuationAmount);
      const mvResult = valuationDocumentFile
        ? await createManualValuationWithDocument(asset.id, {
            file: valuationDocumentFile,
            valuationAmount: amount,
            valuationDate: formData.valuationDate,
            notes: formData.notes?.trim() ? formData.notes.trim() : undefined,
          })
        : await createManualValuation(asset.id, {
            valuationAmount: amount,
            valuationDate: formData.valuationDate,
            notes: formData.notes || undefined,
          });

      if (mvResult.staged) {
        setStagedNotice(formatStagedWorkflowNotice(mvResult));
        onSuccess?.({ staged: true });
        return;
      }

      onSuccess?.();
      handleClose();
    } catch (error) {
      console.error('Error creating valuation:', error);
      setError(error.response?.data?.message || 'Failed to create valuation');
    } finally {
      setLoading(false);
    }
  };

  const getChangeWarning = () => {
    if (!comparison || !comparison.latest) {
      return null;
    }

    const newAmount = parseFloat(formData.valuationAmount) || 0;
    if (newAmount === 0) {
      return null; // Don't show warning if amount is 0 or empty
    }

    // Compare against the CURRENT valuation (latest), not the previous one
    const currentAmount = parseFloat(comparison.latest.valuation_amount);
    if (currentAmount === 0) {
      return null; // Cannot calculate percentage change from zero
    }

    const change = newAmount - currentAmount;
    const percentageChange = ((change / currentAmount) * 100).toFixed(2);

    const absChange = Math.abs(parseFloat(percentageChange));
    const threshold = change > 0
      ? comparison.upwardThreshold
      : comparison.downwardThreshold;

    if (threshold && absChange >= threshold) {
      return {
        severity: 'warning',
        message: `This change (${percentageChange > 0 ? '+' : ''}${percentageChange}%) exceeds the alert threshold (${threshold}%)`,
      };
    }

    return null;
  };

  const warning = getChangeWarning();

  if (!open) return null;

  return (
    <div
      className="shad-modal-overlay"
      onClick={() => {
        if (stagedNotice) return;
        handleClose();
      }}
      aria-hidden="true"
    >
      <div className="shad-modal sm" onClick={(e) => e.stopPropagation()}>
        <div className="shad-modal-header">
          <h3>Add Manual Valuation</h3>
          <Button type="button" variant="ghost" size="icon" className="shad-modal-close" onClick={handleClose} aria-label="Close">
            ×
          </Button>
        </div>
        <div className="shad-modal-body">
          {asset && (
            <>
              <div className="shad-muted" style={{ marginBottom: 4 }}>
                Asset: {displayAssetId(asset.valued_asset_id)} ({asset.asset_type})
              </div>
              <div className="shad-muted" style={{ marginBottom: 10 }}>
                Currency: {asset.currency}
              </div>

              {loadingComparison ? (
                <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
                  <div className="auth-spinner tiny" />
                </div>
              ) : comparison?.latest && (
                <div style={{ marginBottom: 10, padding: 10, background: '#f3f4f6', borderRadius: 8 }}>
                  <div className="shad-muted">
                    Current Valuation: {asset.currency} {parseFloat(comparison.latest.valuation_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  {comparison.previous && comparison.percentageChange !== null && (
                    <div className="shad-muted" style={{ color: comparison.percentageChange >= 0 ? '#2e7d32' : '#c62828' }}>
                      Previous Change: {comparison.percentageChange >= 0 ? '+' : ''}
                      {comparison.percentageChange}%
                    </div>
                  )}
                  {comparison.latest.notes && (
                    <div style={{ marginTop: 6 }}>
                      <div className="shad-muted"><strong>Notes:</strong></div>
                      <div className="shad-muted" style={{ fontStyle: 'italic' }}>{comparison.latest.notes}</div>
                    </div>
                  )}
                </div>
              )}

              {stagedNotice && (
                <div className="shad-staged-notice" role="status">
                  <p style={{ margin: '0 0 10px', fontWeight: 600 }}>
                    Valuation update submitted for approval. It is not applied yet. When an approver approves this
                    request in the workflow, the new valuation will apply to this asset.
                  </p>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{stagedNotice}</div>
                </div>
              )}
              {error && <div className="shad-alert" style={{ marginBottom: 10 }}>{error}</div>}
              {warning && <div className="shad-alert warn" style={{ marginBottom: 10 }}>{warning.message}</div>}

              <label className="shad-field">
                <span>Valuation Amount *</span>
                <Input
                  type="number"
                  value={formData.valuationAmount}
                  onChange={(e) => setFormData({ ...formData, valuationAmount: e.target.value })}
                  min="0.01"
                  step="0.01"
                  required
                />
                <small className="shad-muted">Enter amount in {asset.currency}</small>
              </label>

              <label className="shad-field">
                <span>Valuation Date *</span>
                <Input
                  type="date"
                  value={formData.valuationDate}
                  onChange={(e) => setFormData({ ...formData, valuationDate: e.target.value })}
                  max={new Date().toISOString().split('T')[0]}
                  required
                />
              </label>

              {assetTypeConfig?.valuation_document_required && (
                <div style={{ marginBottom: 10 }}>
                  <label className="shad-upload-btn">
                    {valuationDocumentFile ? valuationDocumentFile.name : 'Upload Valuation Document'}
                    <input
                      type="file"
                      className="hidden-input"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setValuationDocumentFile(file);
                        }
                      }}
                    />
                  </label>
                  <div className="shad-muted" style={{ marginTop: 6 }}>
                    {valuationDocumentFile
                      ? `Selected: ${valuationDocumentFile.name}`
                      : 'Valuation document is required for this asset type. Allowed: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG'}
                  </div>
                </div>
              )}

              <label className="shad-field">
                <span>Notes (Optional)</span>
                <textarea
                  className="shad-textarea"
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  maxLength={1000}
                />
                <small className="shad-muted">{formData.notes.length}/1000 characters</small>
              </label>
            </>
          )}
        </div>
        <div className="shad-modal-footer">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={loading}>
            {stagedNotice ? 'Close' : 'Cancel'}
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={loading || !!stagedNotice}>
            {loading ? 'Creating...' : 'Create Valuation'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ManualValuationForm;

