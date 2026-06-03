/**
 * Valuation Display Component
 * Displays current valuation information for an asset
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Person as PersonIcon,
  Computer as ComputerIcon,
} from '@mui/icons-material';
import { getLatestValuation, getValuationComparison } from '../../services/api/valuationService';
import { formatDateIST } from '../../utils/dateUtils';

const ValuationDisplay = ({ assetId, asset }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [latestValuation, setLatestValuation] = useState(null);
  const [comparison, setComparison] = useState(null);

  useEffect(() => {
    if (assetId) {
      loadValuationData();
    }
  }, [assetId]);

  const loadValuationData = async () => {
    try {
      setLoading(true);
      const [latest, comp] = await Promise.all([
        getLatestValuation(assetId),
        getValuationComparison(assetId).catch(() => null),
      ]);
      setLatestValuation(latest);
      setComparison(comp);
      setError(null);
    } catch (error) {
      console.error('Error loading valuation:', error);
      setError('Failed to load valuation data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <Alert severity="error">{error}</Alert>
        </CardContent>
      </Card>
    );
  }

  if (!latestValuation) {
    return (
      <Card>
        <CardContent>
          <Typography color="text.secondary">No valuation available</Typography>
        </CardContent>
      </Card>
    );
  }

  const currency = asset?.currency || latestValuation.currency || 'INR';
  const amount = parseFloat(latestValuation.valuation_amount);
  const isManual = latestValuation.valuation_method === 'Manual';
  const percentageChange = comparison?.percentageChange;

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
          <Box>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Current Valuation
            </Typography>
            <Typography variant="h4" component="div" fontWeight="bold">
              {currency} {amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
          <Chip
            label={isManual ? 'Manual' : 'System'}
            color={isManual ? 'primary' : 'default'}
            icon={isManual ? <PersonIcon /> : <ComputerIcon />}
            size="small"
          />
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Valuation Date: {formatDateIST(latestValuation.valuation_date)}
          </Typography>
          {latestValuation.created_by && (
            <Typography variant="body2" color="text.secondary">
              {isManual ? 'Updated by' : 'Calculated by'}: {latestValuation.created_by}
            </Typography>
          )}
        </Box>

        {comparison && comparison.previous && percentageChange !== null && (
          <Box
            sx={{
              p: 2,
              bgcolor: percentageChange >= 0 ? 'success.light' : 'error.light',
              borderRadius: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            {percentageChange >= 0 ? (
              <TrendingUpIcon color="success" />
            ) : (
              <TrendingDownIcon color="error" />
            )}
            <Typography
              variant="body1"
              fontWeight="bold"
              color={percentageChange >= 0 ? 'success.dark' : 'error.dark'}
            >
              {percentageChange >= 0 ? '+' : ''}
              {percentageChange}% from previous valuation
            </Typography>
          </Box>
        )}

        {comparison && (
          <>
            {comparison.exceedsUpwardThreshold && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Upward movement exceeds alert threshold ({comparison.upwardThreshold}%)
              </Alert>
            )}
            {comparison.exceedsDownwardThreshold && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Downward movement exceeds alert threshold ({comparison.downwardThreshold}%)
              </Alert>
            )}
          </>
        )}

        {latestValuation.notes && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Notes:
            </Typography>
            <Typography variant="body2">{latestValuation.notes}</Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default ValuationDisplay;

