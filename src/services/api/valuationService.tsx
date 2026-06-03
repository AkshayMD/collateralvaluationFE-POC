/**
 * Valuation Service
 * API calls for valuation operations
 */
import apiClient from './client';
import { interpretMutationResponse } from './mutationOutcome';

/**
 * Create manual valuation (200: result body; 202: staged for maker-checker)
 */
export const createManualValuation = async (assetId, valuationData) => {
  const response = await apiClient.post(`/assets/${assetId}/valuations/manual`, valuationData);
  return interpretMutationResponse(response);
};

export type ManualValuationWithDocumentInput = {
  file: File;
  valuationAmount: number;
  valuationDate: string;
  notes?: string;
};

/**
 * Create manual valuation with document in one request (multipart).
 * Same 201/202 pattern as {@link createManualValuation}.
 */
export const createManualValuationWithDocument = async (
  assetId: string | number,
  { file, valuationAmount, valuationDate, notes }: ManualValuationWithDocumentInput
) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('valuationAmount', String(valuationAmount));
  formData.append('valuationDate', valuationDate);
  if (notes != null && String(notes).trim() !== '') {
    formData.append('notes', String(notes).trim());
  }

  const response = await apiClient.post(`/assets/${assetId}/valuations/manual-with-document`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return interpretMutationResponse(response);
};

/**
 * Get latest valuation
 */
export const getLatestValuation = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/valuation/latest`);
  return response.data.data;
};

/**
 * Get valuation comparison
 */
export const getValuationComparison = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/valuation/comparison`);
  return response.data.data;
};

/**
 * Recalculate Gold valuation (Admin only)
 */
export const recalculateGoldValuation = async (assetId) => {
  const response = await apiClient.post(`/valuations/gold/recalculate/${assetId}`);
  return response.data.data;
};

/**
 * Recalculate Equity valuation (Admin only)
 */
export const recalculateEquityValuation = async (assetId) => {
  const response = await apiClient.post(`/valuations/equity/recalculate/${assetId}`);
  return response.data.data;
};

/**
 * Trigger daily recalculations (Admin only)
 */
export const triggerDailyRecalculations = async () => {
  const response = await apiClient.post('/valuations/recalculate/daily');
  return response.data.data;
};

/**
 * Get valuation history for an asset
 */
export const getValuationHistory = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/valuations`);
  return response.data.data || [];
};

