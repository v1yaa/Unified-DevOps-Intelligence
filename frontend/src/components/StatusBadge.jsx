import React from 'react';

const STATUS_CONFIG = {
  // Release FSM states
  DEVELOPMENT: { label: 'Development', className: 'badge-development' },
  QA: { label: 'QA', className: 'badge-qa' },
  STAGING: { label: 'Staging', className: 'badge-staging' },
  PRODUCTION: { label: 'Production', className: 'badge-production' },
  FAILED: { label: 'Failed', className: 'badge-failed' },
  ROLLBACK: { label: 'Rollback', className: 'badge-rollback' },
  REJECTED: { label: 'Rejected', className: 'badge-rejected' },

  // Pipeline / Deployment statuses
  pending: { label: 'Pending', className: 'badge-pending' },
  running: { label: 'Running', className: 'badge-info' },
  success: { label: 'Success', className: 'badge-success' },
  failed: { label: 'Failed', className: 'badge-danger' },
  healthy: { label: 'Healthy', className: 'badge-success' },
  unhealthy: { label: 'Unhealthy', className: 'badge-danger' },
  valid: { label: 'Valid', className: 'badge-success' },
  tampered: { label: 'Tampered', className: 'badge-danger' },
};

export default function StatusBadge({ status, label, size = 'normal' }) {
  if (!status) return null;
  const key = String(status).toUpperCase();
  const lowerKey = String(status).toLowerCase();
  
  const config = STATUS_CONFIG[key] || STATUS_CONFIG[lowerKey] || {
    label: label || status,
    className: 'badge-secondary',
  };

  const displayText = label || config.label || status;

  return (
    <span className={`badge ${config.className} ${size === 'small' ? 'btn-sm' : ''}`}>
      {displayText}
    </span>
  );
}
