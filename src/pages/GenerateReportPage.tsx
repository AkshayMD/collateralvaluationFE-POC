/**
 * Generate Report Page
 * Generate discrepancy report from LOS upload
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { generateDiscrepancyReport, getUploadDetails } from '../services/api/losService';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Checkbox } from '../shared/components/ui/checkbox';
import { Label } from '../shared/components/ui/label';
type ReportSummary = {
  total?: number;
  matchedWithDifferences?: number;
  missingInMaster?: number;
  missingInLos?: number;
};

type GenerateResult = {
  reportId?: string;
  summary: ReportSummary;
};

const GenerateReportPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const uploadId = searchParams.get('uploadId');

  const [loading, setLoading] = useState(false);
  const [loadingUpload, setLoadingUpload] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upload, setUpload] = useState<Record<string, unknown> | null>(null);
  const [filters, setFilters] = useState<{ assetType: string[]; discrepancyType: string }>({
    assetType: [],
    discrepancyType: '',
  });
  const [result, setResult] = useState<GenerateResult | null>(null);
  const { assetTypes } = useAssetTypes();

  const loadUpload = useCallback(async () => {
    try {
      setLoadingUpload(true);
      const data = await getUploadDetails(uploadId as string);
      setUpload(data as Record<string, unknown>);
      setError(null);
    } catch {
      setError('Failed to load upload details');
    } finally {
      setLoadingUpload(false);
    }
  }, [uploadId]);

  useEffect(() => {
    if (uploadId) {
      loadUpload();
    } else {
      setError('Upload ID is required');
      setLoadingUpload(false);
    }
  }, [uploadId, loadUpload]);

  const handleAssetTypeChange = (assetType: string) => {
    setFilters((prev) => {
      const current = prev.assetType || [];
      if (current.includes(assetType)) {
        return { ...prev, assetType: current.filter((t) => t !== assetType) };
      }
      return { ...prev, assetType: [...current, assetType] };
    });
  };

  const handleGenerate = async () => {
    try {
      setLoading(true);
      setError(null);
      const reportFilters: { assetType?: string[]; discrepancyType?: string } = {};
      if (filters.assetType.length > 0) {
        reportFilters.assetType = filters.assetType;
      }
      if (filters.discrepancyType) {
        reportFilters.discrepancyType = filters.discrepancyType;
      }

      const data = (await generateDiscrepancyReport(uploadId, reportFilters)) as GenerateResult;
      setResult(data);
    } catch (err: unknown) {
      const ax = err as { response?: { data?: { message?: string } } };
      setError(ax.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleViewReport = () => {
    if (result?.reportId) {
      navigate(`/credit/los/reports/${result.reportId}`);
    }
  };

  const goBack = () => {
    if (uploadId) {
      navigate(`/credit/los/uploads/${uploadId}`);
      return;
    }
    navigate('/credit/los/uploads');
  };

  if (loadingUpload) {
    return (
      <div className="flex justify-center py-16">
        <div className="auth-spinner" />
      </div>
    );
  }

  const filename = upload ? String(upload.filename ?? '') : '';
  const validCount = upload ? Number(upload.valid_records_count ?? 0) : 0;
  const invalidCount = upload ? Number(upload.invalid_records_count ?? 0) : 0;

  return (
    <>
      <PageHeader
        title="Generate discrepancy report"
        description="Compare LOS upload rows with V-Track valuation data and optionally narrow by asset type or discrepancy category."
        items={[
          { label: 'Upload History', to: '/credit/los/uploads' },
          ...(uploadId ? ([{ label: 'Upload details', to: `/credit/los/uploads/${uploadId}` }] as const) : []),
          { label: 'Generate report' },
        ]}
      />

      {upload ? (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <p className="text-sm text-slate-600">
              <span className="font-medium text-slate-800">Upload:</span> {filename}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              <span className="font-medium text-slate-800">Valid records:</span> {validCount}
              <span className="mx-2 text-slate-300">|</span>
              <span className="font-medium text-slate-800">Invalid records:</span> {invalidCount}
            </p>
          </CardContent>
        </Card>
      ) : null}

      {error ? (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" className="shrink-0 text-red-900 hover:bg-red-100" onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </Button>
        </div>
      ) : null}

      {result ? (
        <Card className="mb-6 border-emerald-200 bg-emerald-50/50">
          <CardHeader className="border-b border-emerald-100 pb-4">
            <CardTitle className="text-lg font-semibold text-emerald-950">Report generated successfully</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total discrepancies</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{result.summary?.total ?? 0}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Matched with differences</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-800">
                  {result.summary?.matchedWithDifferences ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Missing in V-Track</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-red-700">
                  {result.summary?.missingInMaster ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Missing in LOS</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-sky-800">
                  {result.summary?.missingInLos ?? 0}
                </p>
              </div>
            </div>
            <Button type="button" className="w-full gap-2 sm:w-auto" onClick={handleViewReport}>
              View report
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {!result ? (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-lg font-semibold text-slate-900">Filter options</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div>
              <p className="mb-3 text-sm font-medium text-slate-800">Asset types (optional)</p>
              <div className="flex flex-wrap gap-2">
                {assetTypes.map((type) => (
                  <div
                    key={type}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm transition-colors hover:bg-slate-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#003563] has-[:focus-visible]:ring-offset-2"
                  >
                    <Checkbox
                      id={`report-asset-type-${type.replace(/\s+/g, '-').toLowerCase()}`}
                      checked={filters.assetType?.includes(type) || false}
                      onCheckedChange={() => handleAssetTypeChange(type)}
                    />
                    <Label htmlFor={`report-asset-type-${type.replace(/\s+/g, '-').toLowerCase()}`}>{type}</Label>
                  </div>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-slate-800">Discrepancy type (optional)</span>
              <Select
                value={toSelectValue(filters.discrepancyType)}
                onValueChange={(v) => setFilters({ ...filters, discrepancyType: fromSelectValue(v) })}
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SELECT_EMPTY}>All types</SelectItem>
                  <SelectItem value="Matched with Differences">Matched with differences</SelectItem>
                  <SelectItem value="Missing in V-Track">Missing in V-Track</SelectItem>
                  <SelectItem value="Missing in LOS">Missing in LOS</SelectItem>
                </SelectContent>
              </Select>
            </label>

            <Button
              type="button"
              className="w-full gap-2"
              onClick={handleGenerate}
              disabled={loading || !upload || validCount === 0}
            >
              <BarChart3 className="size-4 shrink-0" aria-hidden />
              {loading ? 'Generating…' : 'Generate report'}
            </Button>

            {loading ? (
              <div className="flex flex-col items-center gap-2 pt-2 sm:flex-row sm:items-center">
                <div className="auth-spinner" />
                <p className="text-center text-sm text-slate-600 sm:text-left">
                  Comparing LOS data with valuation master…
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </>
  );
};

export default GenerateReportPage;
