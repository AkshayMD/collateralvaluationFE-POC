/**
 * Upload Details Page
 * View details of a specific LOS upload
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, BarChart3, CircleAlert } from 'lucide-react';
import { getUploadDetails } from '../services/api/losService';
import { PageHeader } from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { cn } from '@/shared/lib/utils';
import { formatTimestampIST } from '../utils/dateUtils';

const statusPillClass = (status: string) => {
  switch (status) {
    case 'Completed':
      return 'border border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'Failed':
      return 'border border-red-200 bg-red-50 text-red-800';
    case 'Processing':
      return 'border border-amber-200 bg-amber-50 text-amber-900';
    default:
      return 'border border-slate-200 bg-slate-50 text-slate-800';
  }
};

const UploadDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upload, setUpload] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const loadUploadDetails = async () => {
      try {
        setLoading(true);
        const data = await getUploadDetails(id as string);
        setUpload(data as Record<string, unknown>);
        setError(null);
      } catch {
        setError('Failed to load upload details');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      loadUploadDetails();
    }
  }, [id]);

  const handleViewErrors = () => {
    navigate(`/credit/los/uploads/${id}/errors`);
  };

  const handleGenerateReport = () => {
    navigate(`/credit/los/reports/generate?uploadId=${id}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="auth-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <>
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          {error}
        </div>
        <Button type="button" variant="secondary" className="gap-2" onClick={() => navigate('/credit/los/uploads')}>
          <ArrowLeft className="size-4 shrink-0" aria-hidden />
          Back to upload history
        </Button>
      </>
    );
  }

  if (!upload) {
    return (
      <>
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="alert">
          Upload not found
        </div>
        <Button type="button" variant="secondary" className="gap-2" onClick={() => navigate('/credit/los/uploads')}>
          <ArrowLeft className="size-4 shrink-0" aria-hidden />
          Back to upload history
        </Button>
      </>
    );
  }

  const filename = String(upload.filename ?? '');
  const uploadStatus = String(upload.upload_status ?? '');
  const uploadedBy = String(upload.uploaded_by ?? '—');
  const totalRecords = Number(upload.total_records ?? 0);
  const validCount = Number(upload.valid_records_count ?? 0);
  const invalidCount = Number(upload.invalid_records_count ?? 0);
  const fileSizeBytes = Number(upload.file_size_bytes ?? 0);
  const uploadTs = upload.upload_timestamp as string | undefined;
  const completedTs = upload.processing_completed_timestamp as string | undefined;
  const errorMessage = upload.error_message as string | undefined;

  return (
    <>
      <PageHeader
        title="Upload Details"
        description="Review file metadata, validation counts, and next steps for this LOS upload."
        items={[
          { label: 'Upload History', to: '/credit/los/uploads' },
          { label: 'Upload Details' },
        ]}
      />

      <Card className="mb-6">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="text-lg font-semibold text-slate-900">Upload information</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Filename</p>
              <p className="mt-1 text-sm font-medium text-slate-900">{filename}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Status</p>
              <div className="mt-1">
                <span
                  className={cn(
                    'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                    statusPillClass(uploadStatus),
                  )}
                >
                  {uploadStatus}
                </span>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Upload date</p>
              <p className="mt-1 text-sm text-slate-900">
                {uploadTs ? formatTimestampIST(uploadTs) : '—'}
              </p>
            </div>
            {completedTs ? (
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Processing completed</p>
                <p className="mt-1 text-sm text-slate-900">{formatTimestampIST(completedTs)}</p>
              </div>
            ) : null}
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Uploaded by</p>
              <p className="mt-1 text-sm text-slate-900">{uploadedBy}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">File size</p>
              <p className="mt-1 text-sm text-slate-900">
                {Number.isFinite(fileSizeBytes) ? `${(fileSizeBytes / 1024).toFixed(2)} KB` : '—'}
              </p>
            </div>
          </div>

          {errorMessage ? (
            <div
              className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
              role="alert"
            >
              <p className="font-semibold">Error message</p>
              <p className="mt-1">{errorMessage}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm font-medium text-slate-500">Total records</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">{totalRecords}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm font-medium text-slate-500">Valid records</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-700">{validCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm font-medium text-slate-500">Invalid records</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums text-red-600">{invalidCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        {invalidCount > 0 ? (
          <Button type="button" variant="secondary" className="gap-2" onClick={handleViewErrors}>
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            View errors ({invalidCount})
          </Button>
        ) : null}
        {uploadStatus === 'Completed' && validCount > 0 ? (
          <Button type="button" className="gap-2" onClick={handleGenerateReport}>
            <BarChart3 className="size-4 shrink-0" aria-hidden />
            Generate discrepancy report
          </Button>
        ) : null}
      </div>
    </>
  );
};

export default UploadDetailsPage;
