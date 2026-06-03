/**
 * Due Assets Page
 * Page showing all assets due for revaluation
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DueOverdueAssetList from '../components/shared/DueOverdueAssetList';
import ManualValuationForm from '../components/shared/ManualValuationForm';
import { CreditPageHeader } from '@/shared/components/credit/CreditPageHeader';
const DueAssetsPage = () => {
  const navigate = useNavigate();
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [showValuationDialog, setShowValuationDialog] = useState(false);

  const handleUpdateValuation = (asset: any) => {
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
    <>
      <CreditPageHeader
        title="Assets Due for Revaluation"
        description="Assets that are due for revaluation based on their configured revaluation frequency"
      />

      <DueOverdueAssetList showDue={true} showOverdue={false} onUpdateValuation={handleUpdateValuation} />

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
    </>
  );
};

export default DueAssetsPage;
