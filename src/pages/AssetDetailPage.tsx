/**
 * Asset Detail Page
 * Asset workspace with tabs for different views
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { canManageAssets } from '../utils/authorization';
import { getAssetById, getInsuranceHistory } from '../services/api/assetService';
import { getLatestValuation } from '../services/api/valuationService';
import { getValuationHistory } from '../services/api/valuationService';
import StatusBadge from '../components/shared/StatusBadge';
import ManualValuationForm from '../components/shared/ManualValuationForm';
import AssetReleaseDialog from '../components/shared/AssetReleaseDialog';
import UpdateInsuranceDialog from '../components/shared/UpdateInsuranceDialog';
import { formatDateIST, formatTimestampIST } from '../utils/dateUtils';
import { PageHeader } from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import './AssetDetailPage.css';
import { displayAssetId } from '../utils/assetId';

const TAB_OVERVIEW = 'overview';
const TAB_VALUATION = 'valuation';
const TAB_INSURANCE = 'insurance';
const TAB_REVALUATION = 'revaluation';

const formatLtvRatio = (value: unknown) => {
  if (value === null || value === undefined || value === '') return 'Not available';
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `${numericValue.toFixed(2)}%` : 'Not available';
};
const formatPercentValue = (value: unknown) => {
  if (value === null || value === undefined || value === '') return '—';
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `${numericValue.toFixed(2)}%` : '—';
};

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="h-full border-slate-200 shadow-sm">
      <CardHeader className="space-y-0 pb-3">
        <CardTitle className="text-base font-semibold text-slate-900">{title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

const AssetDetailPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [asset, setAsset] = useState<Record<string, unknown> | null>(null);
  const [latestValuation, setLatestValuation] = useState<Record<string, unknown> | null>(null);
  const [valuationHistory, setValuationHistory] = useState<Record<string, unknown>[]>([]);
  const [insuranceHistory, setInsuranceHistory] = useState<Record<string, unknown>[]>([]);
  const [activeTab, setActiveTab] = useState(TAB_OVERVIEW);
  const [showValuationDialog, setShowValuationDialog] = useState(false);
  const [showReleaseDialog, setShowReleaseDialog] = useState(false);
  const [showInsuranceDialog, setShowInsuranceDialog] = useState(false);

  const loadAssetData = useCallback(async () => {
    try {
      setLoading(true);
      const [assetData, valuation, history, insurance] = await Promise.all([
        getAssetById(id as string),
        getLatestValuation(id as string).catch(() => null),
        getValuationHistory(id as string).catch(() => []),
        getInsuranceHistory(id as string).catch(() => []),
      ]);
      setAsset(assetData as Record<string, unknown>);
      setLatestValuation(valuation as Record<string, unknown> | null);
      setValuationHistory((history || []) as Record<string, unknown>[]);
      setInsuranceHistory((insurance || []) as Record<string, unknown>[]);
    } catch {
      setError('Failed to load asset details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAssetData();
  }, [loadAssetData]);

  const handleValuationUpdate = (meta?: { staged?: boolean }) => {
    if (meta?.staged) {
      loadAssetData();
      return;
    }
    setShowValuationDialog(false);
    loadAssetData();
  };

  const handleAssetRelease = () => {
    setShowReleaseDialog(false);
    loadAssetData();
  };

  const handleInsuranceUpdate = () => {
    setShowInsuranceDialog(false);
    loadAssetData();
  };

  const canEdit = canManageAssets(user);
  const canRelease = canEdit && asset?.status !== 'Released';
  const canUpdateInsurance = canEdit && asset?.status !== 'Released';
  const hasRevaluationTab = !!asset?.next_valuation_date;

  useEffect(() => {
    if (!hasRevaluationTab && activeTab === TAB_REVALUATION) {
      setActiveTab(TAB_OVERVIEW);
    }
  }, [hasRevaluationTab, activeTab]);

  const downloadFile = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="asset-detail-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="asset-detail-alert" role="alert">
        {error || 'Asset not found'}
      </div>
    );
  }

  const valuedAssetId = displayAssetId(asset.valued_asset_id);

  return (
    <>
      <PageHeader
        title={valuedAssetId}
        items={[
          { label: 'Search Assets', to: '/search' },
          { label: valuedAssetId },
        ]}
      />

      {canEdit && (
        <div className="asset-detail-actions">
          {asset.status !== 'Released' && asset.valuation_category === 'Manual Valuation' && (
            <Button type="button" onClick={() => setShowValuationDialog(true)}>
              Update Valuation
            </Button>
          )}
          {canUpdateInsurance && (
            <Button type="button" variant="secondary" onClick={() => setShowInsuranceDialog(true)}>
              Update Insurance
            </Button>
          )}
          {canRelease && (
            <Button type="button" variant="destructive" onClick={() => setShowReleaseDialog(true)}>
              Release Asset
            </Button>
          )}
        </div>
      )}

      <Card className="overflow-hidden border-slate-200 shadow-sm">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-0">
          <div className="flex justify-start border-b border-slate-200 px-4 py-4 sm:px-6">
            <TabsList
              aria-label="Asset detail sections"
              className="mb-0 h-auto min-h-10 w-fit max-w-full flex-wrap justify-start gap-1 rounded-[14px] !border !border-[#e2e5eb] !bg-[#e8eaef] p-1 text-[#4b5563]"
            >
              <TabsTrigger
                compact
                value={TAB_OVERVIEW}
                className="rounded-[10px] px-3 py-1.5 text-sm font-semibold !text-[#4b5563] data-[state=active]:!text-[#003563]"
              >
                Overview
              </TabsTrigger>
              <TabsTrigger
                compact
                value={TAB_VALUATION}
                className="rounded-[10px] px-3 py-1.5 text-sm font-semibold !text-[#4b5563] data-[state=active]:!text-[#003563]"
              >
                Valuation history
              </TabsTrigger>
              <TabsTrigger
                compact
                value={TAB_INSURANCE}
                className="rounded-[10px] px-3 py-1.5 text-sm font-semibold !text-[#4b5563] data-[state=active]:!text-[#003563]"
              >
                Insurance history
              </TabsTrigger>
              {hasRevaluationTab ? (
                <TabsTrigger
                  compact
                  value={TAB_REVALUATION}
                  className="rounded-[10px] px-3 py-1.5 text-sm font-semibold !text-[#4b5563] data-[state=active]:!text-[#003563]"
                >
                  Revaluation status
                </TabsTrigger>
              ) : null}
            </TabsList>
          </div>

          <TabsContent value={TAB_OVERVIEW} className="mt-0 p-4 sm:p-6">
            <div className="asset-detail-grid">
              <DetailSection title="Asset details">
                <div className="kv">
                  <span>Asset ID</span>
                  <strong>{valuedAssetId}</strong>
                </div>
                <div className="kv">
                  <span>Source System</span>
                  <strong>{String(asset.source_system ?? '')}</strong>
                </div>
                <div className="kv">
                  <span>Source Asset ID</span>
                  <strong>{String(asset.source_asset_id ?? '')}</strong>
                </div>
                <div className="kv">
                  <span>Asset Type</span>
                  <strong>{String(asset.asset_type ?? '')}</strong>
                </div>
                <div className="asset-detail-badges">
                  <span className="kv-inline">
                    Status <StatusBadge status={String(asset.status)} />
                  </span>
                  {asset.asset_status ? (
                    <span className="kv-inline">
                      Collateralized <StatusBadge status={String(asset.asset_status)} />
                    </span>
                  ) : null}
                </div>
              </DetailSection>

              <div className="asset-detail-stack">
                <DetailSection title="Current valuation">
                  {latestValuation ? (
                    <>
                      <div className="mb-3 text-2xl font-bold tracking-tight text-[#003563]">
                        {String(latestValuation.currency ?? '')}{' '}
                        {latestValuation.valuation_amount
                          ? parseFloat(String(latestValuation.valuation_amount)).toLocaleString('en-IN', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : '—'}
                      </div>
                      <div className="kv">
                        <span>Valuation Date</span>
                        <strong>
                          {latestValuation.valuation_date
                            ? formatTimestampIST(String(latestValuation.valuation_date))
                            : latestValuation.created_at
                              ? formatTimestampIST(String(latestValuation.created_at))
                              : 'N/A'}
                        </strong>
                      </div>
                      <div className="kv">
                        <span>LTV Ratio (%)</span>
                        <strong>{formatLtvRatio(asset.ltvRatio ?? asset.ltv_ratio)}</strong>
                      </div>
                      <div className="kv">
                        <span>LTV Raw</span>
                        <strong>{asset.ltv != null ? Number(asset.ltv).toFixed(6) : '—'}</strong>
                      </div>
                      <div className="kv">
                        <span>Method</span>
                        <strong>{String(latestValuation.valuation_method ?? '')}</strong>
                      </div>
                      {latestValuation.created_by ? (
                        <div className="kv">
                          <span>Updated by</span>
                          <strong>{String(latestValuation.created_by)}</strong>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="asset-detail-muted">No valuation available</div>
                  )}
                </DetailSection>
                <DetailSection title="Empanelled vendor">
                  <div className="kv">
                    <span>Empanelled Vendor Name</span>
                    <strong>
                      {asset.empanelled_vendor_name && String(asset.empanelled_vendor_name).trim()
                        ? String(asset.empanelled_vendor_name)
                        : 'Not available'}
                    </strong>
                  </div>
                </DetailSection>
              </div>

              <DetailSection title="Borrower details">
                <div className="kv">
                  <span>Group Borrower Name</span>
                  <strong>{asset.group_borrower_name != null ? String(asset.group_borrower_name) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Group Borrower ID</span>
                  <strong>{asset.group_borrower_id != null ? String(asset.group_borrower_id) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Group Borrower CIF</span>
                  <strong>{asset.group_borrower_cif != null ? String(asset.group_borrower_cif) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Group Borrower PAN</span>
                  <strong>{asset.group_borrower_pan != null ? String(asset.group_borrower_pan) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Borrower Name</span>
                  <strong>{asset.borrower_name != null ? String(asset.borrower_name) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Borrower ID</span>
                  <strong>{asset.borrower_id != null ? String(asset.borrower_id) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Borrower CIF</span>
                  <strong>{asset.borrower_cif != null ? String(asset.borrower_cif) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Borrower PAN</span>
                  <strong>{asset.borrower_pan != null ? String(asset.borrower_pan) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>Home Branch Location</span>
                  <strong>{asset.home_branch_location != null ? String(asset.home_branch_location) : '—'}</strong>
                </div>
                <div className="kv">
                  <span>RM Code</span>
                  <strong>{asset.rm_code != null ? String(asset.rm_code) : '—'}</strong>
                </div>
              </DetailSection>

              <div className="asset-detail-stack">
                <DetailSection title="Facility details">
                  <div className="kv">
                    <span>Facility ID</span>
                    <strong>{asset.facility_id != null ? String(asset.facility_id) : '—'}</strong>
                  </div>
                  <div className="kv">
                    <span>Facility Name</span>
                    <strong>{asset.facility_name != null ? String(asset.facility_name) : '—'}</strong>
                  </div>
                  <div className="kv">
                    <span>Facility Type</span>
                    <strong>{asset.facility_type != null ? String(asset.facility_type) : '—'}</strong>
                  </div>
                  <div className="kv">
                    <span>Facility Currency</span>
                    <strong>{asset.facility_currency != null ? String(asset.facility_currency) : '—'}</strong>
                  </div>
                  <div className="kv">
                    <span>Facility Amount</span>
                    <strong>
                      {asset.facility_amount != null
                        ? parseFloat(String(asset.facility_amount)).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : '—'}
                    </strong>
                  </div>
                  <div className="kv">
                    <span>Outstanding</span>
                    <strong>
                      {asset.outstanding != null
                        ? parseFloat(String(asset.outstanding)).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : '—'}
                    </strong>
                  </div>
                  <div className="kv">
                    <span>Outstanding Currency</span>
                    <strong>{asset.outstanding_currency != null ? String(asset.outstanding_currency) : '—'}</strong>
                  </div>
                  <div className="kv">
                    <span>Collateral Percentage</span>
                    <strong>{formatPercentValue(asset.collateralPercentage ?? asset.collateral_percentage)}</strong>
                  </div>
                  <div className="kv">
                    <span>LTV Ratio (%)</span>
                    <strong>{formatLtvRatio(asset.ltvRatio ?? asset.ltv_ratio)}</strong>
                  </div>
                </DetailSection>
                <DetailSection title="Latest documentation">
                  {asset.insurance_document_url ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        downloadFile(String(asset.insurance_document_url), `insurance_document_${valuedAssetId}`)
                      }
                    >
                      Download document
                    </Button>
                  ) : (
                    <div className="asset-detail-muted">No documentation available</div>
                  )}
                </DetailSection>
              </div>
            </div>
          </TabsContent>

          <TabsContent value={TAB_VALUATION} className="mt-0 p-4 sm:p-6">
            <div className="asset-detail-table-head">
              <h3 className="text-base font-semibold text-slate-900">Valuation history</h3>
              {valuationHistory.length > 0 && valuationHistory.some((val) => val.valuation_document_url) ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const documentsWithUrls = valuationHistory.filter((val) => val.valuation_document_url);
                    documentsWithUrls.forEach((val, index) => {
                      setTimeout(() => {
                        downloadFile(
                          String(val.valuation_document_url),
                          `valuation_${val.valuation_date || val.created_at || index}_${valuedAssetId}`,
                        );
                      }, index * 200);
                    });
                  }}
                >
                  Download all documents
                </Button>
              ) : null}
            </div>
            {valuationHistory.length === 0 ? (
              <div className="asset-detail-info">No valuation history available</div>
            ) : (
              <div className="asset-detail-table-wrap">
                <table className="asset-detail-table">
                  <thead>
                    <tr>
                      <th>Valuation Date</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Created Date</th>
                      <th>Created By</th>
                      <th>Notes</th>
                      <th>Document</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...valuationHistory]
                      .sort((a, b) => {
                        const dateA = a.valuation_date ? new Date(String(a.valuation_date)).getTime() : 0;
                        const dateB = b.valuation_date ? new Date(String(b.valuation_date)).getTime() : 0;
                        return dateB - dateA;
                      })
                      .map((val) => (
                        <tr key={String(val.id)}>
                          <td>{val.valuation_date ? formatTimestampIST(String(val.valuation_date)) : '-'}</td>
                          <td>
                            {String(val.currency ?? '')}{' '}
                            {val.valuation_amount
                              ? parseFloat(String(val.valuation_amount)).toLocaleString('en-IN', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })
                              : '—'}
                          </td>
                          <td>{String(val.valuation_method ?? '')}</td>
                          <td>{val.created_at ? formatTimestampIST(String(val.created_at)) : '-'}</td>
                          <td>{val.created_by ? String(val.created_by) : '-'}</td>
                          <td className="asset-detail-notes-cell">{val.notes ? String(val.notes) : '-'}</td>
                          <td>
                            {val.valuation_document_url ? (
                              <Button
                                type="button"
                                variant="link"
                                size="sm"
                                className="h-auto p-0"
                                onClick={() =>
                                  downloadFile(
                                    String(val.valuation_document_url),
                                    `valuation_${val.valuation_date || val.created_at || val.id}_${valuedAssetId}`,
                                  )
                                }
                              >
                                Download
                              </Button>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value={TAB_INSURANCE} className="mt-0 p-4 sm:p-6">
            <div className="asset-detail-table-head">
              <h3 className="text-base font-semibold text-slate-900">Insurance history</h3>
              {canUpdateInsurance ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowInsuranceDialog(true)}>
                  Update insurance
                </Button>
              ) : null}
            </div>

            {insuranceHistory.length === 0 ? (
              <div className="asset-detail-info">No insurance history available</div>
            ) : (
              <div className="asset-detail-table-wrap">
                <table className="asset-detail-table">
                  <thead>
                    <tr>
                      <th>Effective Date</th>
                      <th>Provider</th>
                      <th>Sum Insured</th>
                      <th>Policy Start</th>
                      <th>Policy End</th>
                      <th>Document</th>
                      <th>Updated By</th>
                      <th>Updated At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...insuranceHistory].map((row) => (
                      <tr key={String(row.id)}>
                        <td>{row.effective_date ? formatDateIST(String(row.effective_date)) : '-'}</td>
                        <td>{row.insurance_provider ? String(row.insurance_provider) : '-'}</td>
                        <td>
                          {row.sum_insured !== null && row.sum_insured !== undefined
                            ? parseFloat(String(row.sum_insured)).toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : '-'}
                        </td>
                        <td>
                          {row.policy_start_date ? formatDateIST(String(row.policy_start_date)) : '-'}
                        </td>
                        <td>
                          {row.policy_end_date ? formatDateIST(String(row.policy_end_date)) : '-'}
                        </td>
                        <td>
                          {row.insurance_document_url ? (
                            <Button
                              type="button"
                              variant="link"
                              size="sm"
                              className="h-auto p-0"
                              onClick={() =>
                                downloadFile(
                                  String(row.insurance_document_url),
                                  `insurance_${valuedAssetId}_${row.effective_date || row.id}`,
                                )
                              }
                            >
                              Download
                            </Button>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>{row.created_by ? String(row.created_by) : '-'}</td>
                        <td>{row.created_at ? formatTimestampIST(String(row.created_at)) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {hasRevaluationTab ? (
            <TabsContent value={TAB_REVALUATION} className="mt-0 p-4 sm:p-6">
              <DetailSection title="Revaluation status">
                <div className="kv">
                  <span>Last Valuation Date</span>
                  <strong>
                    {latestValuation?.valuation_date
                      ? formatTimestampIST(String(latestValuation.valuation_date))
                      : asset.last_valuation_date
                        ? formatTimestampIST(String(asset.last_valuation_date))
                        : 'N/A'}
                  </strong>
                </div>
                <div className="kv">
                  <span>Next Valuation Date</span>
                  <strong>{formatDateIST(String(asset.next_valuation_date))}</strong>
                </div>
              </DetailSection>
            </TabsContent>
          ) : null}
        </Tabs>
      </Card>

      {showValuationDialog && (
        <ManualValuationForm
          asset={asset}
          currentValuation={latestValuation}
          open={showValuationDialog}
          onClose={() => setShowValuationDialog(false)}
          onSuccess={handleValuationUpdate}
        />
      )}

      {showReleaseDialog && (
        <AssetReleaseDialog
          assetId={id}
          asset={asset}
          open={showReleaseDialog}
          onClose={() => setShowReleaseDialog(false)}
          onSuccess={handleAssetRelease}
        />
      )}

      {showInsuranceDialog && (
        <UpdateInsuranceDialog
          open={showInsuranceDialog}
          onClose={() => setShowInsuranceDialog(false)}
          asset={asset}
          onSuccess={handleInsuranceUpdate}
        />
      )}
    </>
  );
};

export default AssetDetailPage;
