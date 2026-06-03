import apiClient from './client';

/**
 * Customer Report Service - API calls for customer/assets reporting
 */

export const getCustomerAssetsReport = async (params = {}) => {
  const searchParams = new URLSearchParams();

  if (params.customerId)  searchParams.append('customerId',  String(params.customerId));
  if (params.pan)         searchParams.append('pan',         String(params.pan));
  if (params.cif)         searchParams.append('cif',         String(params.cif));
  if (params.assetId)     searchParams.append('assetId',     String(params.assetId));
  if (params.facilityId)  searchParams.append('facilityId',  String(params.facilityId));
  if (params.limit)       searchParams.append('limit',       String(params.limit));
  if (params.offset)      searchParams.append('offset',      String(params.offset));

  const qs = searchParams.toString();
  const response = await apiClient.get(`/reports/customer-assets${qs ? `?${qs}` : ''}`);
  return response.data.data;
};

