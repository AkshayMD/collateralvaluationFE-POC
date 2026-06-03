import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
} from '@mui/material';
import { ASSET_STATUSES } from '../../utils/constants';
import { displayAssetId } from '../../utils/assetId';

/**
 * AssetCard Component
 * Displays asset summary information in a card format
 */
const AssetCard = ({ asset, onClick }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case ASSET_STATUSES.ACTIVE:
        return 'success';
      case ASSET_STATUSES.DUE:
        return 'warning';
      case ASSET_STATUSES.OVERDUE:
        return 'error';
      case ASSET_STATUSES.RELEASED:
        return 'default';
      default:
        return 'default';
    }
  };

  return (
    <Card
      sx={{
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': onClick ? { boxShadow: 4 } : {},
        mb: 2,
      }}
      onClick={onClick}
    >
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
          <Typography variant="h6" component="div">
            {displayAssetId(asset.valued_asset_id)}
          </Typography>
          <Chip
            label={asset.status}
            color={getStatusColor(asset.status)}
            size="small"
          />
        </Box>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          <strong>Type:</strong> {asset.asset_type}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          <strong>Source System:</strong> {asset.source_system}
        </Typography>
        {asset.customer_id && (
          <Typography variant="body2" color="text.secondary" gutterBottom>
            <strong>Customer ID:</strong> {asset.customer_id}
          </Typography>
        )}
        {asset.valuationAmount && (
          <Typography variant="body2" color="text.secondary">
            <strong>Latest Valuation:</strong> ₹{parseFloat(asset.valuationAmount).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
};

export default AssetCard;

