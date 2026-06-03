/**
 * Legacy route: /admin/config/asset-types/create → opens create modal on Asset Types tab
 */
import React from 'react';
import { Navigate } from 'react-router-dom';

const CreateAssetTypePage = () => (
  <Navigate to="/admin/config/asset-types" replace state={{ openCreateAssetType: true }} />
);

export default CreateAssetTypePage;
