import React, { useEffect, useMemo, useState } from 'react';
import { uploadInsuranceDocument } from '../../services/api/documentService';
import { updateInsurance } from '../../services/api/assetService';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './SharedDialogs.css';

const UpdateInsuranceDialog = ({ open, onClose, asset, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [insuranceFile, setInsuranceFile] = useState(null);

  const initialValues = useMemo(() => {
    if (!asset) return null;
    return {
      insuranceProvider: asset.insurance_provider || '',
      sumInsured: asset.sum_insured || '',
      policyStartDate: asset.policy_start_date
        ? new Date(asset.policy_start_date).toISOString().split('T')[0]
        : '',
      policyEndDate: asset.policy_end_date
        ? new Date(asset.policy_end_date).toISOString().split('T')[0]
        : '',
    };
  }, [asset]);

  const [formData, setFormData] = useState({
    insuranceProvider: '',
    sumInsured: '',
    policyStartDate: '',
    policyEndDate: '',
  });

  useEffect(() => {
    if (open && initialValues) {
      setFormData(initialValues);
      setInsuranceFile(null);
      setError(null);
    }
  }, [open, initialValues]);

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async () => {
    if (!asset?.id) return;
    setLoading(true);
    setError(null);
    try {
      // Basic validation
      if (formData.policyStartDate && formData.policyEndDate) {
        const start = new Date(formData.policyStartDate);
        const end = new Date(formData.policyEndDate);
        if (start > end) {
          setError('Policy end date must be on or after policy start date');
          setLoading(false);
          return;
        }
      }

      const detailsPayload = {
        insuranceProvider: formData.insuranceProvider?.trim() || null,
        sumInsured: formData.sumInsured === '' ? null : parseFloat(formData.sumInsured),
        policyStartDate: formData.policyStartDate || null,
        policyEndDate: formData.policyEndDate || null,
      };

      if (insuranceFile) {
        await uploadInsuranceDocument(asset.id, insuranceFile, detailsPayload);
      } else {
        await updateInsurance(asset.id, detailsPayload);
      }

      onSuccess?.();
    } catch (e) {
      console.error('Error updating insurance:', e);
      const msg =
        e.response?.data?.message ||
        e.response?.data?.error?.message ||
        e.message ||
        'Failed to update insurance';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="shad-modal-overlay" onClick={onClose} aria-hidden="true">
      <div className="shad-modal sm" onClick={(e) => e.stopPropagation()}>
        <div className="shad-modal-header">
          <h3>Update Insurance</h3>
          <Button type="button" variant="ghost" size="icon" className="shad-modal-close" onClick={onClose} aria-label="Close">
            ×
          </Button>
        </div>
        <div className="shad-modal-body">
          {error && <div className="shad-alert" style={{ marginBottom: 10 }}>{error}</div>}
          <div className="shad-muted" style={{ marginBottom: 10 }}>
            Uploading a new document is optional. Any update will be recorded in insurance history.
          </div>

          <label className="shad-upload-btn">
            {insuranceFile ? insuranceFile.name : 'Upload New Insurance Document (Optional)'}
            <input
              type="file"
              className="hidden-input"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setInsuranceFile(file);
              }}
            />
          </label>

          <div className="shad-grid-2" style={{ marginTop: 10 }}>
            <label className="shad-field">
              <span>Insurance Provider</span>
              <Input value={formData.insuranceProvider} onChange={handleChange('insuranceProvider')} disabled={loading} />
            </label>
            <label className="shad-field">
              <span>Sum Insured</span>
              <Input type="number" min="0" step="0.01" value={formData.sumInsured} onChange={handleChange('sumInsured')} disabled={loading} />
            </label>
            <label className="shad-field">
              <span>Policy Start Date</span>
              <Input type="date" value={formData.policyStartDate} onChange={handleChange('policyStartDate')} disabled={loading} />
            </label>
            <label className="shad-field">
              <span>Policy End Date</span>
              <Input type="date" value={formData.policyEndDate} onChange={handleChange('policyEndDate')} disabled={loading} />
            </label>
          </div>
        </div>
        <div className="shad-modal-footer">
          <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={loading || !asset?.id}>
            {loading ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default UpdateInsuranceDialog;

