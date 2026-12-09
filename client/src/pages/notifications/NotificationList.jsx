import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Ticket,
  AlertTriangle,
  MessageSquare,
  UserCheck,
  Clock,
  Trash2,
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';

export const NotificationList = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const navigate = useNavigate();

  const displayedNotifications =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const getTypeIcon = (type) => {
    switch (type) {
      case 'TICKET_CREATED':
        return <Ticket size={18} style={{ color: 'var(--accent-primary)' }} />;
      case 'TICKET_ASSIGNED':
        return <UserCheck size={18} style={{ color: '#34d399' }} />;
      case 'TICKET_STATUS_CHANGED':
        return <Clock size={18} style={{ color: '#f59e0b' }} />;
      case 'TICKET_NOTE_ADDED':
        return <MessageSquare size={18} style={{ color: '#818cf8' }} />;
      case 'SLA_BREACHED':
        return <AlertTriangle size={18} style={{ color: '#ef4444' }} />;
      case 'SLA_WARNING':
        return <Clock size={18} style={{ color: '#f97316' }} />;
      default:
        return <Bell size={18} style={{ color: 'var(--accent-primary)' }} />;
    }
  };

  return (
    <div className="flex flex-col gap-6" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Notification Center</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            System updates, customer replies, agent assignments, and SLA breach warnings.
          </p>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-secondary btn-sm" onClick={markAllAsRead}>
            <CheckCheck size={16} /> Mark All as Read
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="card" style={{ padding: '0.5rem 1rem' }}>
        <div className="flex items-center gap-2">
          <button
            className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('all')}
          >
            All Alerts ({notifications.length})
          </button>
          <button
            className={`btn btn-sm ${filter === 'unread' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('unread')}
          >
            Unread Only ({unreadCount})
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="card">
        {displayedNotifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'Your inbox is clear'}
            description="You are fully caught up with your support activities."
          />
        ) : (
          <div className="flex flex-col">
            {displayedNotifications.map((notif) => (
              <div
                key={notif._id}
                onClick={() => {
                  if (!notif.isRead) markAsRead(notif._id);
                  if (notif.ticket?._id) {
                    navigate(`/tickets/${notif.ticket._id}`);
                  }
                }}
                style={{
                  padding: '1.25rem 1.5rem',
                  borderBottom: '1px solid var(--border-subtle)',
                  background: notif.isRead ? 'transparent' : 'var(--bg-active)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  transition: 'background var(--transition-fast)',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = notif.isRead
                    ? 'transparent'
                    : 'var(--bg-active)')
                }
              >
                <div
                  style={{
                    padding: '0.5rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '2px',
                  }}
                >
                  {getTypeIcon(notif.type)}
                </div>

                <div style={{ flex: 1 }}>
                  <div className="flex items-center justify-between" style={{ marginBottom: '0.25rem' }}>
                    <h4
                      style={{
                        fontSize: '0.9375rem',
                        fontWeight: notif.isRead ? 600 : 700,
                        color: notif.isRead ? 'var(--text-primary)' : 'var(--accent-primary)',
                      }}
                    >
                      {notif.title}
                    </h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(notif.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {notif.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationList;
