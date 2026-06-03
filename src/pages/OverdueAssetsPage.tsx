/**
 * Overdue Assets Page
 * Page showing all overdue assets
 */
import React, { useState } from 'react';
import DueOverdueAssetList from '../components/shared/DueOverdueAssetList';
import { PageHeader } from '@/shared/components/PageHeader';
import ManualValuationForm from '../components/shared/ManualValuationForm';
import './OverdueAssetsPage.css';

const OverdueAssetsPage = () => {
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showValuationDialog, setShowValuationDialog] = useState(false);

  const handleUpdateValuation = (asset) => {
    setSelectedAsset(asset);
    setShowValuationDialog(true);
  };

  const handleValuationSuccess = (meta?: { staged?: boolean }) => {
    if (meta?.staged) {
      return;
    }
    setShowValuationDialog(false);
    setSelectedAsset(null);
    window.location.reload();
  };

  return (
    <div className="overdue-assets-page">
      <PageHeader
        title="Overdue Assets"
        description="Assets that have passed their next valuation date and require immediate attention."
      />

      <DueOverdueAssetList
        showDue={false}
        showOverdue={true}
        onUpdateValuation={handleUpdateValuation}
      />

      {showValuationDialog && selectedAsset && (
        <ManualValuationForm
          asset={selectedAsset}
          open={showValuationDialog}
          onClose={() => {
            setShowValuationDialog(false);
            setSelectedAsset(null);
          }}
          onSuccess={handleValuationSuccess}
        />
      )}
    </div>
  );
};

export default OverdueAssetsPage;
