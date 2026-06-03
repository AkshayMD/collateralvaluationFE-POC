/**
 * Asset Type Configuration Tab
 * Displays and allows editing of asset type configurations
 */
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  getAllAssetTypeConfigs,
  updateAssetTypeConfig,
  getConfigHistory,
} from '../../services/api/configService';
import CreateAssetTypeModal from './CreateAssetTypeModal.tsx';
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
import { formatTimestampIST } from '../../utils/dateUtils';
import './AssetTypeConfigTab.css';

const VALIDATION_CATEGORIES = [
  'Manual Valuation',
  'Formula-based Valuation',
  'Admin Price Table Valuation',
  'Constant Valuation',
];

const AssetTypeConfigTab = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [configs, setConfigs] = useState([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [history, setHistory] = useState([]);
  const [formData, setFormData] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadConfigs();
  }, []);

  useEffect(() => {
    if (location.state?.openCreateAssetType) {
      setCreateModalOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate]);

  const loadConfigs = async () => {
    try {
      setLoading(true);
      const data = await getAllAssetTypeConfigs();
      setConfigs(data);
      setError(null);
    } catch (error) {
      console.error('Error loading configs:', error);
      setError('Failed to load asset type configurations');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (config) => {
    setSelectedConfig(config);
    setFormData({
      valuation_category: config.valuation_category || '',
      cadence_days: config.cadence_days || '',
      reminder_flag: config.reminder_flag || false,
      reminder_days_before: config.reminder_days_before || 7,
      reminder_frequency: config.reminder_frequency || 'daily',
      upward_alert_threshold: config.upward_alert_threshold || '',
      downward_alert_threshold: config.downward_alert_threshold || '',
      requires_initial_valuation: config.requires_initial_valuation || false,
      insurance_required: config.insurance_required || false,
      valuation_document_required: config.valuation_document_required || false,
    });
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedConfig(null);
    setFormData({});
  };

  const handleSave = async () => {
    try {
      const updates = {
        valuation_category: formData.valuation_category || undefined,
        cadence_days: formData.cadence_days === '' ? null : formData.cadence_days,
        reminder_flag: formData.reminder_flag,
        reminder_days_before: formData.reminder_flag ? (formData.reminder_days_before || 7) : undefined,
        reminder_frequency: formData.reminder_flag ? (formData.reminder_frequency || 'daily') : undefined,
        upward_alert_threshold: formData.upward_alert_threshold || undefined,
        downward_alert_threshold: formData.downward_alert_threshold || undefined,
        requires_initial_valuation: formData.requires_initial_valuation,
        insurance_required: formData.insurance_required,
        valuation_document_required: formData.valuation_document_required,
      };

      await updateAssetTypeConfig(selectedConfig.id, updates);
      setSuccess('Asset type configuration updated successfully');
      handleCloseDialog();
      await loadConfigs();
    } catch (error) {
      console.error('Error updating config:', error);
      setError(error.response?.data?.message || 'Failed to update configuration');
    }
  };

  const handleViewHistory = async (config) => {
    try {
      const data = await getConfigHistory(config.id);
      setHistory(data);
      setHistoryDialogOpen(true);
    } catch (error) {
      console.error('Error loading history:', error);
      setError('Failed to load configuration history');
    }
  };

  const getCategoryClass = (category) => {
    switch (category) {
      case 'Manual Valuation':
        return 'pill-default';
      case 'Formula-based Valuation':
        return 'pill-primary';
      case 'Admin Price Table Valuation':
        return 'pill-secondary';
      case 'Constant Valuation':
        return 'pill-success';
      default:
        return 'pill-default';
    }
  };

  const filteredConfigs = configs.filter((config) => {
    if (!config.active) return false;
    const search = searchTerm.trim().toLowerCase();
    if (!search) return true;
    return (
      String(config.asset_type || '').toLowerCase().includes(search) ||
      String(config.valuation_category || '').toLowerCase().includes(search)
    );
  });

  if (loading) {
    return (
      <div className="asset-type-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  return (
    <div className="asset-type-page">
      <div className="asset-type-toolbar">
        <Input
          className="asset-type-search"
          placeholder="Search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Button type="button" onClick={() => setCreateModalOpen(true)}>
          + Add Asset Type
        </Button>
      </div>

      {error && <div className="asset-type-alert error">{error}</div>}
      {success && <div className="asset-type-alert success">{success}</div>}

      <section className="asset-type-table-card">
        <h3>Active Configuration</h3>
        <div className="asset-type-table-wrap">
          <table className="asset-type-table">
            <thead>
              <tr>
                <th>Asset Type</th>
                <th>Valuation Category</th>
                <th>Cadence (Days)</th>
                <th>Reminder</th>
                <th>Alert Thresholds</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredConfigs.map((config) => (
                <tr key={config.id}>
                  <td>{config.asset_type}</td>
                  <td>
                    <span className={`asset-pill ${getCategoryClass(config.valuation_category)}`}>
                      {config.valuation_category || 'Not Set'}
                    </span>
                  </td>
                  <td>{config.cadence_days || 'None'}</td>
                  <td>
                    <span className={`asset-pill ${config.reminder_flag ? 'pill-success' : 'pill-default'}`}>
                      {config.reminder_flag ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td>
                    {config.upward_alert_threshold !== null && config.downward_alert_threshold !== null
                      ? `↑${config.upward_alert_threshold}% / ↓${config.downward_alert_threshold}%`
                      : 'Not Set'}
                  </td>
                  <td>
                    <span className={`asset-pill ${config.active ? 'pill-success' : 'pill-default'}`}>
                      {config.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="asset-type-actions flex flex-wrap gap-1">
                      <Button type="button" variant="outline" size="sm" onClick={() => handleOpenDialog(config)}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => handleViewHistory(config)}>
                        History
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredConfigs.length === 0 && (
                <tr>
                  <td colSpan={7} className="asset-empty">No configurations found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {dialogOpen && selectedConfig && (
        <div className="asset-modal-overlay" role="presentation" onClick={handleCloseDialog}>
          <div className="asset-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="asset-modal-header">
              <h4>Edit Asset Type Configuration</h4>
            </div>
            <div className="asset-modal-body">
              <div className="asset-field-row">
                <label>Asset Type</label>
                <div className="asset-static-value">{selectedConfig.asset_type}</div>
              </div>

              <div className="asset-field-row">
                <label>Valuation Category</label>
                <Select
                  value={toSelectValue(formData.valuation_category || '')}
                  onValueChange={(v) =>
                    setFormData({ ...formData, valuation_category: fromSelectValue(v) })
                  }
                >
                  <SelectTrigger className="w-full min-w-0">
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
                <label>Cadence (Days)</label>
                <Input
                  type="number"
                  value={formData.cadence_days || ''}
                  onChange={(e) => setFormData({ ...formData, cadence_days: e.target.value ? parseInt(e.target.value, 10) : '' })}
                />
              </div>

              <div className="asset-checkbox">
                <Checkbox
                  id="asset-reminder-flag"
                  checked={formData.reminder_flag || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, reminder_flag: Boolean(checked) })}
                />
                <Label htmlFor="asset-reminder-flag">Send Reminders</Label>
              </div>

              {formData.reminder_flag && (
                <>
                  <div className="asset-field-row">
                    <label>Days Before Revaluation</label>
                    <Input
                      type="number"
                      min="1"
                      value={formData.reminder_days_before || 7}
                      onChange={(e) => setFormData({ ...formData, reminder_days_before: e.target.value ? parseInt(e.target.value, 10) : 7 })}
                    />
                  </div>
                  <div className="asset-field-row">
                    <label>Reminder Frequency</label>
                    <Select
                      value={formData.reminder_frequency || 'daily'}
                      onValueChange={(v) => setFormData({ ...formData, reminder_frequency: v })}
                    >
                      <SelectTrigger className="w-full min-w-0">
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
                <label>Upward Alert Threshold (%)</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.upward_alert_threshold || ''}
                  onChange={(e) => setFormData({ ...formData, upward_alert_threshold: e.target.value ? parseFloat(e.target.value) : '' })}
                />
              </div>

              <div className="asset-field-row">
                <label>Downward Alert Threshold (%)</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.downward_alert_threshold || ''}
                  onChange={(e) => setFormData({ ...formData, downward_alert_threshold: e.target.value ? parseFloat(e.target.value) : '' })}
                />
              </div>

              <div className="asset-checkbox">
                <Checkbox
                  id="asset-requires-initial-valuation"
                  checked={formData.requires_initial_valuation || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, requires_initial_valuation: Boolean(checked) })}
                />
                <Label htmlFor="asset-requires-initial-valuation">Requires Initial Valuation</Label>
              </div>

              <div className="asset-checkbox">
                <Checkbox
                  id="asset-insurance-required"
                  checked={formData.insurance_required || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, insurance_required: Boolean(checked) })}
                />
                <Label htmlFor="asset-insurance-required">Insurance Required</Label>
              </div>

              <div className="asset-checkbox">
                <Checkbox
                  id="asset-valuation-document-required"
                  checked={formData.valuation_document_required || false}
                  onCheckedChange={(checked) => setFormData({ ...formData, valuation_document_required: Boolean(checked) })}
                />
                <Label htmlFor="asset-valuation-document-required">Valuation Document Required</Label>
              </div>
            </div>
            <div className="asset-modal-footer">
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

      {historyDialogOpen && (
        <div className="asset-modal-overlay" role="presentation" onClick={() => setHistoryDialogOpen(false)}>
          <div className="asset-modal asset-modal-wide" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="asset-modal-header">
              <h4>Configuration History</h4>
            </div>
            <div className="asset-modal-body">
              <div className="asset-type-table-wrap">
                <table className="asset-type-table">
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Old Value</th>
                      <th>New Value</th>
                      <th>Changed By</th>
                      <th>Changed At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((entry) => (
                      <tr key={entry.id}>
                        <td>{entry.field_name}</td>
                        <td>{entry.old_value || '-'}</td>
                        <td>{entry.new_value || '-'}</td>
                        <td>{entry.changed_by}</td>
                        <td>{formatTimestampIST(entry.changed_at)}</td>
                      </tr>
                    ))}
                    {history.length === 0 && (
                      <tr>
                        <td colSpan={5} className="asset-empty">No history available</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="asset-modal-footer">
              <Button type="button" variant="secondary" onClick={() => setHistoryDialogOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <CreateAssetTypeModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={(message) => {
          setSuccess(message);
          loadConfigs();
        }}
      />
    </div>
  );
};

export default AssetTypeConfigTab;

