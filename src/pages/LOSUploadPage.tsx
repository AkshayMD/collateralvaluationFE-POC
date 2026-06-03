/**
 * LOS Upload Page
 * Credit user interface for uploading LOS snapshots
 */
import React, { useState } from 'react';
import { uploadLosFile } from '../services/api/losService';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import './LOSUploadPage.css';

const LOSUploadPage = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
        setError('Only CSV files are allowed');
        setFile(null);
        return;
      }

      if (selectedFile.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10 MB');
        setFile(null);
        return;
      }

      setFile(selectedFile);
      setError(null);
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      const uploadResult = await uploadLosFile(file);
      setResult(uploadResult);
      setFile(null);
    } catch (err: any) {
      console.error('Upload error:', err);
      const errorMessage = err.response?.data?.message ||
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to upload file. Please check the server console for details.';
      setError(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleViewErrors = () => {
    if (result?.uploadId) {
      navigate(`/credit/los/uploads/${result.uploadId}/errors`);
    }
  };

  const handleGenerateReport = () => {
    if (result?.uploadId) {
      navigate(`/credit/los/reports/generate?uploadId=${result.uploadId}`);
    }
  };

  return (
    <div className="los-upload-page">
      <PageHeader title="Upload LOS Data" />

      <section className="los-upload-card">
        <h2>File Requirements</h2>
        <div className="los-upload-requirements">
          <div>• CSV format only</div>
          <div>• Maximum file size: 10 MB</div>
          <div>• Maximum rows: 10,000 records</div>
          <div>• Required columns: SourceSystem, SourceAssetID, AssetType, ValuationAmount, ValuationDate, Currency</div>
          <div>• Optional columns: VTrackCustomerId (V-Track internal Customer ID)</div>
        </div>

        {error && (
          <div className="los-upload-alert" role="alert">
            <span>{error}</span>
            <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close error">
              ×
            </Button>
          </div>
        )}

        {result && (
          <div className="los-upload-success">
            <h3>Upload Successful</h3>
            <div className="los-upload-success-grid">
              <div>
                <div className="muted">Total Records</div>
                <strong>{result.totalRecords}</strong>
              </div>
              <div>
                <div className="muted">Valid Records</div>
                <strong className="ok">{result.validRecords}</strong>
              </div>
              <div>
                <div className="muted">Invalid Records</div>
                <strong className={result.invalidRecords > 0 ? 'bad' : ''}>{result.invalidRecords}</strong>
              </div>
            </div>
            <div className="los-upload-result-actions">
              {result.invalidRecords > 0 && (
                <Button type="button" variant="secondary" onClick={handleViewErrors}>
                  View Errors
                </Button>
              )}
              {result.validRecords > 0 && (
                <Button type="button" onClick={handleGenerateReport}>
                  Generate Report
                </Button>
              )}
            </div>
          </div>
        )}

        <div className={`los-dropzone ${file ? 'has-file' : ''}`}>
          <input
            accept=".csv"
            id="file-upload"
            type="file"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden-input"
          />
          <Button asChild variant="secondary" className="select-btn cursor-pointer">
            <label htmlFor="file-upload" className="cursor-pointer">
              Upload CSV File
            </label>
          </Button>

          {file && (
            <div className="los-file-meta">
              <div>{file.name}</div>
              <div className="muted">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
            </div>
          )}
        </div>

        {uploading && (
          <div className="los-progress-wrap">
            <div className="los-progress-bar" />
            <div className="muted">Processing file...</div>
          </div>
        )}

        <Button type="button" className="w-full" onClick={handleUpload} disabled={!file || uploading}>
          {uploading ? 'Uploading...' : 'Upload File'}
        </Button>
      </section>
    </div>
  );
};

export default LOSUploadPage;

