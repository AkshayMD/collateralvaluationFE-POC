/**
 * Entity Audit Trail Page
 * View complete audit history for a specific entity
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  Alert,
  CircularProgress,
  Button,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
} from '@mui/lab';
import { getEntityAuditTrail } from '../services/api/auditService';
import { formatTimestampIST } from '../utils/dateUtils';

const EntityAuditTrailPage = () => {
  const { entityType, entityId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [trail, setTrail] = useState([]);

  const loadTrail = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getEntityAuditTrail(entityType, entityId);
      setTrail(data || []);
    } catch (error) {
      console.error('Error loading audit trail:', error);
      setError('Failed to load audit trail');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    loadTrail();
  }, [loadTrail]);

  const getCategoryColor = (category) => {
    const colors = {
      Valuation: 'primary',
      Configuration: 'secondary',
      Notification: 'info',
      LOS: 'warning',
      User: 'success',
      System: 'default',
    };
    return colors[category] || 'default';
  };

  const formatJson = (json) => {
    if (!json) return null;
    try {
      return JSON.stringify(json, null, 2);
    } catch {
      return String(json);
    }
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
          Audit Trail: {entityType} #{entityId}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {trail.length === 0 ? (
        <Alert severity="info">No audit trail found for this entity</Alert>
      ) : (
        <Paper sx={{ p: 2.5 }}>
          <Timeline>
            {trail.map((event, index) => (
              <TimelineItem key={event.id}>
                <TimelineSeparator>
                  <TimelineDot color={getCategoryColor(event.event_category)}>
                    {index + 1}
                  </TimelineDot>
                  {index < trail.length - 1 && <TimelineConnector />}
                </TimelineSeparator>
                <TimelineContent>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="h6">
                          {event.event_type}
                        </Typography>
                        <Chip
                          label={event.event_category}
                          color={getCategoryColor(event.event_category)}
                          size="small"
                        />
                      </Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {formatTimestampIST(event.event_timestamp)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        By: {event.actor_email || event.actor_id || 'System'}
                      </Typography>
                      {event.changes_summary && (
                        <Box sx={{ mt: 2 }}>
                          <Typography variant="subtitle2" gutterBottom>
                            Changes:
                          </Typography>
                          <Typography variant="body2">
                            Action: {event.changes_summary.action}
                          </Typography>
                          {event.changes_summary.fields && (
                            <Typography variant="body2">
                              Fields: {event.changes_summary.fields.join(', ')}
                            </Typography>
                          )}
                        </Box>
                      )}
                      {event.before_state && (
                        <Box sx={{ mt: 2 }}>
                          <Typography variant="subtitle2" gutterBottom>
                            Before:
                          </Typography>
                          <pre style={{ fontSize: '0.75rem', overflow: 'auto', maxHeight: '200px' }}>
                            {formatJson(event.before_state)}
                          </pre>
                        </Box>
                      )}
                      {event.after_state && (
                        <Box sx={{ mt: 2 }}>
                          <Typography variant="subtitle2" gutterBottom>
                            After:
                          </Typography>
                          <pre style={{ fontSize: '0.75rem', overflow: 'auto', maxHeight: '200px' }}>
                            {formatJson(event.after_state)}
                          </pre>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        </Paper>
      )}
    </Container>
  );
};

export default EntityAuditTrailPage;

