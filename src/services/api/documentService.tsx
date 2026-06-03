/**
 * Document Service
 * API calls for document uploads to Azure Blob Storage
 */
import apiClient from './client';
import { interpretMutationResponse } from './mutationOutcome';

/**
 * Upload insurance document
 * @param {number} assetId - Asset ID
 * @param {File} file - File to upload
 * @param {Object} [insuranceDetails] - Optional insurance details to save alongside document
 * @returns {Promise<Object>} - Uploaded document info
 */
export const uploadInsuranceDocument = async (assetId, file, insuranceDetails = {}) => {
  const formData = new FormData();
  formData.append('file', file);
  if (insuranceDetails.insuranceProvider !== undefined) {
    formData.append('insuranceProvider', insuranceDetails.insuranceProvider ?? '');
  }
  if (insuranceDetails.sumInsured !== undefined) {
    formData.append('sumInsured', insuranceDetails.sumInsured ?? '');
  }
  if (insuranceDetails.policyStartDate !== undefined) {
    formData.append('policyStartDate', insuranceDetails.policyStartDate ?? '');
  }
  if (insuranceDetails.policyEndDate !== undefined) {
    formData.append('policyEndDate', insuranceDetails.policyEndDate ?? '');
  }

  const response = await apiClient.post(`/documents/insurance/${assetId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data.data;
};

/**
 * Upload valuation document
 * @param {number} assetId - Asset ID
 * @param {File} file - File to upload
 * @returns {Promise<Object>} - Uploaded document info
 */
export const uploadValuationDocument = async (assetId, file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post(`/documents/valuation/${assetId}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return interpretMutationResponse(response);
};
