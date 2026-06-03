/**
 * Upload History Page
 * View history of LOS uploads
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUploadHistory } from '../services/api/losService';
import { formatTimestampIST } from '../utils/dateUtils';
import { PageHeader } from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './UploadHistoryPage.css';

const UploadHistoryPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadUploads = useCallback(async () => {
    try {
      setLoading(true);
      const filters = {};
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;

      const data = await getUploadHistory(filters);
      setUploads(data.uploads || []);
      setError(null);
    } catch (error) {
      console.error('Error loading uploads:', error);
      setError('Failed to load upload history');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadUploads();
  }, [loadUploads]);

  const handleViewDetails = (uploadId) => {
    navigate(`/credit/los/uploads/${uploadId}`);
  };

  const handleGenerateReport = (uploadId) => {
    navigate(`/credit/los/reports/generate?uploadId=${uploadId}`);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed':
        return 'success';
      case 'Failed':
        return 'error';
      case 'Processing':
        return 'warning';
      default:
        return 'default';
    }
  };

  return (
    <div className="upload-history-page">
      <PageHeader
        title="Upload History"
        description="View past LOS file uploads, validation counts, and processing status in one place."
      />

      {loading ? (
        <div className="upload-history-loading">
          <div className="auth-spinner" />
        </div>
      ) : (
        <>
          <section className="upload-history-filter-card">
            {error && (
              <div className="upload-history-alert" role="alert">
                <span>{error}</span>
                <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close error">
                  ×
                </Button>
              </div>
            )}
            <div className="shad-filter-row upload-history-filter-row">
              <label className="shad-filter-field">
                <span>Start Date</span>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </label>
              <label className="shad-filter-field">
                <span>End Date</span>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-auto px-2 py-1"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
              >
                × Clear Filters
              </Button>
            </div>
          </section>

          <section className="upload-history-table-card">
            <div className="upload-history-table-wrap">
              <table className="upload-history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Filename</th>
                    <th>Total Records</th>
                    <th>Valid</th>
                    <th>Invalid</th>
                    <th>Status</th>
                    <th>Uploaded By</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {uploads.map((upload) => (
                    <tr key={upload.id}>
                      <td>{formatTimestampIST(upload.upload_timestamp)}</td>
                      <td>{upload.filename}</td>
                      <td>{upload.total_records}</td>
                      <td className="ok">{upload.valid_records_count}</td>
                      <td className={upload.invalid_records_count > 0 ? 'bad' : ''}>{upload.invalid_records_count}</td>
                      <td>
                        <span className={`upload-history-status ${getStatusColor(upload.upload_status)}`}>
                          {upload.upload_status}
                        </span>
                      </td>
                      <td>{upload.uploaded_by}</td>
                      <td>
                        <div className="upload-history-row-actions">
                          <Button type="button" variant="outline" size="sm" onClick={() => handleViewDetails(upload.id)} title="View Details">
                            View
                          </Button>
                          {upload.upload_status === 'Completed' && upload.valid_records_count > 0 && (
                            <Button type="button" size="sm" onClick={() => handleGenerateReport(upload.id)} title="Generate Report">
                              Report
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {uploads.length === 0 && (
                    <tr>
                      <td colSpan={8} className="upload-history-empty">No uploads found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default UploadHistoryPage;

