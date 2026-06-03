/**
 * Discrepancy Report Page
 * View and analyze discrepancy reports
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, X } from 'lucide-react';
import { getDiscrepancyReport, exportDiscrepancyReport } from '../services/api/losService';
import { formatTimestampIST } from '../utils/dateUtils';
import { useAssetTypes } from '../hooks/useAssetTypes';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select/select';
import { fromSelectValue, toSelectValue, SELECT_EMPTY } from '@/shared/lib/selectEmpty';
import { PageHeader } from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import { cn } from '@/shared/lib/utils';

type DiscrepancyRow = Record<string, unknown>;

type ReportPayload = {
  report?: {
    total_discrepancies_count?: number;
    matched_with_differences_count?: number;
    missing_in_master_count?: number;
    missing_in_los_count?: number;
  };
  discrepancies: {
    matchedWithDifferences?: DiscrepancyRow[];
    missingInMaster?: DiscrepancyRow[];
    missingInLos?: DiscrepancyRow[];
  };
};

const TAB_MATCHED = 'matched';
const TAB_MISSING_MASTER = 'missingMaster';
const TAB_MISSING_LOS = 'missingLos';

const tableWrapClass = 'overflow-x-auto rounded-lg border border-slate-200';
const tableClass = 'min-w-[720px] w-full border-collapse text-left text-sm';
const thClass = 'border-b border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-600';
const tdClass = 'border-b border-slate-100 px-3 py-2 text-slate-800';

const DiscrepancyReportPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [tabValue, setTabValue] = useState<string>(TAB_MATCHED);
  const [filterAssetType, setFilterAssetType] = useState('');
  const { assetTypes } = useAssetTypes();

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const filters: { assetType?: string } = {};
      if (filterAssetType) filters.assetType = filterAssetType;

      const data = (await getDiscrepancyReport(id, filters)) as ReportPayload;
      setReport(data);
      setError(null);
    } catch {
      setError('Failed to load discrepancy report');
    } finally {
      setLoading(false);
    }
  }, [id, filterAssetType]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExport = async (discrepancyType: string | null = null) => {
    try {
      await exportDiscrepancyReport(id, discrepancyType);
    } catch {
      setError('Failed to export report');
    }
  };

  const goBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="auth-spinner" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <>
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          {error || 'Report not found'}
        </div>
        <Button type="button" variant="secondary" className="gap-2" onClick={() => navigate('/credit/los/uploads')}>
          <ArrowLeft className="size-4 shrink-0" aria-hidden />
          Back to upload history
        </Button>
      </>
    );
  }

  const matched = report.discrepancies.matchedWithDifferences || [];
  const missingMaster = report.discrepancies.missingInMaster || [];
  const missingLos = report.discrepancies.missingInLos || [];
  const summary = report.report;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <PageHeader
            title="Discrepancy report"
            description="Review LOS vs V-Track differences by category, filter by asset type, and export CSV slices or the full report."
            items={[
              { label: 'Upload History', to: '/credit/los/uploads' },
              { label: 'Discrepancy report' },
            ]}
          />
        </div>
        <Button type="button" className="shrink-0 gap-2 self-start lg:mt-10" onClick={() => handleExport()}>
          <Download className="size-4 shrink-0" aria-hidden />
          Export full report
        </Button>
      </div>

      {summary ? (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-sm font-medium text-slate-500">Total discrepancies</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {summary.total_discrepancies_count ?? 0}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Matched with differences</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-700">
                  {summary.matched_with_differences_count ?? 0}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Missing in V-Track</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-red-600">
                  {summary.missing_in_master_count ?? 0}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Missing in LOS</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-sky-700">
                  {summary.missing_in_los_count ?? 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <label className="flex min-w-[200px] flex-1 flex-col gap-2 sm:max-w-sm">
          <span className="text-sm font-medium text-slate-800">Filter by asset type</span>
          <Select
            value={toSelectValue(filterAssetType)}
            onValueChange={(v) => setFilterAssetType(fromSelectValue(v))}
          >
            <SelectTrigger className="w-full min-w-0">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY}>All types</SelectItem>
              {assetTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5 text-slate-700"
          onClick={() => setFilterAssetType('')}
        >
          <X className="size-4 shrink-0" aria-hidden />
          Clear filter
        </Button>
      </div>

      <Card>
        <CardContent className="p-0 sm:p-0">
          <Tabs value={tabValue} onValueChange={setTabValue} className="gap-0">
            <div className="border-b border-slate-200 px-4 pt-4 sm:px-6">
              <TabsList
                aria-label="Discrepancy categories"
                className="mb-0 h-auto min-h-9 w-fit max-w-full flex-wrap justify-start gap-0.5 rounded-[14px] !border !border-[#e2e5eb] !bg-[#e8eaef] text-[#4b5563]"
              >
                <TabsTrigger
                  compact
                  value={TAB_MATCHED}
                  className="rounded-[10px] px-2.5 py-1 text-xs font-semibold !text-[#4b5563] data-[state=active]:!text-[#111827] sm:text-sm"
                >
                  Matched with differences ({matched.length})
                </TabsTrigger>
                <TabsTrigger
                  compact
                  value={TAB_MISSING_MASTER}
                  className="rounded-[10px] px-2.5 py-1 text-xs font-semibold !text-[#4b5563] data-[state=active]:!text-[#111827] sm:text-sm"
                >
                  Missing in V-Track ({missingMaster.length})
                </TabsTrigger>
                <TabsTrigger
                  compact
                  value={TAB_MISSING_LOS}
                  className="rounded-[10px] px-2.5 py-1 text-xs font-semibold !text-[#4b5563] data-[state=active]:!text-[#111827] sm:text-sm"
                >
                  Missing in LOS ({missingLos.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value={TAB_MATCHED} className="p-4 sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-base font-semibold text-slate-900">
                  Matched with differences ({matched.length})
                </h3>
                <Button type="button" variant="secondary" className="w-full gap-2 sm:w-auto" onClick={() => handleExport('Matched with Differences')}>
                  <Download className="size-4 shrink-0" aria-hidden />
                  Export
                </Button>
              </div>
              <div className={tableWrapClass}>
                <table className={tableClass}>
                  <thead>
                    <tr>
                      <th className={thClass}>Asset ID</th>
                      <th className={thClass}>Asset type</th>
                      <th className={thClass}>V-Track customer ID</th>
                      <th className={thClass}>LOS valuation</th>
                      <th className={thClass}>V-Track valuation</th>
                      <th className={thClass}>Difference</th>
                      <th className={thClass}>Variance %</th>
                      <th className={thClass}>Date diff (days)</th>
                      <th className={thClass}>Currency mismatch</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matched.map((d) => {
                      const pv = Number(d.percentage_variance ?? 0);
                      const highVar = Math.abs(pv) > 10;
                      return (
                        <tr key={String(d.id)} className={cn(highVar && 'bg-red-50/80')}>
                          <td className={tdClass}>
                            {String(d.source_system)}_{String(d.source_asset_id)}
                          </td>
                          <td className={tdClass}>{String(d.asset_type ?? '')}</td>
                          <td className={tdClass}>{d.v_track_customer_id ? String(d.v_track_customer_id) : '—'}</td>
                          <td className={tdClass}>
                            {String(d.los_currency ?? '')}{' '}
                            {d.los_valuation_amount
                              ? parseFloat(String(d.los_valuation_amount)).toLocaleString('en-IN', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })
                              : '—'}
                          </td>
                          <td className={tdClass}>
                            {String(d.master_currency ?? '')}{' '}
                            {d.master_valuation_amount
                              ? parseFloat(String(d.master_valuation_amount)).toLocaleString('en-IN', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })
                              : '—'}
                          </td>
                          <td className={tdClass}>
                            {d.amount_difference != null ? (
                              <span
                                className={cn(
                                  Number(d.amount_difference) >= 0 ? 'text-emerald-700' : 'text-red-700',
                                )}
                              >
                                {Number(d.amount_difference) >= 0 ? '+' : ''}
                                {parseFloat(String(d.amount_difference)).toLocaleString('en-IN', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className={cn(tdClass, 'font-medium', highVar ? 'text-red-700' : 'text-slate-900')}>
                            {d.percentage_variance != null ? (
                              <>
                                {Number(d.percentage_variance) >= 0 ? '+' : ''}
                                {parseFloat(String(d.percentage_variance)).toFixed(2)}%
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className={tdClass}>{d.date_difference_days != null ? String(d.date_difference_days) : '—'}</td>
                          <td className={tdClass}>
                            <span
                              className={cn(
                                'inline-flex rounded-full px-2 py-0.5 text-xs font-semibold',
                                d.currency_mismatch
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-emerald-100 text-emerald-800',
                              )}
                            >
                              {d.currency_mismatch ? 'Yes' : 'No'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {matched.length === 0 ? (
                      <tr>
                        <td className={cn(tdClass, 'py-10 text-center text-slate-500')} colSpan={9}>
                          No discrepancies found
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value={TAB_MISSING_MASTER} className="p-4 sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-base font-semibold text-slate-900">Missing in V-Track ({missingMaster.length})</h3>
                <Button type="button" variant="secondary" className="w-full gap-2 sm:w-auto" onClick={() => handleExport('Missing in V-Track')}>
                  <Download className="size-4 shrink-0" aria-hidden />
                  Export
                </Button>
              </div>
              <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
                These assets exist in LOS but are not tracked in V-Track. They may need to be onboarded.
              </div>
              <div className={tableWrapClass}>
                <table className={tableClass}>
                  <thead>
                    <tr>
                      <th className={thClass}>Source system</th>
                      <th className={thClass}>Source asset ID</th>
                      <th className={thClass}>Asset type</th>
                      <th className={thClass}>V-Track customer ID</th>
                      <th className={thClass}>LOS valuation</th>
                      <th className={thClass}>LOS valuation date</th>
                      <th className={thClass}>Currency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {missingMaster.map((d) => (
                      <tr key={String(d.id)}>
                        <td className={tdClass}>{String(d.source_system ?? '')}</td>
                        <td className={tdClass}>{String(d.source_asset_id ?? '')}</td>
                        <td className={tdClass}>{String(d.asset_type ?? '')}</td>
                        <td className={tdClass}>{d.v_track_customer_id ? String(d.v_track_customer_id) : '—'}</td>
                        <td className={tdClass}>
                          {String(d.los_currency ?? '')}{' '}
                          {d.los_valuation_amount
                            ? parseFloat(String(d.los_valuation_amount)).toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : '—'}
                        </td>
                        <td className={tdClass}>
                          {d.los_valuation_date ? formatTimestampIST(String(d.los_valuation_date)) : '—'}
                        </td>
                        <td className={tdClass}>{String(d.los_currency ?? '')}</td>
                      </tr>
                    ))}
                    {missingMaster.length === 0 ? (
                      <tr>
                        <td className={cn(tdClass, 'py-10 text-center text-slate-500')} colSpan={7}>
                          No missing assets found
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value={TAB_MISSING_LOS} className="p-4 sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-base font-semibold text-slate-900">Missing in LOS ({missingLos.length})</h3>
                <Button type="button" variant="secondary" className="w-full gap-2 sm:w-auto" onClick={() => handleExport('Missing in LOS')}>
                  <Download className="size-4 shrink-0" aria-hidden />
                  Export
                </Button>
              </div>
              <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
                These assets are tracked in V-Track but not found in the LOS snapshot. They may be released or in a different LOS system.
              </div>
              <div className={tableWrapClass}>
                <table className={tableClass}>
                  <thead>
                    <tr>
                      <th className={thClass}>V-Track asset ID</th>
                      <th className={thClass}>Source system</th>
                      <th className={thClass}>Source asset ID</th>
                      <th className={thClass}>Asset type</th>
                      <th className={thClass}>V-Track customer ID</th>
                      <th className={thClass}>V-Track valuation</th>
                      <th className={thClass}>V-Track valuation date</th>
                      <th className={thClass}>Currency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {missingLos.map((d) => (
                      <tr key={String(d.id)}>
                        <td className={tdClass}>
                          {String(d.source_system)}_{String(d.source_asset_id)}
                        </td>
                        <td className={tdClass}>{String(d.source_system ?? '')}</td>
                        <td className={tdClass}>{String(d.source_asset_id ?? '')}</td>
                        <td className={tdClass}>{String(d.asset_type ?? '')}</td>
                        <td className={tdClass}>{d.v_track_customer_id ? String(d.v_track_customer_id) : '—'}</td>
                        <td className={tdClass}>
                          {String(d.master_currency ?? '')}{' '}
                          {d.master_valuation_amount
                            ? parseFloat(String(d.master_valuation_amount)).toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })
                            : '—'}
                        </td>
                        <td className={tdClass}>
                          {d.master_valuation_date ? formatTimestampIST(String(d.master_valuation_date)) : '—'}
                        </td>
                        <td className={tdClass}>{String(d.master_currency ?? '')}</td>
                      </tr>
                    ))}
                    {missingLos.length === 0 ? (
                      <tr>
                        <td className={cn(tdClass, 'py-10 text-center text-slate-500')} colSpan={8}>
                          No missing assets found
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </>
  );
};

export default DiscrepancyReportPage;
