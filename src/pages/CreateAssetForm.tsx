/**
 * Create Asset Form (wizard)
 * Used on the create/edit route and as a modal on Active Assets.
 */
import React, { useState, useEffect } from 'react';
import { createAsset, updateAsset, getAssetById } from '../services/api/assetService';
import { getAllAssetTypeConfigs } from '../services/api/configService';
import { formatStagedWorkflowNotice } from '../services/api/mutationOutcome';
import { uploadInsuranceDocument } from '../services/api/documentService';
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
import { ModalDialog } from '@/shared/components/ui/modal';
import { cn } from '@/shared/lib/utils';
import './CreateAssetPage.css';

const PURITY_TYPES = ['22K', '24K', '18K'];
const ASSET_STATUS_OPTIONS = ['Security Perfected', 'Under Deferral', 'Deferral Overdue'];

const STEP_LABELS = ['Asset details', 'Borrower', 'Facility & collateral', 'Review & submit'];

type AssetWizardStepperProps = {
  step: number;
  loading: boolean;
  onStepClick: (idx: number) => void;
};

function AssetWizardStepper({ step, loading, onStepClick }: AssetWizardStepperProps) {
  return (
    <div
      className="create-asset-stepper"
      role="tablist"
      aria-label="Form steps"
      style={{ ['--create-asset-step-fraction' as string]: String(step / (STEP_LABELS.length - 1)) }}
    >
      <div className="create-asset-stepper-track" aria-hidden="true">
        <div className="create-asset-stepper-track-bg" />
        <div className="create-asset-stepper-track-fill" />
      </div>
      <div className="create-asset-stepper-inner">
        {STEP_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            className="create-asset-stepper-item"
            onClick={() => onStepClick(idx)}
            disabled={loading}
            aria-current={step === idx ? 'step' : undefined}
            aria-label={`${label}${step > idx ? ', completed' : step === idx ? ', current' : ''}`}
          >
            <span className={`create-asset-stepper-circle ${step === idx ? 'current' : ''} ${step > idx ? 'done' : ''}`}>
              {idx + 1}
            </span>
            <span className="create-asset-stepper-label">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Helper: use for optional fields so we never send empty string to API
const emptyToNull = (v) => (v == null || String(v).trim() === '' ? null : String(v).trim());
const emptyNumToNull = (v) => {
  if (v == null || String(v).trim() === '') return null;
  const n = parseFloat(v);
  return Number.isNaN(n) ? null : n;
};
const parseNumberInput = (value) => {
  if (value == null) return null;
  const normalized = String(value).replace(/,/g, '').trim();
  if (normalized === '') return null;
  const parsed = parseFloat(normalized);
  return Number.isNaN(parsed) ? null : parsed;
};

export type CreateAssetFormProps = {
  /** When set, form loads asset for edit */
  assetId?: string;
  onDismiss: () => void;
  /**
   * `assetId` is null when create was staged (202). Pass `meta.staged` so the parent can keep the modal open until the user dismisses it.
   */
  onSuccess: (createdOrUpdatedAssetId: string | null, meta?: { staged?: boolean }) => void;
  /** @deprecated Retained for call sites; wizard always uses shared `ModalDialog` (shad overlay). */
  overlay?: boolean;
};

const CreateAssetForm = ({ assetId, onDismiss, onSuccess }: CreateAssetFormProps) => {
  const isEditMode = Boolean(assetId);
  const [loading, setLoading] = useState(false);
  const [loadingAssetTypes, setLoadingAssetTypes] = useState(true);
  const [loadingAsset, setLoadingAsset] = useState(!!assetId);
  const [error, setError] = useState(null);
  const [stagedNotice, setStagedNotice] = useState<string | null>(null);
  const [assetTypes, setAssetTypes] = useState([]);
  const [assetTypeConfigs, setAssetTypeConfigs] = useState([]);

  const [formData, setFormData] = useState({
    sourceSystem: '',
    sourceAssetId: '',
    assetType: '',
    assetStatus: '',
    empanelledVendorName: '',
    currency: 'INR',
    // Borrower section
    groupBorrowerName: '',
    groupBorrowerId: '',
    groupBorrowerCif: '',
    groupBorrowerPan: '',
    borrowerName: '',
    borrowerId: '',
    borrowerCif: '',
    borrowerPan: '',
    homeBranchLocation: '',
    rmCode: '',
    // Facility section
    facilityId: '',
    facilityName: '',
    facilityType: '',
    facilityCurrency: '',
    facilityAmount: '',
    outstanding: '',
    outstandingCurrency: '',
    collateralPercentage: '',
    // Gold fields
    weightGrams: '',
    purityType: '',
    // Equity fields
    stockSymbol: '',
    numberOfShares: '',
    // Fixed Deposit fields
    depositAmount: '',
    maturityDate: '',
    // Insurance details fields
    insuranceProvider: '',
    sumInsured: '',
    policyStartDate: '',
    policyEndDate: '',
  });
  const [insuranceDocumentFile, setInsuranceDocumentFile] = useState(null);
  const [step, setStep] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    // Fetch active asset types from API
    const loadAssetTypes = async () => {
      try {
        setLoadingAssetTypes(true);
        const configs = await getAllAssetTypeConfigs();
        // Filter to only active asset types
        const activeConfigs = configs.filter((config) => config.active);
        const activeTypes = activeConfigs
          .map((config) => config.asset_type)
          .sort();
        setAssetTypes(activeTypes);
        setAssetTypeConfigs(activeConfigs);
      } catch (error) {
        console.error('Error loading asset types:', error);
        setError('Failed to load asset types. Please refresh the page.');
        setAssetTypes([]);
        setAssetTypeConfigs([]);
      } finally {
        setLoadingAssetTypes(false);
      }
    };

    loadAssetTypes();
  }, []);

  // Load asset for edit mode and prefill form
  useEffect(() => {
    if (!assetId) return;
    const loadAsset = async () => {
      try {
        setLoadingAsset(true);
        setError(null);
        setStagedNotice(null);
        const asset = await getAssetById(assetId);
        setFormData({
          sourceSystem: asset.source_system ?? '',
          sourceAssetId: asset.source_asset_id ?? '',
          assetType: asset.asset_type ?? '',
          assetStatus: asset.asset_status ?? '',
          empanelledVendorName: asset.empanelled_vendor_name ?? '',
          currency: asset.currency ?? 'INR',
          groupBorrowerName: asset.group_borrower_name ?? '',
          groupBorrowerId: asset.group_borrower_id ?? '',
          groupBorrowerCif: asset.group_borrower_cif ?? '',
          groupBorrowerPan: asset.group_borrower_pan ?? '',
          borrowerName: asset.borrower_name ?? '',
          borrowerId: asset.borrower_id ?? '',
          borrowerCif: asset.borrower_cif ?? '',
          borrowerPan: asset.borrower_pan ?? '',
          homeBranchLocation: asset.home_branch_location ?? '',
          rmCode: asset.rm_code ?? '',
          facilityId: asset.facility_id ?? '',
          facilityName: asset.facility_name ?? '',
          facilityType: asset.facility_type ?? '',
          facilityCurrency: asset.facility_currency ?? '',
          facilityAmount: asset.facility_amount ?? '',
          outstanding: asset.outstanding ?? '',
          outstandingCurrency: asset.outstanding_currency ?? '',
          collateralPercentage: asset.collateralPercentage ?? asset.collateral_percentage ?? '',
          weightGrams: asset.weight_grams ?? asset.gold_weight_grams ?? '',
          purityType: asset.purity_type ?? asset.gold_purity ?? '',
          stockSymbol: asset.stock_symbol ?? '',
          numberOfShares: asset.number_of_shares ?? '',
          depositAmount: asset.deposit_amount ?? '',
          maturityDate: asset.maturity_date ?? '',
          insuranceProvider: asset.insurance_provider ?? '',
          sumInsured: asset.sum_insured ?? '',
          policyStartDate: asset.policy_start_date ?? '',
          policyEndDate: asset.policy_end_date ?? '',
        });
      } catch (err) {
        console.error('Error loading asset:', err);
        setError(err.response?.data?.message || 'Failed to load asset');
      } finally {
        setLoadingAsset(false);
      }
    };
    loadAsset();
  }, [assetId]);

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setStagedNotice(null);

    try {
      const selectedConfig = assetTypeConfigs.find(
        (config) => config.asset_type === formData.assetType
      );
      const requiresInsurance = selectedConfig?.insurance_required || false;

      // Validate Asset section mandatory
      if (!(formData.assetStatus || '').trim()) {
        setError('Asset Status is required');
        setLoading(false);
        return;
      }
      // Validate Borrower section mandatory
      if (!(formData.groupBorrowerName || '').trim()) {
        setError('Group Borrower Name is required');
        setLoading(false);
        return;
      }
      if (!(formData.groupBorrowerPan || '').trim()) {
        setError('Group Borrower PAN is required');
        setLoading(false);
        return;
      }
      if (!(formData.borrowerName || '').trim()) {
        setError('Borrower Name is required');
        setLoading(false);
        return;
      }
      if (!(formData.homeBranchLocation || '').trim()) {
        setError('Home Branch Location is required');
        setLoading(false);
        return;
      }
      if (!(formData.rmCode || '').trim()) {
        setError('RM Code is required');
        setLoading(false);
        return;
      }
      // Validate Facility section mandatory
      if (!(formData.facilityId || '').trim()) {
        setError('Facility ID is required');
        setLoading(false);
        return;
      }
      if (!(formData.facilityName || '').trim()) {
        setError('Facility Name is required');
        setLoading(false);
        return;
      }
      if (formData.outstanding === '' || formData.outstanding == null || (String(formData.outstanding).trim() === '')) {
        setError('Outstanding is required');
        setLoading(false);
        return;
      }
      if (!(formData.outstandingCurrency || '').trim()) {
        setError('Outstanding Currency is required');
        setLoading(false);
        return;
      }
      if (String(formData.collateralPercentage ?? '').trim() !== '') {
        const collateralPercentage = parseNumberInput(formData.collateralPercentage);
        if (collateralPercentage == null || collateralPercentage < 0 || collateralPercentage > 100) {
          setError('Collateral Percentage must be between 0 and 100');
          setLoading(false);
          return;
        }
      }

      // Build payload: required fields + optional as null when empty (never send empty string)
      const assetData = {
        sourceSystem: (formData.sourceSystem || '').trim(),
        sourceAssetId: (formData.sourceAssetId || '').trim(),
        assetType: (formData.assetType || '').trim(),
        assetStatus: emptyToNull(formData.assetStatus),
        empanelledVendorName: emptyToNull(formData.empanelledVendorName),
        currency: formData.currency || 'INR',
        groupBorrowerName: (formData.groupBorrowerName || '').trim(),
        groupBorrowerId: emptyToNull(formData.groupBorrowerId),
        groupBorrowerCif: emptyToNull(formData.groupBorrowerCif),
        groupBorrowerPan: (formData.groupBorrowerPan || '').trim(),
        borrowerName: (formData.borrowerName || '').trim(),
        borrowerId: emptyToNull(formData.borrowerId),
        borrowerCif: emptyToNull(formData.borrowerCif),
        borrowerPan: emptyToNull(formData.borrowerPan),
        homeBranchLocation: (formData.homeBranchLocation || '').trim(),
        rmCode: (formData.rmCode || '').trim(),
        facilityId: (formData.facilityId || '').trim(),
        facilityName: (formData.facilityName || '').trim(),
        facilityType: emptyToNull(formData.facilityType),
        facilityCurrency: emptyToNull(formData.facilityCurrency),
        facilityAmount: parseNumberInput(formData.facilityAmount),
        outstanding: formData.outstanding !== '' && formData.outstanding != null ? parseFloat(formData.outstanding) : null,
        outstandingCurrency: emptyToNull(formData.outstandingCurrency),
        collateralPercentage: parseNumberInput(formData.collateralPercentage),
      };

      // Asset-type-specific: only add when type matches and value present (or null)
      if (formData.assetType === 'Gold') {
        assetData.weightGrams = emptyNumToNull(formData.weightGrams);
        assetData.purityType = emptyToNull(formData.purityType);
      } else if (formData.assetType === 'Listed Equity') {
        assetData.stockSymbol = emptyToNull(formData.stockSymbol);
        const shares = formData.numberOfShares;
        assetData.numberOfShares = shares !== '' && shares != null ? parseInt(shares, 10) : null;
      } else if (formData.assetType === 'Fixed Deposit') {
        assetData.depositAmount = emptyNumToNull(formData.depositAmount);
        assetData.maturityDate = emptyToNull(formData.maturityDate);
      }

      assetData.insuranceProvider = emptyToNull(formData.insuranceProvider);
      assetData.sumInsured = emptyNumToNull(formData.sumInsured);
      assetData.policyStartDate = emptyToNull(formData.policyStartDate);
      assetData.policyEndDate = emptyToNull(formData.policyEndDate);

      if (isEditMode) {
        const updateResult = await updateAsset(assetId, assetData);
        if (updateResult.staged) {
          setError(null);
          setStagedNotice(formatStagedWorkflowNotice(updateResult));
          onSuccess(assetId, { staged: true });
          return;
        }
        if (requiresInsurance && insuranceDocumentFile) {
          await uploadInsuranceDocument(assetId, insuranceDocumentFile);
        }
        onSuccess(assetId);
        return;
      }

      const createResult = await createAsset(assetData);
      if (createResult.staged) {
        setError(null);
        setStagedNotice(formatStagedWorkflowNotice(createResult));
        onSuccess(null, { staged: true });
        return;
      }

      const asset = createResult.data;
      if (!asset?.id) {
        setError('Unexpected response from server when creating asset.');
        return;
      }

      if (requiresInsurance && insuranceDocumentFile) {
        await uploadInsuranceDocument(asset.id, insuranceDocumentFile);
      }

      onSuccess(String(asset.id));
    } catch (error) {
      console.error('Error creating asset:', error);
      // Extract error message, handling both string and object error formats
      const errorMessage = error.response?.data?.message || 
                          (typeof error.response?.data?.error === 'object' 
                            ? error.response?.data?.error?.message 
                            : error.response?.data?.error) ||
                          error.message || 
                          (isEditMode ? 'Failed to update asset' : 'Failed to create asset');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const showGoldFields = formData.assetType === 'Gold';
  const showEquityFields = formData.assetType === 'Listed Equity';
  const showFixedDepositFields = formData.assetType === 'Fixed Deposit';
  
  const selectedConfig = assetTypeConfigs.find(
    (config) => config.asset_type === formData.assetType
  );
  const showInsuranceDocumentField = selectedConfig?.insurance_required || false;

  const getValidationErrorsForStep = (stepIndex: number) => {
    const err: Record<string, string> = {};
    if (stepIndex === 0) {
      if (!formData.sourceSystem?.trim()) err.sourceSystem = 'Source System is required';
      if (!formData.sourceAssetId?.trim()) err.sourceAssetId = 'Source Asset ID is required';
      if (!formData.assetType?.trim()) err.assetType = 'Asset type is required';
      if (!formData.assetStatus?.trim()) err.assetStatus = 'Asset status is required';
    } else if (stepIndex === 1) {
      if (!formData.groupBorrowerName?.trim()) err.groupBorrowerName = 'Group Borrower Name is required';
      if (!formData.groupBorrowerPan?.trim()) err.groupBorrowerPan = 'Group Borrower PAN is required';
      if (!formData.borrowerName?.trim()) err.borrowerName = 'Borrower Name is required';
      if (!formData.homeBranchLocation?.trim()) err.homeBranchLocation = 'Home Branch Location is required';
      if (!formData.rmCode?.trim()) err.rmCode = 'RM Code is required';
    } else if (stepIndex === 2) {
      if (!formData.facilityId?.trim()) err.facilityId = 'Facility ID is required';
      if (!formData.facilityName?.trim()) err.facilityName = 'Facility Name is required';
      if (formData.outstanding === '' || formData.outstanding == null || String(formData.outstanding).trim() === '') {
        err.outstanding = 'Outstanding is required';
      }
      if (!formData.outstandingCurrency?.trim()) err.outstandingCurrency = 'Outstanding Currency is required';
      if (String(formData.collateralPercentage ?? '').trim() !== '') {
        const collateralPercentage = parseNumberInput(formData.collateralPercentage);
        if (collateralPercentage == null || collateralPercentage < 0 || collateralPercentage > 100) {
          err.collateralPercentage = 'Collateral Percentage must be between 0 and 100';
        }
      }
      if (formData.assetType === 'Gold') {
        if (!formData.weightGrams?.trim() || parseFloat(formData.weightGrams) <= 0) err.weightGrams = 'Weight (grams) is required';
        if (!formData.purityType) err.purityType = 'Purity type is required';
      } else if (formData.assetType === 'Listed Equity') {
        if (!formData.stockSymbol?.trim()) err.stockSymbol = 'Stock symbol is required';
        if (!formData.numberOfShares || parseInt(formData.numberOfShares, 10) < 1) err.numberOfShares = 'Number of shares is required';
      } else if (formData.assetType === 'Fixed Deposit') {
        if (!formData.depositAmount?.trim()) err.depositAmount = 'Deposit amount is required';
        if (!formData.maturityDate) err.maturityDate = 'Maturity date is required';
      }
    }
    return err;
  };

  const validateCurrentStep = () => {
    const err = getValidationErrorsForStep(step);
    setFieldErrors(err);
    return Object.keys(err).length === 0;
  };

  const goToStep = (targetIdx: number) => {
    if (loading || targetIdx === step || targetIdx < 0 || targetIdx > 3) return;
    setError(null);
    setStagedNotice(null);
    if (targetIdx < step) {
      setFieldErrors({});
      setStep(targetIdx);
      return;
    }
    for (let i = step; i < targetIdx; i += 1) {
      const err = getValidationErrorsForStep(i);
      if (Object.keys(err).length > 0) {
        setFieldErrors(err);
        setStep(i);
        return;
      }
    }
    setFieldErrors({});
    setStep(targetIdx);
  };

  const handleNext = () => {
    setError(null);
    setStagedNotice(null);
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(s + 1, 3));
  };

  const handleBack = () => {
    setError(null);
    setStagedNotice(null);
    setFieldErrors({});
    setStep((s) => Math.max(s - 1, 0));
  };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  if (loadingAsset) {
    return (
      <ModalDialog open onClose={onDismiss} className={cn('create-asset-modal', 'create-asset-wizard-shell')}>
        <div className="create-asset-modal-header">
          <h1 id="create-asset-modal-title">{isEditMode ? 'Edit Asset' : 'Create New Asset'}</h1>
          <Button type="button" variant="ghost" size="icon" className="create-asset-modal-close" onClick={onDismiss} aria-label="Close">
            ×
          </Button>
        </div>
        <AssetWizardStepper step={0} loading onStepClick={() => {}} />
        <div className="create-asset-loading create-asset-loading--below-stepper">
          <div className="auth-spinner" />
        </div>
      </ModalDialog>
    );
  }

  return (
    <ModalDialog open onClose={onDismiss} className={cn('create-asset-modal', 'create-asset-wizard-shell')}>
          <div className="create-asset-modal-header">
            <h1 id="create-asset-modal-title">{isEditMode ? 'Edit Asset' : 'Create New Asset'}</h1>
            <Button type="button" variant="ghost" size="icon" className="create-asset-modal-close" onClick={onDismiss} aria-label="Close">
              ×
            </Button>
          </div>

          <AssetWizardStepper step={step} loading={loading} onStepClick={goToStep} />

          {error && (
            <div className="create-asset-alert" role="alert">
              <span>{error}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setError(null);
                  setStagedNotice(null);
                }}
                aria-label="Dismiss"
              >
                ×
              </Button>
            </div>
          )}

          {stagedNotice && !error && (
            <div className="create-asset-staged-notice" role="status">
              <span>{stagedNotice}</span>
              <Button type="button" variant="ghost" size="icon" onClick={() => setStagedNotice(null)} aria-label="Dismiss">
                ×
              </Button>
            </div>
          )}

        <form
          className="create-asset-wizard-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (step !== 3) return;
            if (!validateCurrentStep()) return;
            handleSubmit(e);
          }}
        >
          <div className="create-asset-modal-body">
            <div className={`create-asset-grid${step === 0 ? '' : ' create-asset-step-hidden'}`} aria-hidden={step !== 0}>
            <label className="shad-filter-field">
              <span>Source System *</span>
              <Input aria-invalid={!!fieldErrors.sourceSystem} value={formData.sourceSystem} onChange={(e) => { handleChange('sourceSystem', e.target.value); clearFieldError('sourceSystem'); }} />
              {fieldErrors.sourceSystem && <span className="create-asset-field-error">{fieldErrors.sourceSystem}</span>}
            </label>
            <label className="shad-filter-field">
              <span>Source Asset ID *</span>
              <Input aria-invalid={!!fieldErrors.sourceAssetId} value={formData.sourceAssetId} onChange={(e) => { handleChange('sourceAssetId', e.target.value); clearFieldError('sourceAssetId'); }} />
              {fieldErrors.sourceAssetId && <span className="create-asset-field-error">{fieldErrors.sourceAssetId}</span>}
            </label>

            <label className="shad-filter-field">
              <span>Asset Type *</span>
              <Select
                disabled={loadingAssetTypes || assetTypes.length === 0}
                value={toSelectValue(formData.assetType)}
                onValueChange={(v) => {
                  handleChange('assetType', fromSelectValue(v));
                  clearFieldError('assetType');
                }}
              >
                <SelectTrigger
                  className="w-full min-w-0"
                  aria-invalid={!!fieldErrors.assetType}
                >
                  <SelectValue
                    placeholder={
                      loadingAssetTypes
                        ? 'Loading asset types...'
                        : assetTypes.length === 0
                          ? 'No active asset types available'
                          : 'Select Asset Type'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {loadingAssetTypes ? (
                    <SelectItem value={SELECT_EMPTY}>Loading asset types...</SelectItem>
                  ) : assetTypes.length === 0 ? (
                    <SelectItem value={SELECT_EMPTY}>No active asset types available</SelectItem>
                  ) : (
                    <>
                      <SelectItem value={SELECT_EMPTY}>Select Asset Type</SelectItem>
                      {assetTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
              {fieldErrors.assetType && <span className="create-asset-field-error">{fieldErrors.assetType}</span>}
            </label>

            <label className="shad-filter-field">
              <span>Currency</span>
              <Input value={formData.currency} disabled />
              <small>Currently locked to INR</small>
            </label>

            <h3 className="create-asset-section-title full">Asset Section</h3>
            <label className="shad-filter-field">
              <span>Asset Status *</span>
              <Select
                value={toSelectValue(formData.assetStatus)}
                onValueChange={(v) => {
                  handleChange('assetStatus', fromSelectValue(v));
                  clearFieldError('assetStatus');
                }}
              >
                <SelectTrigger
                  className="w-full min-w-0"
                  aria-invalid={!!fieldErrors.assetStatus}
                >
                  <SelectValue placeholder="Select Asset Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SELECT_EMPTY}>Select Asset Status</SelectItem>
                  {ASSET_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.assetStatus && <span className="create-asset-field-error">{fieldErrors.assetStatus}</span>}
            </label>
            <label className="shad-filter-field">
              <span>Empanelled Vendor Name (optional)</span>
              <Input value={formData.empanelledVendorName} onChange={(e) => handleChange('empanelledVendorName', e.target.value)} />
            </label>
            </div>

            <div className={`create-asset-grid${step === 1 ? '' : ' create-asset-step-hidden'}`} aria-hidden={step !== 1}>
            <h3 className="create-asset-section-title full">Borrower Section</h3>
            <label className="shad-filter-field"><span>Group Borrower Name *</span><Input aria-invalid={!!fieldErrors.groupBorrowerName} value={formData.groupBorrowerName} onChange={(e) => { handleChange('groupBorrowerName', e.target.value); clearFieldError('groupBorrowerName'); }} />{fieldErrors.groupBorrowerName && <span className="create-asset-field-error">{fieldErrors.groupBorrowerName}</span>}</label>
            <label className="shad-filter-field"><span>Group Borrower ID (optional)</span><Input value={formData.groupBorrowerId} onChange={(e) => handleChange('groupBorrowerId', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Group Borrower CIF (optional)</span><Input value={formData.groupBorrowerCif} onChange={(e) => handleChange('groupBorrowerCif', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Group Borrower PAN *</span><Input aria-invalid={!!fieldErrors.groupBorrowerPan} value={formData.groupBorrowerPan} onChange={(e) => { handleChange('groupBorrowerPan', e.target.value); clearFieldError('groupBorrowerPan'); }} />{fieldErrors.groupBorrowerPan && <span className="create-asset-field-error">{fieldErrors.groupBorrowerPan}</span>}</label>
            <label className="shad-filter-field"><span>Borrower Name *</span><Input aria-invalid={!!fieldErrors.borrowerName} value={formData.borrowerName} onChange={(e) => { handleChange('borrowerName', e.target.value); clearFieldError('borrowerName'); }} />{fieldErrors.borrowerName && <span className="create-asset-field-error">{fieldErrors.borrowerName}</span>}</label>
            <label className="shad-filter-field"><span>Borrower ID (optional)</span><Input value={formData.borrowerId} onChange={(e) => handleChange('borrowerId', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Borrower CIF (optional)</span><Input value={formData.borrowerCif} onChange={(e) => handleChange('borrowerCif', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Borrower PAN (optional)</span><Input value={formData.borrowerPan} onChange={(e) => handleChange('borrowerPan', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Home Branch Location *</span><Input aria-invalid={!!fieldErrors.homeBranchLocation} value={formData.homeBranchLocation} onChange={(e) => { handleChange('homeBranchLocation', e.target.value); clearFieldError('homeBranchLocation'); }} />{fieldErrors.homeBranchLocation && <span className="create-asset-field-error">{fieldErrors.homeBranchLocation}</span>}</label>
            <label className="shad-filter-field"><span>RM Code *</span><Input aria-invalid={!!fieldErrors.rmCode} value={formData.rmCode} onChange={(e) => { handleChange('rmCode', e.target.value); clearFieldError('rmCode'); }} />{fieldErrors.rmCode && <span className="create-asset-field-error">{fieldErrors.rmCode}</span>}</label>
            </div>

            <div className={`create-asset-grid${step === 2 ? '' : ' create-asset-step-hidden'}`} aria-hidden={step !== 2}>
            <h3 className="create-asset-section-title full">Facility Section</h3>
            <label className="shad-filter-field"><span>Facility ID *</span><Input aria-invalid={!!fieldErrors.facilityId} value={formData.facilityId} onChange={(e) => { handleChange('facilityId', e.target.value); clearFieldError('facilityId'); }} />{fieldErrors.facilityId && <span className="create-asset-field-error">{fieldErrors.facilityId}</span>}</label>
            <label className="shad-filter-field"><span>Facility Name *</span><Input aria-invalid={!!fieldErrors.facilityName} value={formData.facilityName} onChange={(e) => { handleChange('facilityName', e.target.value); clearFieldError('facilityName'); }} />{fieldErrors.facilityName && <span className="create-asset-field-error">{fieldErrors.facilityName}</span>}</label>
            <label className="shad-filter-field"><span>Facility Type (optional)</span><Input value={formData.facilityType} onChange={(e) => handleChange('facilityType', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Facility Currency (optional)</span><Input value={formData.facilityCurrency} onChange={(e) => handleChange('facilityCurrency', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Facility Amount (optional)</span><Input type="number" min="0" step="0.01" value={formData.facilityAmount} onChange={(e) => handleChange('facilityAmount', e.target.value)} /></label>
            <label className="shad-filter-field"><span>Outstanding *</span><Input aria-invalid={!!fieldErrors.outstanding} type="number" min="0" step="0.01" value={formData.outstanding} onChange={(e) => { handleChange('outstanding', e.target.value); clearFieldError('outstanding'); }} />{fieldErrors.outstanding && <span className="create-asset-field-error">{fieldErrors.outstanding}</span>}</label>
            <label className="shad-filter-field"><span>Outstanding Currency *</span><Input aria-invalid={!!fieldErrors.outstandingCurrency} value={formData.outstandingCurrency} onChange={(e) => { handleChange('outstandingCurrency', e.target.value); clearFieldError('outstandingCurrency'); }} />{fieldErrors.outstandingCurrency && <span className="create-asset-field-error">{fieldErrors.outstandingCurrency}</span>}</label>
            <label className="shad-filter-field">
              <span>Collateral Percentage (optional)</span>
              <Input
                aria-invalid={!!fieldErrors.collateralPercentage}
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={formData.collateralPercentage}
                onChange={(e) => {
                  handleChange('collateralPercentage', e.target.value);
                  clearFieldError('collateralPercentage');
                }}
              />
              {fieldErrors.collateralPercentage && <span className="create-asset-field-error">{fieldErrors.collateralPercentage}</span>}
            </label>

            {showInsuranceDocumentField && (
              <>
                <h3 className="create-asset-section-title full">Insurance Information</h3>
                <div className="create-asset-upload full">
                  <label className="create-asset-upload-btn">
                    {insuranceDocumentFile ? insuranceDocumentFile.name : 'Upload Insurance Document'}
                    <input
                      type="file"
                      className="hidden-input"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setInsuranceDocumentFile(file);
                          clearFieldError('insuranceFile');
                        }
                      }}
                    />
                  </label>
                  <small>
                    {insuranceDocumentFile
                      ? `Selected: ${insuranceDocumentFile.name}`
                      : 'Optional upload. Allowed: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG'}
                  </small>
                  {fieldErrors.insuranceFile && <span className="create-asset-field-error">{fieldErrors.insuranceFile}</span>}
                </div>
                <label className="shad-filter-field"><span>Insurance Provider</span><Input value={formData.insuranceProvider} onChange={(e) => handleChange('insuranceProvider', e.target.value)} /></label>
                <label className="shad-filter-field"><span>Sum Insured</span><Input type="number" min="0" step="0.01" value={formData.sumInsured} onChange={(e) => handleChange('sumInsured', e.target.value)} /></label>
                <label className="shad-filter-field"><span>Policy Start Date</span><Input type="date" value={formData.policyStartDate} onChange={(e) => handleChange('policyStartDate', e.target.value)} /></label>
                <label className="shad-filter-field"><span>Policy End Date</span><Input type="date" value={formData.policyEndDate} onChange={(e) => handleChange('policyEndDate', e.target.value)} /></label>
              </>
            )}

            {showGoldFields && (
              <>
                <h3 className="create-asset-section-title full">Gold Details</h3>
                <label className="shad-filter-field"><span>Weight (grams) *</span><Input aria-invalid={!!fieldErrors.weightGrams} type="number" min="0" step="0.01" value={formData.weightGrams} onChange={(e) => { handleChange('weightGrams', e.target.value); clearFieldError('weightGrams'); }} />{fieldErrors.weightGrams && <span className="create-asset-field-error">{fieldErrors.weightGrams}</span>}</label>
                <label className="shad-filter-field">
                  <span>Purity Type *</span>
                  <Select
                    value={toSelectValue(formData.purityType)}
                    onValueChange={(v) => {
                      handleChange('purityType', fromSelectValue(v));
                      clearFieldError('purityType');
                    }}
                  >
                    <SelectTrigger
                      className="w-full min-w-0"
                      aria-invalid={!!fieldErrors.purityType}
                    >
                      <SelectValue placeholder="Select Purity Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={SELECT_EMPTY}>Select Purity Type</SelectItem>
                      {PURITY_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.purityType && <span className="create-asset-field-error">{fieldErrors.purityType}</span>}
                </label>
              </>
            )}

            {showEquityFields && (
              <>
                <h3 className="create-asset-section-title full">Equity Details</h3>
                <label className="shad-filter-field"><span>Shares Symbol *</span><Input aria-invalid={!!fieldErrors.stockSymbol} value={formData.stockSymbol} onChange={(e) => { handleChange('stockSymbol', e.target.value.toUpperCase()); clearFieldError('stockSymbol'); }} />{fieldErrors.stockSymbol && <span className="create-asset-field-error">{fieldErrors.stockSymbol}</span>}</label>
                <label className="shad-filter-field"><span>Number of Shares *</span><Input aria-invalid={!!fieldErrors.numberOfShares} type="number" min="1" value={formData.numberOfShares} onChange={(e) => { handleChange('numberOfShares', e.target.value); clearFieldError('numberOfShares'); }} />{fieldErrors.numberOfShares && <span className="create-asset-field-error">{fieldErrors.numberOfShares}</span>}</label>
              </>
            )}

            {showFixedDepositFields && (
              <>
                <h3 className="create-asset-section-title full">Fixed Deposit Details</h3>
                <label className="shad-filter-field"><span>Deposit Amount *</span><Input aria-invalid={!!fieldErrors.depositAmount} type="number" min="0" step="0.01" value={formData.depositAmount} onChange={(e) => { handleChange('depositAmount', e.target.value); clearFieldError('depositAmount'); }} />{fieldErrors.depositAmount && <span className="create-asset-field-error">{fieldErrors.depositAmount}</span>}</label>
                <label className="shad-filter-field"><span>Maturity Date *</span><Input aria-invalid={!!fieldErrors.maturityDate} type="date" value={formData.maturityDate} onChange={(e) => { handleChange('maturityDate', e.target.value); clearFieldError('maturityDate'); }} />{fieldErrors.maturityDate && <span className="create-asset-field-error">{fieldErrors.maturityDate}</span>}</label>
              </>
            )}
            </div>

            <div className={`create-asset-grid${step === 3 ? '' : ' create-asset-step-hidden'}`} aria-hidden={step !== 3}>
              <p className="create-asset-review-text">
                Review your entries and click <strong>{isEditMode ? 'Update Asset' : 'Create Asset'}</strong> to finish.
              </p>
            </div>

          </div>

          <div className="create-asset-modal-footer">
            <Button type="button" variant="secondary" onClick={handleBack} disabled={step === 0 || loading || !!stagedNotice}>
              Back
            </Button>
            {step < 3 ? (
              <Button type="button" onClick={handleNext} disabled={loading || !!stagedNotice}>
                Next Step
              </Button>
            ) : (
              <Button type="submit" disabled={loading || !!stagedNotice}>
                {loading ? (isEditMode ? 'Updating...' : 'Creating...') : (isEditMode ? 'Update Asset' : 'Create Asset')}
              </Button>
            )}
          </div>
        </form>
    </ModalDialog>
  );
};

export default CreateAssetForm;

