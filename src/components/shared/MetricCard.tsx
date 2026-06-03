/**
 * MetricCard Component
 * Standardized metric card for displaying statistics/metrics across all dashboards
 */
import React from 'react';
import './SharedShell.css';

const MetricCard = ({ 
  title, 
  value, 
  subtitle, 
  color = 'text.primary',
  action,
  icon,
  onClick,
  sx = {} 
}) => {
  const resolveColor = (token) => {
    if (!token) return 'var(--foreground, #0f1419)';
    const map = {
      'text.primary': 'var(--foreground, #0f1419)',
      'text.secondary': 'var(--muted-foreground, #6f7275)',
      'primary.main': 'var(--primary, #183e58)',
      'warning.main': 'var(--warning, #ffc107)',
      'error.main': 'var(--destructive, #e53935)',
      'success.main': 'var(--success, #2e7d32)',
    };
    return map[token] || token;
  };

  return (
    <div
      className="metric-card"
      onClick={onClick}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        ...sx,
      }}
    >
      {icon && (
        <div className="metric-icon" style={{ color: resolveColor(color) }}>
          {icon}
        </div>
      )}
      <div className="metric-title">{title}</div>
      <div className="metric-value" style={{ color: resolveColor(color) }}>
        {value}
      </div>
      {subtitle && <div className="metric-subtitle">{subtitle}</div>}
      {action && <div className="metric-action">{action}</div>}
    </div>
  );
};

export default MetricCard;

