/**
 * Create Asset Type — same shell & field layout as Edit Asset Type Configuration modal
 */
import React, { useState, useEffect } from 'react';
import { createAssetTypeConfig } from '../../services/api/configService';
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
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Label } from '@/shared/components/ui/label';
import './AssetTypeConfigTab.css';

const VALIDATION_CATEGORIES = [
  'Manual Valuation',
  'Formula-based Valuation',
  'Admin Price Table Valuation',
  'Constant Valuation',
];

const initialForm = () => ({
  asset_type: '',
  valuation_category: '',
  cadence_days: '' as number | '',
  reminder_flag: false,
  reminder_days_before: 7,
  reminder_frequency: 'daily',
  upward_alert_threshold: '' as number | '',
  downward_alert_threshold: '' as number | '',
  requires_initial_valuation: false,
  insurance_required: false,
  valuation_document_required: false,
});

type CreateAssetTypeModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

const CreateAssetTypeModal = ({ open, onClose, onSuccess }: CreateAssetTypeModalProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    if (!open) return;
    setFormData(initialForm());
    setError(null);
  }, [open]);

  const handleChange =
    (field: keyof ReturnType<typeof initialForm>) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setFormData((prev) => ({ ...prev, [field]: value }));
    };

  const handleNumberChange = (field: 'upward_alert_threshold' | 'downward_alert_threshold') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value === '' ? '' : parseFloat(e.target.value);
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleIntegerChange =
    (field: 'cadence_days' | 'reminder_days_before') => (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value === '' ? '' : parseInt(e.target.value, 10);
      setFormData((prev) => ({ ...prev, [field]: value }));
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const submitData = {
        asset_type: formData.asset_type.trim(),
        valuation_category: formData.valuation_category || null,
        cadence_days: formData.cadence_days === '' ? null : formData.cadence_days,
        reminder_flag: formData.reminder_flag,
        reminder_days_before: formData.reminder_flag ? formData.reminder_days_before || 7 : null,
        reminder_frequency: formData.reminder_flag ? formData.reminder_frequency || 'daily' : null,
        upward_alert_threshold: formData.upward_alert_threshold === '' ? null : formData.upward_alert_threshold,
        downward_alert_threshold: formData.downward_alert_threshold === '' ? null : formData.downward_alert_threshold,
        requires_initial_valuation: formData.requires_initial_valuation,
        insurance_required: formData.insurance_required,
        valuation_document_required: formData.valuation_document_required,
      };

      await createAssetTypeConfig(submitData);

      const successMessage = 'Asset type configuration created successfully';

      onSuccess(successMessage);
      onClose();
    } catch (err: unknown) {
      console.error('Error creating asset type config:', err);
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || 'Failed to create asset type configuration');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="asset-modal-overlay"
      role="presentation"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div className="asset-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="asset-modal-header">
          <h4>Create New Asset Type</h4>
        </div>

        {error && <div className="asset-type-alert error asset-modal-inline-alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="asset-modal-body">
            <div className="asset-field-row">
              <label htmlFor="create-asset-type-name">Asset Type</label>
              <Input
                id="create-asset-type-name"
                required
                value={formData.asset_type}
                onChange={handleChange('asset_type')}
                maxLength={50}
                placeholder="e.g. Real Estate, Gold"
              />
            </div>

            <div className="asset-field-row">
              <label htmlFor="create-valuation-category">Valuation Category</label>
              <Select
                value={toSelectValue(formData.valuation_category || '')}
                onValueChange={(v) =>
                  setFormData((prev) => ({ ...prev, valuation_category: fromSelectValue(v) }))
                }
              >
                <SelectTrigger id="create-valuation-category" className="w-full min-w-0">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SELECT_EMPTY}>Select</SelectItem>
                  {VALIDATION_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="asset-field-row">
              <label htmlFor="create-cadence-days">Cadence (Days)</label>
              <Input
                id="create-cadence-days"
                type="number"
                min={1}
                value={formData.cadence_days}
                onChange={handleIntegerChange('cadence_days')}
              />
            </div>

            <div className="asset-checkbox">
              <Checkbox
                id="create-asset-reminder-flag"
                checked={formData.reminder_flag}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, reminder_flag: Boolean(checked) }))
                }
              />
              <Label htmlFor="create-asset-reminder-flag">Send Reminders</Label>
            </div>

            {formData.reminder_flag && (
              <>
                <div className="asset-field-row">
                  <label htmlFor="create-reminder-days">Days Before Revaluation</label>
                  <Input
                    id="create-reminder-days"
                    type="number"
                    min={1}
                    value={formData.reminder_days_before || 7}
                    onChange={handleIntegerChange('reminder_days_before')}
                  />
                </div>
                <div className="asset-field-row">
                  <label htmlFor="create-reminder-frequency">Reminder Frequency</label>
                  <Select
                    value={formData.reminder_frequency || 'daily'}
                    onValueChange={(v) =>
                      setFormData((prev) => ({ ...prev, reminder_frequency: v }))
                    }
                  >
                    <SelectTrigger id="create-reminder-frequency" className="w-full min-w-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            <div className="asset-field-row">
              <label htmlFor="create-upward-threshold">Upward Alert Threshold (%)</label>
              <Input
                id="create-upward-threshold"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={formData.upward_alert_threshold}
                onChange={handleNumberChange('upward_alert_threshold')}
              />
            </div>

            <div className="asset-field-row">
              <label htmlFor="create-downward-threshold">Downward Alert Threshold (%)</label>
              <Input
                id="create-downward-threshold"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={formData.downward_alert_threshold}
                onChange={handleNumberChange('downward_alert_threshold')}
              />
            </div>

            <div className="asset-checkbox">
              <Checkbox
                id="create-asset-requires-initial-valuation"
                checked={formData.requires_initial_valuation}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, requires_initial_valuation: Boolean(checked) }))
                }
              />
              <Label htmlFor="create-asset-requires-initial-valuation">Requires Initial Valuation</Label>
            </div>

            <div className="asset-checkbox">
              <Checkbox
                id="create-asset-insurance-required"
                checked={formData.insurance_required}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, insurance_required: Boolean(checked) }))
                }
              />
              <Label htmlFor="create-asset-insurance-required">Insurance Required</Label>
            </div>

            <div className="asset-checkbox">
              <Checkbox
                id="create-asset-valuation-document-required"
                checked={formData.valuation_document_required}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({ ...prev, valuation_document_required: Boolean(checked) }))
                }
              />
              <Label htmlFor="create-asset-valuation-document-required">Valuation Document Required</Label>
            </div>
          </div>

          <div className="asset-modal-footer">
            <Button type="button" variant="secondary" onClick={() => !loading && onClose()} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !formData.asset_type.trim()}>
              {loading ? 'Creating…' : 'Create Asset Type'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateAssetTypeModal;
