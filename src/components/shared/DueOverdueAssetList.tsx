/**
 * Due/Overdue Asset List Component
 * Table showing assets needing attention
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Box,
  Typography,
  Alert,
  CircularProgress,
  Chip,
} from '@mui/material';
import { getDueAssets, getOverdueAssets } from '../../services/api/statusService';
import { useAssetTypes } from '../../hooks/useAssetTypes';
import StatusBadge from './StatusBadge';
import { formatDateIST, formatTimestampIST } from '../../utils/dateUtils';
import { displayAssetId } from '../../utils/assetId';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select/select';
import { fromSelectValue, toSelectValue, SELECT_EMPTY } from '@/shared/lib/selectEmpty';
import { Button } from '@/shared/components/ui/button';

const DueOverdueAssetList = ({ showDue = true, showOverdue = true, onUpdateValuation }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [assets, setAssets] = useState([]);
  const [filterAssetType, setFilterAssetType] = useState('');

  const loadAssets = useCallback(async () => {
    try {
      setLoading(true);
      const results = await Promise.all([
        showDue ? getDueAssets(filterAssetType || null) : Promise.resolve([]),
        showOverdue ? getOverdueAssets(filterAssetType || null) : Promise.resolve([]),
      ]);
      
      const allAssets = [...results[0], ...results[1]];
      // Sort by days overdue (overdue first, then due)
      allAssets.sort((a, b) => {
        if (a.calculatedStatus === 'Overdue' && b.calculatedStatus !== 'Overdue') return -1;
        if (a.calculatedStatus !== 'Overdue' && b.calculatedStatus === 'Overdue') return 1;
        if (a.daysOverdue && b.daysOverdue) {
          return b.daysOverdue - a.daysOverdue;
        }
        return 0;
      });
      
      setAssets(allAssets);
      setError(null);
    } catch (error) {
      console.error('Error loading assets:', error);
      setError('Failed to load assets');
    } finally {
      setLoading(false);
    }
  }, [filterAssetType, showDue, showOverdue]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const { assetTypes } = useAssetTypes();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="shad-filter-row">
        <label className="shad-filter-field">
          <span>Filter by Asset Type</span>
          <Select value={toSelectValue(filterAssetType)} onValueChange={(v) => setFilterAssetType(fromSelectValue(v))}>
            <SelectTrigger className="w-full min-w-0">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY}>All Types</SelectItem>
              {assetTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <Button type="button" variant="ghost" size="sm" className="h-auto px-2 py-1" onClick={() => setFilterAssetType('')}>
          × Clear Filter
        </Button>
        <div className="shad-filter-count">
          {assets.length} asset{assets.length !== 1 ? 's' : ''} found
        </div>
      </div>

      <TableContainer
        component={Paper}
        elevation={0}
        sx={{
          bgcolor: '#ffffff',
          border: '1px solid #ebeae4',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
          overflow: 'hidden',
        }}
      >
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Asset ID
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Asset Type
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Status
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Last Valuation Date
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Next Valuation Date
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Days Overdue
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Last Valuation Amount
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {assets.map((asset) => (
              <TableRow
                key={asset.id}
                sx={{
                  bgcolor: '#ffffff',
                  borderLeft:
                    asset.daysOverdue > 30
                      ? '4px solid #dc2626'
                      : asset.daysOverdue > 0
                        ? '4px solid #ea580c'
                        : '4px solid transparent',
                  '&:nth-of-type(even)': {
                    bgcolor: '#fafafa',
                  },
                  '&:hover': {
                    bgcolor: '#f8fafc',
                  },
                }}
              >
                <TableCell sx={{ color: '#334155', borderBottom: '1px solid #f1f5f9' }}>{displayAssetId(asset.valued_asset_id)}</TableCell>
                <TableCell sx={{ color: '#334155', borderBottom: '1px solid #f1f5f9' }}>{asset.asset_type}</TableCell>
                <TableCell sx={{ borderBottom: '1px solid #f1f5f9' }}>
                  <StatusBadge
                    status={asset.calculatedStatus}
                    daysOverdue={asset.daysOverdue}
                    daysUntilDue={asset.daysUntilDue}
                  />
                </TableCell>
                <TableCell sx={{ color: '#334155', borderBottom: '1px solid #f1f5f9' }}>
                  {asset.last_valuation_date
                    ? formatTimestampIST(asset.last_valuation_date)
                    : '-'}
                </TableCell>
                <TableCell sx={{ color: '#334155', borderBottom: '1px solid #f1f5f9' }}>
                  {asset.next_valuation_date
                    ? formatDateIST(asset.next_valuation_date)
                    : '-'}
                </TableCell>
                <TableCell sx={{ borderBottom: '1px solid #f1f5f9' }}>
                  {asset.daysOverdue !== null && asset.daysOverdue !== undefined ? (
                    <Chip
                      label={`${asset.daysOverdue} day${asset.daysOverdue !== 1 ? 's' : ''}`}
                      size="small"
                      variant="outlined"
                      sx={{
                        fontWeight: 600,
                        fontSize: '0.72rem',
                        bgcolor: '#ffffff',
                        borderColor: asset.daysOverdue > 30 ? '#fca5a5' : '#fdba74',
                        color: asset.daysOverdue > 30 ? '#b91c1c' : '#c2410c',
                      }}
                    />
                  ) : (
                    '-'
                  )}
                </TableCell>
                <TableCell sx={{ color: '#334155', borderBottom: '1px solid #f1f5f9' }}>
                  {asset.last_valuation_amount
                    ? `${asset.currency} ${parseFloat(asset.last_valuation_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : '-'}
                </TableCell>
                <TableCell sx={{ borderBottom: '1px solid #f1f5f9' }}>
                  {asset.status !== 'Released' && asset.valuation_category === 'Manual Valuation' && onUpdateValuation && (
                    <Button type="button" variant="outline" size="sm" onClick={() => onUpdateValuation(asset)} title="Update Valuation">
                      Edit
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {assets.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  <Typography color="text.secondary">
                    No {showDue && showOverdue ? 'due or overdue' : showDue ? 'due' : 'overdue'} assets found
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default DueOverdueAssetList;

