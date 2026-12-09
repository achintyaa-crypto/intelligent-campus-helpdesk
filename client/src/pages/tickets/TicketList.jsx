import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  PlusCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  User,
  Clock,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import ticketService from '../../services/ticketService.js';
import { PriorityBadge, StatusBadge, CategoryBadge } from '../../components/common/Badge.jsx';
import SLATimerBadge from '../../components/common/SLATimerBadge.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';

export const TicketList = () => {
  const { isAdmin, isAgent } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Filters State
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [category, setCategory] = useState('all');
  const [breached, setBreached] = useState(false);
  const [page, setPage] = useState(1);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        status: status !== 'all' ? status : undefined,
        priority: priority !== 'all' ? priority : undefined,
        category: category !== 'all' ? category : undefined,
        breached: breached ? 'true' : undefined,
        search: search.trim() || undefined,
      };

      const res = await ticketService.getTickets(params);
      setTickets(res.tickets);
      setMeta(res.meta);
    } catch (err) {
      console.error('Error fetching tickets:', err);
    } finally {
      setLoading(false);
    }
  }, [page, status, priority, category, breached, search]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchTickets();
  };

  const statusTabs = ['all', 'Open', 'In Progress', 'Pending Customer', 'Resolved', 'Closed'];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            {isAdmin || isAgent ? 'Support Ticket Management' : 'My Support Tickets'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Showing {meta.total || 0} total tickets matching active criteria.
          </p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">
          <PlusCircle size={18} />
          Create New Ticket
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '1rem' }}>
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3">
          <div className="flex items-center gap-3" style={{ flexWrap: 'wrap' }}>
            {/* Search Input */}
            <div style={{ flex: '1 1 240px', position: 'relative' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search ticket title, ID, or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
            </div>

            {/* Category Filter */}
            <div style={{ width: '150px' }}>
              <select
                className="form-select"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Categories</option>
                <option value="Billing">Billing</option>
                <option value="Technical">Technical</option>
                <option value="Account">Account</option>
                <option value="Hardware">Hardware</option>
                <option value="General">General</option>
              </select>
            </div>

            {/* Priority Filter */}
            <div style={{ width: '140px' }}>
              <select
                className="form-select"
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Priorities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {/* Breached Only Toggle */}
            <button
              type="button"
              className={`btn btn-sm ${breached ? 'btn-danger' : 'btn-secondary'}`}
              onClick={() => {
                setBreached(!breached);
                setPage(1);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}
            >
              <AlertTriangle size={14} />
              {breached ? 'Showing Breached Only' : 'SLA Breached Only'}
            </button>

            <button type="submit" className="btn btn-secondary btn-sm">
              Search
            </button>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1" style={{ overflowX: 'auto', paddingTop: '0.25rem' }}>
            {statusTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`btn btn-sm ${status === tab ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setStatus(tab);
                  setPage(1);
                }}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.375rem 0.75rem',
                  borderColor: status === tab ? 'transparent' : 'transparent',
                }}
              >
                {tab === 'all' ? 'All Statuses' : tab}
              </button>
            ))}
          </div>
        </form>
      </div>

      {/* Ticket Table */}
      <div className="card">
        {loading ? (
          <LoadingSpinner message="Loading tickets..." />
        ) : tickets.length === 0 ? (
          <EmptyState
            title="No tickets found"
            description="No support tickets match the selected filters or search terms."
            action={
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setSearch('');
                  setStatus('all');
                  setPriority('all');
                  setCategory('all');
                  setBreached(false);
                }}
              >
                Reset All Filters
              </button>
            }
          />
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket & Title</th>
                  <th>Customer</th>
                  {isAdmin || isAgent ? <th>Assignee</th> : null}
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>SLA Target</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket._id}>
                    {/* Ticket Number & Title */}
                    <td>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.75rem',
                              color: 'var(--accent-primary)',
                              fontWeight: 700,
                            }}
                          >
                            {ticket.ticketNumber}
                          </span>
                          {ticket.aiClassification?.isAiClassified && (
                            <span
                              title="Auto-triaged by routing engine"
                              style={{
                                color: '#c084fc',
                                display: 'inline-flex',
                                alignItems: 'center',
                              }}
                            >
                              <Zap size={12} />
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/tickets/${ticket._id}`}
                          style={{
                            fontWeight: 600,
                            fontSize: '0.875rem',
                            color: 'var(--text-primary)',
                            display: 'block',
                            maxWidth: '300px',
                          }}
                          className="truncate"
                        >
                          {ticket.title}
                        </Link>
                      </div>
                    </td>

                    {/* Customer */}
                    <td>
                      <div className="flex items-center gap-2">
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.6875rem',
                            fontWeight: 700,
                            overflow: 'hidden',
                          }}
                        >
                          {ticket.customer?.avatar ? (
                            <img
                              src={ticket.customer.avatar}
                              alt=""
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            ticket.customer?.name ? ticket.customer.name[0] : 'C'
                          )}
                        </div>
                        <span style={{ fontSize: '0.8125rem' }}>
                          {ticket.customer?.name || 'Customer'}
                        </span>
                      </div>
                    </td>

                    {/* Assignee (for Agent/Admin) */}
                    {(isAdmin || isAgent) && (
                      <td>
                        {ticket.assignedAgent ? (
                          <div className="flex items-center gap-2">
                            <span style={{ fontSize: '0.8125rem' }}>
                              {ticket.assignedAgent.name}
                            </span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Unassigned
                          </span>
                        )}
                      </td>
                    )}

                    {/* Category */}
                    <td>
                      <CategoryBadge category={ticket.category} />
                    </td>

                    {/* Priority */}
                    <td>
                      <PriorityBadge priority={ticket.priority} />
                    </td>

                    {/* Status */}
                    <td>
                      <StatusBadge status={ticket.status} />
                    </td>

                    {/* SLA Timer */}
                    <td>
                      <SLATimerBadge
                        deadline={ticket.sla?.resolutionDeadline}
                        isBreached={ticket.sla?.resolutionBreached}
                        completedAt={ticket.sla?.resolvedAt}
                        createdAt={ticket.createdAt}
                      />
                    </td>

                    {/* Action */}
                    <td>
                      <Link to={`/tickets/${ticket._id}`} className="btn btn-sm btn-secondary">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {meta.totalPages > 1 && (
          <div className="card-footer">
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
              Page {meta.page} of {meta.totalPages} ({meta.total} tickets)
            </span>
            <div className="flex items-center gap-2">
              <button
                className="btn btn-sm btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <button
                className="btn btn-sm btn-secondary"
                disabled={page >= meta.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TicketList;
