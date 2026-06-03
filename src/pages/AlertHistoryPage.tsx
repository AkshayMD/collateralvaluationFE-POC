/**
 * Alert History Page
 * Displays movement alert history
 */
import React from 'react';
import AlertHistoryTab from '../components/admin/AlertHistoryTab';
import { PageHeader } from '@/shared/components/PageHeader';
import './AlertHistoryPage.css';

const AlertHistoryPage = () => {
  return (
    <div className="alert-history-page">
      <PageHeader title="Valuation Alert History" />
      <AlertHistoryTab />
    </div>
  );
};

export default AlertHistoryPage;
