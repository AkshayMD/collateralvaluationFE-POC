import apiClient from './client';
import { interpretMutationResponse } from './mutationOutcome';

/**
 * Asset Service - API calls for asset operations
 */

export type AssetUploadRow = {
  asset_id: string;
  asset_type: string;
  ltv_ratio: string;
  last_valuation_amount: string;
  last_valuation_date: string;
  next_valuation_date: string;
  status: string;
  // Extended optional fields
  rm_code?: string;
  borrower_id?: string;
  borrower_cif?: string;
  borrower_name?: string;
  facility_id?: string;
  facility_amount?: string;
  outstanding?: string;
  asset_status?: string;
  collateral_percentage?: string;
};

export const bulkUploadAssets = async (assets: AssetUploadRow[]) => {
  const response = await apiClient.post('/v2/assets/bulk-upload', { assets });
  return interpretMutationResponse(response);
};

export type BulkUploadProgressEvent =
  | { type: 'progress'; processed: number; total: number; action: 'created' | 'updated'; asset_id: string }
  | { type: 'error'; processed: number; total: number; asset_id: string; message: string }
  | { type: 'done'; created: number; updated: number; failed: { row: number; asset_id: string; error: string }[] };

/**
 * Streams bulk upload progress via SSE (fetch + ReadableStream).
 * Calls onEvent for each parsed SSE message; resolves when the stream ends.
 */
export const bulkUploadAssetsStream = async (
  assets: AssetUploadRow[],
  onEvent: (event: BulkUploadProgressEvent) => void,
  signal?: AbortSignal
): Promise<void> => {
  const { getApiBaseUrl } = await import('../../config/env');
  const { getVTrackAccessToken } = await import('../../utils/authToken');

  const baseUrl = getApiBaseUrl();
  const token = getVTrackAccessToken();

  const response = await fetch(`${baseUrl}/v2/assets/bulk-upload`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ assets }),
    signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Upload failed (${response.status}): ${text}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const event = JSON.parse(line.slice(6)) as BulkUploadProgressEvent;
          onEvent(event);
        } catch {
          // ignore malformed lines
        }
      }
    }
  }
};

/**
 * Create a new asset reference (200: created asset; 202: staged for maker-checker)
 */
export const createAsset = async (assetData) => {
  const response = await apiClient.post('/assets', assetData);
  return interpretMutationResponse(response);
};

/**
 * Update an existing asset (200: updated asset; 202: staged)
 */
export const updateAsset = async (id, assetData) => {
  const response = await apiClient.patch(`/assets/${id}`, assetData);
  return interpretMutationResponse(response);
};

/**
 * Get asset by ID
 */
export const getAssetById = async (id) => {
  const response = await apiClient.get(`/assets/${id}`);
  return response.data.data;
};

/**
 * Search assets
 */
export const searchAssets = async (searchParams) => {
  const params = new URLSearchParams();
  
  if (searchParams.valuedAssetId) {
    params.append('valuedAssetId', searchParams.valuedAssetId);
  }
  if (searchParams.sourceSystem) {
    params.append('sourceSystem', searchParams.sourceSystem);
  }
  if (searchParams.sourceAssetId) {
    params.append('sourceAssetId', searchParams.sourceAssetId);
  }
  if (searchParams.customerId) {
    params.append('customerId', searchParams.customerId);
  }
  if (searchParams.pan) {
    params.append('pan', searchParams.pan);
  }
  if (searchParams.cif) {
    params.append('cif', searchParams.cif);
  }
  if (searchParams.assetType) {
    params.append('assetType', searchParams.assetType);
  }
  if (searchParams.status) {
    params.append('status', searchParams.status);
  }

  // Allow search with no parameters (will return all assets)
  const queryString = params.toString();
  const response = await apiClient.get(`/assets/search${queryString ? `?${queryString}` : ''}`);
  return response.data.data;
};

/**
 * Release an asset
 */
export const releaseAsset = async (id, releaseData) => {
  const response = await apiClient.patch(`/assets/${id}/release`, releaseData);
  return interpretMutationResponse(response);
};

/**
 * Get insurance history for an asset
 */
export const getInsuranceHistory = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/insurance/history`);
  return response.data.data || [];
};

/**
 * Update insurance details for an asset (no document required)
 */
export const updateInsurance = async (assetId, insuranceData) => {
  const response = await apiClient.patch(`/assets/${assetId}/insurance`, insuranceData);
  return response.data.data;
};

/**
 * Create a valuation
 */
export const createValuation = async (assetId, valuationData) => {
  const response = await apiClient.post(`/assets/${assetId}/valuations`, valuationData);
  return response.data.data;
};

/**
 * Get valuation history for an asset
 */
export const getValuationHistory = async (assetId) => {
  const response = await apiClient.get(`/assets/${assetId}/valuations`);
  return response.data.data || [];
};

