/**
 * API Configuration Tab
 * Manages API configurations for price feed integrations (Gold and Listed Equity)
 */
import React, { useState, useEffect } from 'react';
import {
  getAllApiConfigurations,
  createApiConfiguration,
  updateApiConfiguration,
  deleteApiConfiguration,
} from '../../services/api/configService';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select/select';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Label } from '@/shared/components/ui/label';
import './ApiConfigurationTab.css';

const ApiConfigurationTab = () => {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [formData, setFormData] = useState({
    asset_type: 'Gold',
    api_name: '',
    endpoint_url: '',
    api_key: '',
    priority: 1,
    active: true,
    additional_config: {},
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    try {
      setLoading(true);
      const data = await getAllApiConfigurations();
      setConfigs(data);
      setError(null);
    } catch (error) {
      console.error('Error loading API configurations:', error);
      setError('Failed to load API configurations');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (config = null) => {
    if (config) {
      setSelectedConfig(config);
      setFormData({
        asset_type: config.asset_type,
        api_name: config.api_name,
        endpoint_url: config.endpoint_url,
        api_key: '', // Don't pre-fill API key for security
        priority: config.priority,
        active: config.active,
        additional_config: config.additional_config || {},
      });
      setShowApiKey(false);
    } else {
      setSelectedConfig(null);
      setFormData({
        asset_type: activeTab === 0 ? 'Gold' : 'Listed Equity',
        api_name: '',
        endpoint_url: '',
        api_key: '',
        priority: 1,
        active: true,
        additional_config: {},
      });
      setShowApiKey(false);
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedConfig(null);
    setFormData({
      asset_type: 'Gold',
      api_name: '',
      endpoint_url: '',
      api_key: '',
      priority: 1,
      active: true,
      additional_config: {},
    });
  };

  const handleSave = async () => {
    try {
      const payload = {
        ...formData,
        api_key: formData.api_key || null, // Send null if empty
      };

      if (selectedConfig) {
        await updateApiConfiguration(selectedConfig.id, payload);
        setSuccess('API configuration updated successfully');
      } else {
        await createApiConfiguration(payload);
        setSuccess('API configuration created successfully');
      }

      await loadConfigs();
      handleCloseDialog();
    } catch (error) {
      console.error('Error saving API configuration:', error);
      setError(error.response?.data?.message || 'Failed to save API configuration');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteApiConfiguration(selectedConfig.id);
      setSuccess('API configuration deleted successfully');
      await loadConfigs();
      setDeleteDialogOpen(false);
      setSelectedConfig(null);
    } catch (error) {
      console.error('Error deleting API configuration:', error);
      setError(error.response?.data?.message || 'Failed to delete API configuration');
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const filteredConfigs = configs.filter(
    (config) => config.asset_type === (activeTab === 0 ? 'Gold' : 'Listed Equity')
  );

  if (loading) {
    return (
      <div className="api-config-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  return (
    <div className="api-config-page">
      <div className="api-config-toolbar">
        <div className="api-tabs" role="tablist" aria-label="API asset type tabs">
          <button type="button" className={`api-tab ${activeTab === 0 ? 'active' : ''}`} onClick={() => handleTabChange(null, 0)}>
            Gold APIs
          </button>
          <button type="button" className={`api-tab ${activeTab === 1 ? 'active' : ''}`} onClick={() => handleTabChange(null, 1)}>
            Listed Equity APIs
          </button>
        </div>
        <Button type="button" onClick={() => handleOpenDialog()}>
          + Add API Configuration
        </Button>
      </div>

      {error && <div className="api-alert error">{error}</div>}
      {success && <div className="api-alert success">{success}</div>}

      <section className="api-table-card">
        <div className="api-table-wrap">
          <table className="api-table">
            <thead>
              <tr>
                <th>API Name</th>
                <th>Endpoint URL</th>
                <th>API Key</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredConfigs.map((config) => (
                <tr key={config.id}>
                  <td><strong>{config.api_name}</strong></td>
                  <td className="api-url">{config.endpoint_url}</td>
                  <td>{config.api_key_masked ? '***' : 'Not set'}</td>
                  <td>{config.priority}</td>
                  <td>
                    <span className={`api-pill ${config.active ? 'active' : 'inactive'}`}>
                      {config.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="api-actions flex flex-wrap gap-1">
                      <Button type="button" variant="outline" size="sm" onClick={() => handleOpenDialog(config)}>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructiveSoft"
                        size="sm"
                        onClick={() => {
                          setSelectedConfig(config);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredConfigs.length === 0 && (
                <tr>
                  <td colSpan={6} className="api-empty">No API configurations found. Click "Add API Configuration" to create one.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {dialogOpen && (
        <div className="api-modal-overlay" role="presentation" onClick={handleCloseDialog}>
          <div className="api-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="api-modal-header">
              <h4>{selectedConfig ? 'Edit API Configuration' : 'Add API Configuration'}</h4>
            </div>
            <div className="api-modal-body">
              <div className="api-field">
                <label>Asset Type</label>
                <Select
                  value={formData.asset_type}
                  onValueChange={(v) => setFormData({ ...formData, asset_type: v })}
                  disabled={!!selectedConfig}
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Gold">Gold</SelectItem>
                    <SelectItem value="Listed Equity">Listed Equity</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="api-field">
                <label>API Name</label>
                <Input
                  value={formData.api_name}
                  onChange={(e) => setFormData({ ...formData, api_name: e.target.value })}
                />
              </div>

              <div className="api-field">
                <label>Endpoint URL</label>
                <Input
                  value={formData.endpoint_url}
                  onChange={(e) => setFormData({ ...formData, endpoint_url: e.target.value })}
                />
              </div>

              <div className="api-field">
                <label>API Key</label>
                <div className="api-key-row">
                  <Input
                    type={showApiKey ? 'text' : 'password'}
                    value={formData.api_key}
                    onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                  />
                  <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={() => setShowApiKey(!showApiKey)}>
                    {showApiKey ? 'Hide' : 'Show'}
                  </Button>
                </div>
              </div>

              <div className="api-field">
                <label>Priority</label>
                <Input
                  type="number"
                  min="1"
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value, 10) || 1 })}
                />
              </div>

              <div className="api-checkbox">
                <Checkbox
                  id="api-config-active"
                  checked={formData.active}
                  onCheckedChange={(checked) => setFormData({ ...formData, active: Boolean(checked) })}
                />
                <Label htmlFor="api-config-active">Active</Label>
              </div>
            </div>
            <div className="api-modal-footer">
              <Button type="button" variant="secondary" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSave} disabled={!formData.api_name || !formData.endpoint_url}>
                {selectedConfig ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteDialogOpen && (
        <div className="api-modal-overlay" role="presentation" onClick={() => setDeleteDialogOpen(false)}>
          <div className="api-modal api-modal-sm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="api-modal-header">
              <h4>Delete API Configuration</h4>
            </div>
            <div className="api-modal-body">
              <p>Are you sure you want to delete "{selectedConfig?.api_name}"? This action cannot be undone.</p>
            </div>
            <div className="api-modal-footer">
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

export default ApiConfigurationTab;
