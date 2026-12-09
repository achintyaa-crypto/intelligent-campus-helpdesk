import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  PlusCircle,
  Bell,
  Clock,
  Users,
  BarChart3,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export const Sidebar = ({ isOpen, onClose }) => {
  const { isAdmin, isAgent, user } = useAuth();

  const navItems = [
    {
      to: '/',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      to: '/tickets',
      label: isAdmin || isAgent ? 'All Tickets' : 'My Tickets',
      icon: Ticket,
    },
    {
      to: '/tickets/new',
      label: 'New Ticket',
      icon: PlusCircle,
    },
    {
      to: '/notifications',
      label: 'Notification Center',
      icon: Bell,
    },
  ];

  const adminItems = [
    {
      to: '/admin/sla',
      label: 'SLA Engine & Policies',
      icon: Clock,
    },
    {
      to: '/admin/users',
      label: 'User Directory',
      icon: Users,
    },
    {
      to: '/admin/analytics',
      label: 'Analytics & KPIs',
      icon: BarChart3,
    },
  ];

  return (
    <aside
      style={{
        width: 'var(--sidebar-width)',
        height: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        background: 'var(--bg-secondary)',
        borderRight: 'var(--glass-border)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 100,
        transition: 'transform var(--transition-normal)',
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          height: 'var(--navbar-height)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0 1.5rem',
          borderBottom: 'var(--glass-border)',
        }}
      >
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--accent-glow)',
            color: '#fff',
          }}
        >
          <Zap size={22} />
        </div>
        <div>
          <h2
            style={{
              fontSize: '1.125rem',
              fontWeight: 800,
              background: 'var(--accent-gradient)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            SmartSupport
          </h2>
          <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
            Campus Helpdesk & SLA
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <div
        style={{
          flex: 1,
          padding: '1.25rem 1rem',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.375rem',
        }}
      >
        <span
          style={{
            fontSize: '0.6875rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--text-muted)',
            padding: '0.5rem 0.75rem 0.25rem',
          }}
        >
          Workspace
        </span>

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.625rem 0.875rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                background: isActive ? 'var(--bg-active)' : 'transparent',
                border: isActive
                  ? '1px solid var(--border-glow)'
                  : '1px solid transparent',
                transition: 'all var(--transition-fast)',
              })}
              onClick={onClose}
            >
              <Icon size={18} />
              <span>{item.label}</span>
              {item.highlight && (
                <span
                  style={{
                    marginLeft: 'auto',
                    fontSize: '0.6875rem',
                    background: 'var(--accent-gradient)',
                    color: '#fff',
                    padding: '0.125rem 0.375rem',
                    borderRadius: 'var(--radius-full)',
                    fontWeight: 700,
                  }}
                >
                  New
                </span>
              )}
            </NavLink>
          );
        })}

        {/* Admin Section */}
        {isAdmin && (
          <>
            <span
              style={{
                fontSize: '0.6875rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--text-muted)',
                padding: '1rem 0.75rem 0.25rem',
              }}
            >
              Administration
            </span>

            {adminItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.625rem 0.875rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    background: isActive ? 'var(--bg-active)' : 'transparent',
                    border: isActive
                      ? '1px solid var(--border-glow)'
                      : '1px solid transparent',
                    transition: 'all var(--transition-fast)',
                  })}
                  onClick={onClose}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </>
        )}
      </div>

      {/* System Status Footer */}
      <div
        style={{
          padding: '1rem',
          borderTop: 'var(--glass-border)',
        }}
      >
        <div
          className="card"
          style={{
            padding: '0.75rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            background: 'var(--bg-active)',
            borderColor: 'var(--border-glow)',
          }}
        >
          <div className="flex items-center gap-2" style={{ marginBottom: '0.375rem' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                boxShadow: '0 0 8px #10b981',
              }}
            ></span>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              SLA Cron Active
            </span>
          </div>
          <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>
            Monitoring automated response & resolution breaches every 60s.
          </p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
