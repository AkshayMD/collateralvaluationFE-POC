/**
 * System Health Page
 * Displays system health status and recent activity
 */
import React, { useState, useEffect } from 'react';
import { getAuditStatistics } from '../services/api/auditService';
import { PageHeader } from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import './SystemHealthPage.css';

const SystemHealthPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [auditStats, setAuditStats] = useState<{ byCategory?: { event_category: string; count: number }[] } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const stats = await getAuditStatistics({
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      });
      setAuditStats(stats);
    } catch (err) {
      console.error('Error loading system health data:', err);
      setError('Failed to load system health data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sys-health-page">
      <PageHeader
        title="System Health"
        description="Service status and a snapshot of recent audit activity (last 7 days)."
      />

      {error && (
        <div className="sys-health-alert" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" className="sys-health-alert-dismiss" onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </Button>
        </div>
      )}

      {loading ? (
        <div className="sys-health-loading">
          <div className="auth-spinner" />
        </div>
      ) : (
        <div className="sys-health-grid">
          <section className="sys-health-card">
            <h2>Services</h2>
            <ul className="sys-health-list">
              <li>
                <div className="sys-health-list-text">
                  <strong>Email Service</strong>
                  <span>Azure Communication Services</span>
                </div>
                <span className="sys-health-pill">Configured</span>
              </li>
              <li>
                <div className="sys-health-list-text">
                  <strong>Scheduler</strong>
                  <span>Daily Recalculations</span>
                </div>
                <span className="sys-health-pill">Active</span>
              </li>
            </ul>
          </section>

          <section className="sys-health-card">
            <h2>Recent activity</h2>
            {auditStats?.byCategory && auditStats.byCategory.length > 0 ? (
              <ul className="sys-health-list">
                {auditStats.byCategory.slice(0, 5).map((cat) => (
                  <li key={cat.event_category}>
                    <div className="sys-health-activity-item">
                      <strong>{cat.event_category}</strong>
                      <span>{cat.count} events</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="sys-health-empty">No recent activity</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default SystemHealthPage;
