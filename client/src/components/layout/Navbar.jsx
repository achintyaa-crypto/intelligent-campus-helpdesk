import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Bell,
  Sun,
  Moon,
  LogOut,
  User,
  Shield,
  Headphones,
  CheckCheck,
  ExternalLink,
  Menu,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { RoleBadge } from '../common/Badge.jsx';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, logout, isAdmin, isAgent } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notifRef = useRef(null);
  const userRef = useRef(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (userRef.current && !userRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      style={{
        height: 'var(--navbar-height)',
        background: 'var(--bg-glass)',
        backdropFilter: 'var(--glass-blur)',
        WebkitBackdropFilter: 'var(--glass-blur)',
        borderBottom: 'var(--glass-border)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 2rem',
      }}
    >
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          className="btn-icon mobile-menu-btn"
          onClick={onToggleSidebar}
          style={{ display: 'none' }}
          aria-label="Toggle Navigation Menu"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2">
          <span
            style={{
              fontWeight: 700,
              fontSize: '1rem',
              color: 'var(--text-primary)',
              letterSpacing: '-0.01em',
            }}
          >
            Smart Support Console
          </span>
          <span style={{ color: 'var(--text-muted)' }}>•</span>
          <RoleBadge role={user?.role || 'customer'} />
        </div>
      </div>

      {/* Right: Actions (Theme, Notifications, User Profile) */}
      <div className="flex items-center gap-3">
        {/* Theme Toggle */}
        <button
          className="btn-icon"
          onClick={toggleTheme}
          title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notification Bell with Dropdown */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="btn-icon"
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            title="Notifications"
            aria-label="View notifications"
            style={{ position: 'relative' }}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: 'var(--priority-critical)',
                  color: '#fff',
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 8px rgba(239, 68, 68, 0.6)',
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Popover Dropdown */}
          {showNotifMenu && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 10px)',
                width: '360px',
                maxHeight: '440px',
                zIndex: 100,
                boxShadow: 'var(--shadow-lg)',
                padding: 0,
                overflow: 'hidden',
                animation: 'slideUp 0.15s ease-out',
              }}
            >
              <div
                className="card-header"
                style={{ padding: '0.875rem 1rem', background: 'var(--bg-secondary)' }}
              >
                <div className="flex items-center gap-2">
                  <h4 style={{ fontSize: '0.9375rem' }}>Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="badge badge-critical" style={{ fontSize: '0.6875rem' }}>
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={markAllAsRead}
                    style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                  >
                    <CheckCheck size={12} />
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <p style={{ fontSize: '0.875rem' }}>No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif._id}
                      onClick={() => {
                        if (!notif.isRead) markAsRead(notif._id);
                        if (notif.ticket?._id) {
                          navigate(`/tickets/${notif.ticket._id}`);
                          setShowNotifMenu(false);
                        }
                      }}
                      style={{
                        padding: '0.875rem 1rem',
                        borderBottom: '1px solid var(--border-subtle)',
                        background: notif.isRead ? 'transparent' : 'var(--bg-active)',
                        cursor: 'pointer',
                        transition: 'background var(--transition-fast)',
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = 'var(--bg-subtle)')
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = notif.isRead
                          ? 'transparent'
                          : 'var(--bg-active)')
                      }
                    >
                      <div className="flex items-center justify-between" style={{ marginBottom: '0.25rem' }}>
                        <span
                          style={{
                            fontWeight: notif.isRead ? 500 : 700,
                            fontSize: '0.8125rem',
                            color: notif.isRead ? 'var(--text-secondary)' : 'var(--text-primary)',
                          }}
                        >
                          {notif.title}
                        </span>
                        <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                          {new Date(notif.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.4,
                        }}
                      >
                        {notif.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div
                style={{
                  padding: '0.625rem',
                  textAlign: 'center',
                  background: 'var(--bg-secondary)',
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <Link
                  to="/notifications"
                  onClick={() => setShowNotifMenu(false)}
                  style={{ fontSize: '0.8125rem', fontWeight: 600 }}
                >
                  View full inbox →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div style={{ position: 'relative' }} ref={userRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
              padding: '0.25rem 0.5rem',
              borderRadius: 'var(--radius-md)',
              outline: 'none',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.875rem',
                boxShadow: 'var(--accent-glow)',
                overflow: 'hidden',
              }}
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                user?.name ? user.name[0].toUpperCase() : 'U'
              )}
            </div>
            <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column' }}>
              <span
                style={{
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  maxWidth: '120px',
                }}
                className="truncate"
              >
                {user?.name || 'User'}
              </span>
              <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                {user?.department || 'Department'}
              </span>
            </div>
          </button>

          {/* User Popover Menu */}
          {showUserMenu && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 10px)',
                width: '240px',
                zIndex: 100,
                boxShadow: 'var(--shadow-lg)',
                padding: '0.5rem',
                animation: 'slideUp 0.15s ease-out',
              }}
            >
              <div
                style={{
                  padding: '0.75rem',
                  borderBottom: '1px solid var(--border-subtle)',
                  marginBottom: '0.5rem',
                }}
              >
                <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>{user?.name}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user?.email}</p>
              </div>

              <button
                className="btn btn-secondary"
                onClick={handleLogout}
                style={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  color: '#ef4444',
                  borderColor: 'transparent',
                }}
              >
                <LogOut size={16} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
