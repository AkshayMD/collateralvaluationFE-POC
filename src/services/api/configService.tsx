/**
 * Configuration Service
 * API calls for configuration management (Admin only)
 */
import apiClient from './client';

/**
 * Asset Type Configuration
 */

export const getAllAssetTypeConfigs = async () => {
  const response = await apiClient.get('/config/asset-types');
  return response.data.data;
};

export const createAssetTypeConfig = async (configData) => {
  const response = await apiClient.post('/config/asset-types', configData);
  return response.data.data;
};

export const getAssetTypeConfigById = async (id) => {
  const response = await apiClient.get(`/config/asset-types/${id}`);
  return response.data.data;
};

export const updateAssetTypeConfig = async (id, updates) => {
  const response = await apiClient.patch(`/config/asset-types/${id}`, updates);
  return response.data.data;
};

export const getConfigHistory = async (id) => {
  const response = await apiClient.get(`/config/asset-types/${id}/history`);
  return response.data.data;
};

/**
 * Gold Configuration
 */

export const getGoldConfig = async () => {
  const response = await apiClient.get('/config/gold');
  return response.data.data;
};

export const updateGoldConfig = async (updates) => {
  const response = await apiClient.patch('/config/gold', updates);
  return response.data.data;
};

/**
 * Equity Prices
 */

export const getAllEquityPrices = async () => {
  const response = await apiClient.get('/config/equity/prices');
  return response.data.data;
};

export const getEquityPriceBySymbol = async (symbol) => {
  const response = await apiClient.get(`/config/equity/prices/${symbol}`);
  return response.data.data;
};

export const upsertEquityPrice = async (symbol, price, haircut) => {
  const response = await apiClient.post('/config/equity/prices', { symbol, price, haircut });
  return response.data.data;
};

export const bulkUpdateEquityPrices = async (prices) => {
  const response = await apiClient.post('/config/equity/prices/bulk', { prices });
  return response.data.data;
};

export const deleteEquityPrice = async (symbol) => {
  const response = await apiClient.delete(`/config/equity/prices/${symbol}`);
  return response.data.data;
};

/**
 * Currency Configuration
 */

export const getAllCurrencies = async () => {
  const response = await apiClient.get('/config/currencies');
  return response.data.data;
};

/**
 * Daily price feed sync + valuation recalculation (Admin)
 * Triggers Gold + Listed Equity sync and daily System valuations.
 */
export const triggerValuationSync = async () => {
  const response = await apiClient.post('/admin/trigger-valuation-sync');
  return response.data.data;
};

/**
 * Gold-only sync (Admin).
 */
export const triggerGoldSync = async () => {
  const response = await apiClient.post('/admin/trigger-gold-sync');
  return response.data.data;
};

/**
 * Equity-only sync (Admin) - Twelve Data.
 */
export const triggerEquitySync = async () => {
  const response = await apiClient.post('/admin/trigger-equity-sync');
  return response.data.data;
};

/**
 * Equity-only sync (Admin) - Yahoo Finance.
 */
export const triggerEquitySyncYahoo = async () => {
  const response = await apiClient.post('/admin/trigger-equity-sync-yahoo');
  return response.data.data;
};

/**
 * Get price feed sync status for an asset type (Admin).
 *
 * @param {'gold'|'listed-equity'} type
 */
export const getAssetTypeSyncStatus = async (type) => {
  const response = await apiClient.get(`/admin/asset-types/${type}/sync-status`);
  return response.data.data;
};

/**
 * API Configuration Management (Admin)
 */

export const getAllApiConfigurations = async (assetType = null) => {
  const params = assetType ? { asset_type: assetType } : {};
  const response = await apiClient.get('/config/api-configurations', { params });
  return response.data.data;
};

export const getApiConfigurationById = async (id) => {
  const response = await apiClient.get(`/config/api-configurations/${id}`);
  return response.data.data;
};

export const getApiConfigurationsByAssetType = async (assetType, activeOnly = false) => {
  const params = activeOnly ? { active_only: 'true' } : {};
  const response = await apiClient.get(`/config/api-configurations/asset-type/${assetType}`, { params });
  return response.data.data;
};

export const createApiConfiguration = async (configData) => {
  const response = await apiClient.post('/config/api-configurations', configData);
  return response.data.data;
};

export const updateApiConfiguration = async (id, updateData) => {
  const response = await apiClient.patch(`/config/api-configurations/${id}`, updateData);
  return response.data.data;
};

export const deleteApiConfiguration = async (id) => {
  const response = await apiClient.delete(`/config/api-configurations/${id}`);
  return response.data.data;
};

