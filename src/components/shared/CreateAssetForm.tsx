import React, { useState, useEffect } from 'react';
import { createAsset } from '../../services/api/assetService';
import { formatStagedWorkflowNotice } from '../../services/api/mutationOutcome';
import { getAllAssetTypeConfigs } from '../../services/api/configService';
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
import './SharedDialogs.css';

/**
 * CreateAssetForm Component
 * Modal dialog form for creating a new asset reference
 */
const CreateAssetForm = ({ open, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    sourceSystem: '',
    sourceAssetId: '',
    assetType: '',
    currency: 'INR',
    // Customer tagging
    customerSourceSystem: '',
    customerReference: '',
    customerName: '',
    pan: '',
    cif: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingAssetTypes, setLoadingAssetTypes] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [stagedMessage, setStagedMessage] = useState('');
  const [assetTypes, setAssetTypes] = useState([]);

  useEffect(() => {
    // Fetch active asset types from API when dialog opens
    if (open) {
      const loadAssetTypes = async () => {
        try {
          setLoadingAssetTypes(true);
          const configs = await getAllAssetTypeConfigs();
          // Filter to only active asset types
          const activeTypes = configs
            .filter((config) => config.active)
            .map((config) => config.asset_type)
            .sort();
          setAssetTypes(activeTypes);
        } catch (error) {
          console.error('Error loading asset types:', error);
          setErrorMessage('Failed to load asset types. Please try again.');
          setAssetTypes([]);
        } finally {
          setLoadingAssetTypes(false);
        }
      };

      loadAssetTypes();
    }
  }, [open]);

  const handleChange = (field) => (event) => {
    setFormData({
      ...formData,
      [field]: event.target.value,
    });
    // Clear error for this field
    if (errors[field]) {
      setErrors({
        ...errors,
        [field]: '',
      });
    }
    setErrorMessage('');
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.sourceSystem.trim()) {
      newErrors.sourceSystem = 'Source System is required';
    } else if (formData.sourceSystem.length > 100) {
      newErrors.sourceSystem = 'Source System must be at most 100 characters';
    }

    if (!formData.sourceAssetId.trim()) {
      newErrors.sourceAssetId = 'Source Asset ID is required';
    } else if (formData.sourceAssetId.length > 100) {
      newErrors.sourceAssetId = 'Source Asset ID must be at most 100 characters';
    }

    if (!formData.assetType) {
      newErrors.assetType = 'Asset Type is required';
    }

    if (!formData.customerReference.trim()) {
      newErrors.customerReference = 'Customer Reference is required';
    } else if (formData.customerReference.length > 255) {
      newErrors.customerReference = 'Customer Reference must be at most 255 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setStagedMessage('');

    try {
      const payload = {
        ...formData,
        customerSourceSystem: (formData.customerSourceSystem || formData.sourceSystem || '').trim(),
        customerReference: (formData.customerReference || '').trim(),
        customerName: (formData.customerName || '').trim() || null,
        pan: (formData.pan || '').trim() || null,
        cif: (formData.cif || '').trim() || null,
      };

      const result = await createAsset(payload);

      if (result.staged) {
        setStagedMessage(formatStagedWorkflowNotice(result));
        if (onSuccess) {
          onSuccess(null);
        }
        return;
      }

      // Reset form
      setFormData({
        sourceSystem: '',
        sourceAssetId: '',
        assetType: '',
        currency: 'INR',
        customerSourceSystem: '',
        customerReference: '',
        customerName: '',
        pan: '',
        cif: '',
      });

      if (onSuccess) {
        onSuccess(result.data);
      }

      onClose();
    } catch (error) {
      const message = error.response?.data?.message || error.response?.data?.error || 'Failed to create asset';
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setFormData({
        sourceSystem: '',
        sourceAssetId: '',
        assetType: '',
        currency: 'INR',
        customerSourceSystem: '',
        customerReference: '',
        customerName: '',
        pan: '',
        cif: '',
      });
      setErrors({});
      setErrorMessage('');
      setStagedMessage('');
      onClose();
    }
  };

  return (
    open ? (
      <div className="shad-modal-overlay" onClick={handleClose} aria-hidden="true">
        <div className="shad-modal sm" onClick={(e) => e.stopPropagation()}>
          <div className="shad-modal-header">
            <h3>Create New Asset</h3>
            <Button type="button" variant="ghost" size="icon" className="shad-modal-close" onClick={handleClose} aria-label="Close">
              ×
            </Button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="shad-modal-body">
              {stagedMessage && (
                <div className="shad-staged-notice" role="status" style={{ marginBottom: 10 }}>
                  {stagedMessage}
                </div>
              )}
              {errorMessage && <div className="shad-alert" style={{ marginBottom: 10 }}>{errorMessage}</div>}

              <label className="shad-field">
                <span>Source System *</span>
                <Input aria-invalid={!!errors.sourceSystem} value={formData.sourceSystem} onChange={handleChange('sourceSystem')} required disabled={loading} />
                {errors.sourceSystem && <small className="shad-muted">{errors.sourceSystem}</small>}
              </label>

              <label className="shad-field">
                <span>Source Asset ID *</span>
                <Input aria-invalid={!!errors.sourceAssetId} value={formData.sourceAssetId} onChange={handleChange('sourceAssetId')} required disabled={loading} />
                {errors.sourceAssetId && <small className="shad-muted">{errors.sourceAssetId}</small>}
              </label>

              <label className="shad-field">
                <span>Customer Source System</span>
                <Input value={formData.customerSourceSystem} onChange={handleChange('customerSourceSystem')} disabled={loading} />
                <small className="shad-muted">Defaults to Source System if left blank</small>
              </label>

              <label className="shad-field">
                <span>Customer Reference *</span>
                <Input aria-invalid={!!errors.customerReference} value={formData.customerReference} onChange={handleChange('customerReference')} required disabled={loading} />
                <small className="shad-muted">{errors.customerReference || 'Operational link key (CIF/CustID/CRM_ID etc)'}</small>
              </label>

              <label className="shad-field">
                <span>Customer Name (optional)</span>
                <Input value={formData.customerName} onChange={handleChange('customerName')} disabled={loading} />
              </label>

              <div className="shad-grid-2">
                <label className="shad-field">
                  <span>PAN (optional)</span>
                  <Input value={formData.pan} onChange={handleChange('pan')} disabled={loading} />
                </label>
                <label className="shad-field">
                  <span>CIF (optional)</span>
                  <Input value={formData.cif} onChange={handleChange('cif')} disabled={loading} />
                </label>
              </div>

              <label className="shad-field">
                <span>Asset Type *</span>
                <Select
                  disabled={loading || loadingAssetTypes || assetTypes.length === 0}
                  value={toSelectValue(formData.assetType)}
                  onValueChange={(v) =>
                    setFormData((prev) => ({ ...prev, assetType: fromSelectValue(v) }))
                  }
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue
                      placeholder={
                        loadingAssetTypes
                          ? 'Loading...'
                          : assetTypes.length === 0
                            ? 'No asset types available'
                            : 'Select Asset Type'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingAssetTypes ? (
                      <SelectItem value={SELECT_EMPTY}>Loading...</SelectItem>
                    ) : assetTypes.length === 0 ? (
                      <SelectItem value={SELECT_EMPTY}>No asset types available</SelectItem>
                    ) : (
                      <>
                        <SelectItem value={SELECT_EMPTY}>Select Asset Type</SelectItem>
                        {assetTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </>
                    )}
                  </SelectContent>
                </Select>
                {errors.assetType && <small className="shad-muted">{errors.assetType}</small>}
              </label>

              <label className="shad-field">
                <span>Currency</span>
                <Input value={formData.currency} disabled />
                <small className="shad-muted">Currency is locked to INR</small>
              </label>
            </div>
            <div className="shad-modal-footer">
              <Button type="button" variant="secondary" onClick={handleClose} disabled={loading}>
                {stagedMessage ? 'Close' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={loading || !!stagedMessage}>
                {loading ? 'Creating...' : 'Create'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    ) : null
  );
};

export default CreateAssetForm;

