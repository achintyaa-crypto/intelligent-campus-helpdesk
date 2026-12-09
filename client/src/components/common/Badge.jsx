import React from 'react';

export const PriorityBadge = ({ priority }) => {
  const map = {
    Critical: 'badge-critical',
    High: 'badge-high',
    Medium: 'badge-medium',
    Low: 'badge-low',
  };

  return (
    <span className={`badge ${map[priority] || 'badge-medium'}`}>
      <span className="badge-dot"></span>
      {priority}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const map = {
    Open: 'badge-open',
    'In Progress': 'badge-in-progress',
    'Pending Customer': 'badge-pending-customer',
    Resolved: 'badge-resolved',
    Closed: 'badge-closed',
  };

  return (
    <span className={`badge ${map[status] || 'badge-open'}`}>
      <span className="badge-dot"></span>
      {status}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const map = {
    admin: { class: 'badge-admin', label: 'System Admin' },
    agent: { class: 'badge-agent', label: 'Support Staff' },
    customer: { class: 'badge-customer', label: 'Student / Faculty' },
  };

  const current = map[role] || { class: 'badge-customer', label: role };

  return (
    <span className={`badge ${current.class}`}>
      {current.label}
    </span>
  );
};

export const CategoryBadge = ({ category }) => {
  return (
    <span
      className="badge"
      style={{
        background: 'rgba(255, 255, 255, 0.08)',
        color: 'var(--text-secondary)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {category}
    </span>
  );
};

export default {
  PriorityBadge,
  StatusBadge,
  RoleBadge,
  CategoryBadge,
};
