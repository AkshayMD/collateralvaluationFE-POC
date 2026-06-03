/**
 * Upload Errors Page
 * View validation errors from LOS upload
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  CircularProgress,
  Button,
  Box,
} from '@mui/material';
import { Download as DownloadIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { getUploadErrors, getUploadDetails } from '../services/api/losService';

const UploadErrorsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState([]);
  const [upload, setUpload] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [errorsData, uploadData] = await Promise.all([
        getUploadErrors(id),
        getUploadDetails(id),
      ]);
      setErrors(errorsData || []);
      setUpload(uploadData);
      setError(null);
    } catch (error) {
      console.error('Error loading errors:', error);
      setError('Failed to load validation errors');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportErrors = () => {
    const csvRows = [];
    csvRows.push(['Row Number', 'Source System', 'Source Asset ID', 'Asset Type', 'V-Track Customer ID', 'Valuation Amount', 'Valuation Date', 'Currency', 'Error Message'].join(','));

    errors.forEach((err) => {
      csvRows.push([
        err.row_number,
        err.source_system,
        err.source_asset_id,
        err.asset_type,
        err.v_track_customer_id || '',
        err.valuation_amount || '',
        err.valuation_date || '',
        err.currency || '',
        err.validation_error_message || '',
      ].join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `upload-errors-${id}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          variant="outlined"
        >
          Back
        </Button>
        <Typography variant="h4" component="h1">
          Validation Errors
        </Typography>
      </Box>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
        {errors.length > 0 && (
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={handleExportErrors}
          >
            Export Errors
          </Button>
        )}
      </Box>

      {upload && (
        <Paper sx={{ p: 2.5, mb: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Upload: {upload.filename} | {upload.invalid_records_count} invalid records
          </Typography>
        </Paper>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {errors.length === 0 ? (
        <Alert severity="success">No validation errors found</Alert>
      ) : (
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Row Number</TableCell>
                  <TableCell>Source System</TableCell>
                  <TableCell>Source Asset ID</TableCell>
                  <TableCell>Asset Type</TableCell>
                  <TableCell>V-Track Customer ID</TableCell>
                  <TableCell>Valuation Amount</TableCell>
                  <TableCell>Valuation Date</TableCell>
                  <TableCell>Currency</TableCell>
                  <TableCell>Error Message</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {errors.map((err) => (
                  <TableRow key={err.id}>
                    <TableCell>{err.row_number}</TableCell>
                    <TableCell>{err.source_system}</TableCell>
                    <TableCell>{err.source_asset_id}</TableCell>
                    <TableCell>{err.asset_type}</TableCell>
                    <TableCell>{err.v_track_customer_id || '-'}</TableCell>
                    <TableCell>{err.valuation_amount || '-'}</TableCell>
                    <TableCell>{err.valuation_date || '-'}</TableCell>
                    <TableCell>{err.currency || '-'}</TableCell>
                    <TableCell>
                      <Typography variant="body2" color="error">
                        {err.validation_error_message}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Container>
  );
};

export default UploadErrorsPage;

