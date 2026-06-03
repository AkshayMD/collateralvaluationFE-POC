/**
 * Status Badge Component
 * Displays asset status as a colored chip with tooltip
 */
import React from 'react';
import './SharedShell.css';

const StatusBadge = ({ status, daysUntilDue = null, daysOverdue = null, size = 'small' }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'Active':
        return {
          label: 'Active',
          color: 'success',
          icon: 'A',
          tooltip: daysUntilDue !== null ? `Active - Due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}` : 'Active',
        };
      case 'Due':
        return {
          label: 'Due',
          color: 'warning',
          icon: 'D',
          tooltip: 'Due for revaluation today',
        };
      case 'Overdue':
        return {
          label: 'Overdue',
          color: 'error',
          icon: '!',
          tooltip: daysOverdue !== null ? `Overdue by ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''}` : 'Overdue',
        };
      case 'Released':
        return {
          label: 'Released',
          color: 'default',
          icon: 'R',
          tooltip: 'Asset has been released',
        };
      case 'Security Perfected':
        return {
          label: 'Security Perfected',
          color: 'success',
          icon: 'S',
          tooltip: 'Security has been perfected',
        };
      case 'Under Deferral':
        return {
          label: 'Under Deferral',
          color: 'warning',
          icon: 'U',
          tooltip: 'Under deferral',
        };
      case 'Deferral Overdue':
        return {
          label: 'Deferral Overdue',
          color: 'error',
          icon: '!',
          tooltip: 'Deferral overdue',
        };
      default:
        return {
          label: status || 'Unknown',
          color: 'default',
          icon: null,
          tooltip: status ? String(status) : 'Unknown status',
        };
    }
  };

  const config = getStatusConfig();
  const sizeClass = size === 'medium' ? 'status-md' : 'status-sm';

  return (
    <span
      className={`status-badge status-${config.color} ${sizeClass}`}
      title={config.tooltip}
      aria-label={`${config.label} status`}
    >
      <span>{config.label}</span>
    </span>
  );
};

export default StatusBadge;

