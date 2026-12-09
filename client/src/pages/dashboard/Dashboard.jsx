import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  Users,
  CheckCircle2,
  Ticket as TicketIcon,
  PlusCircle,
  Sparkles,
  ArrowRight,
  Shield,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import adminService from '../../services/adminService.js';
import ticketService from '../../services/ticketService.js';
import { PriorityBadge, StatusBadge, CategoryBadge, RoleBadge } from '../../components/common/Badge.jsx';
import SLATimerBadge from '../../components/common/SLATimerBadge.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';

export const Dashboard = () => {
  const { user, isAdmin, isAgent, isCustomer } = useAuth();

  const [adminData, setAdminData] = useState(null);
  const [agentTickets, setAgentTickets] = useState([]);
  const [customerTickets, setCustomerTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('assigned'); // For agent: 'assigned' | 'unassigned'

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        if (isAdmin) {
          const stats = await adminService.getDashboardStats();
          setAdminData(stats.data || stats);
        } else if (isAgent) {
          const res = await ticketService.getTickets({ limit: 10 });
          setAgentTickets(res.tickets);
        } else if (isCustomer) {
          const res = await ticketService.getTickets({ limit: 10 });
          setCustomerTickets(res.tickets);
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isAdmin, isAgent, isCustomer]);

  if (loading) {
    return <LoadingSpinner message="Aggregating dashboard analytics & SLA state..." />;
  }

  // =========================================================================
  // ADMIN DASHBOARD VIEW
  // =========================================================================
  if (isAdmin && adminData) {
    const { overview, priorityBreakdown, categoryDistribution, sla, agentPerformance, recentTickets, aiStats } = adminData;

    return (
      <div className="flex flex-col gap-6">
        {/* Welcome Header */}
        <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
              Operations & SLA Dashboard
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Real-time monitoring of ticket lifecycle, auto-triage routing, and SLA compliance.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/tickets/new" className="btn btn-primary">
              <PlusCircle size={18} />
              Create Ticket
            </Link>
          </div>
        </div>

        {/* 4 Top KPI Cards */}
        <div className="grid grid-cols-4 gap-4">
          <div className="card card-hover">
            <div className="card-body">
              <div className="flex items-center justify-between" style={{ marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  TOTAL TICKETS
                </span>
                <div style={{ color: 'var(--accent-primary)' }}>
                  <TicketIcon size={20} />
                </div>
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>{overview?.totalTickets || 0}</h2>
              <div className="flex items-center gap-2" style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span style={{ color: '#38bdf8', fontWeight: 600 }}>{overview?.openTickets || 0} Open</span>
                <span>•</span>
                <span style={{ color: '#f59e0b', fontWeight: 600 }}>{overview?.inProgressTickets || 0} In Progress</span>
              </div>
            </div>
          </div>

          <div className="card card-hover">
            <div className="card-body">
              <div className="flex items-center justify-between" style={{ marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  SLA COMPLIANCE
                </span>
                <div style={{ color: '#10b981' }}>
                  <TrendingUp size={20} />
                </div>
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: sla?.complianceRate < 90 ? '#f59e0b' : '#10b981' }}>
                {sla?.complianceRate ?? 100}%
              </h2>
              <div style={{ marginTop: '0.5rem', width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '99px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${sla?.complianceRate ?? 100}%`,
                    height: '100%',
                    background: sla?.complianceRate < 90 ? '#f59e0b' : '#10b981',
                    borderRadius: '99px',
                  }}
                ></div>
              </div>
            </div>
          </div>

          <div className="card card-hover">
            <div className="card-body">
              <div className="flex items-center justify-between" style={{ marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  SLA BREACHES
                </span>
                <div style={{ color: sla?.totalBreached > 0 ? '#ef4444' : '#10b981' }}>
                  <AlertTriangle size={20} />
                </div>
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: sla?.totalBreached > 0 ? '#ef4444' : 'var(--text-primary)' }}>
                {sla?.totalBreached || 0}
              </h2>
              <div className="flex items-center gap-2" style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>Resp: {sla?.responseBreached || 0}</span>
                <span>•</span>
                <span>Res: {sla?.resolutionBreached || 0}</span>
              </div>
            </div>
          </div>

          <div className="card card-hover">
            <div className="card-body">
              <div className="flex items-center justify-between" style={{ marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  AUTO-TRIAGED RATE
                </span>
                <div style={{ color: '#c084fc' }}>
                  <TrendingUp size={20} />
                </div>
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#c084fc' }}>
                {aiStats?.classificationRate || 0}%
              </h2>
              <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {aiStats?.totalClassified || 0} tickets auto-categorized
              </p>
            </div>
          </div>
        </div>

        {/* Second Row: Distributions & Agent Workload */}
        <div className="grid grid-cols-3 gap-6">
          {/* Priority & Category Breakdown */}
          <div className="card" style={{ gridColumn: 'span 1' }}>
            <div className="card-header">
              <h3>Priority & Categories</h3>
            </div>
            <div className="card-body flex flex-col gap-4">
              <div>
                <span className="form-label" style={{ marginBottom: '0.5rem' }}>Priority Distribution</span>
                <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                  <span className="badge badge-critical">{priorityBreakdown?.critical || 0} Critical</span>
                  <span className="badge badge-high">{priorityBreakdown?.high || 0} High</span>
                  <span className="badge badge-medium">{priorityBreakdown?.medium || 0} Medium</span>
                  <span className="badge badge-low">{priorityBreakdown?.low || 0} Low</span>
                </div>
              </div>

              <div>
                <span className="form-label" style={{ marginBottom: '0.5rem' }}>Category Breakdown</span>
                <div className="flex flex-col gap-2">
                  {categoryDistribution?.map((cat) => (
                    <div key={cat.category} className="flex items-center justify-between" style={{ fontSize: '0.8125rem' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{cat.category}</span>
                      <span style={{ fontWeight: 700 }}>{cat.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Support Agent Performance */}
          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div className="card-header">
              <h3>Support Agent Workload</h3>
              <Link to="/admin/users" className="btn btn-sm btn-secondary">
                Manage Agents
              </Link>
            </div>
            <div className="table-container" style={{ border: 'none' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Department</th>
                    <th>Active</th>
                    <th>Resolved</th>
                    <th>Breached</th>
                  </tr>
                </thead>
                <tbody>
                  {agentPerformance?.map((agent) => (
                    <tr key={agent._id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              background: 'var(--accent-gradient)',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              overflow: 'hidden',
                            }}
                          >
                            {agent.avatar ? (
                              <img src={agent.avatar} alt={agent.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              agent.name[0]
                            )}
                          </div>
                          <div>
                            <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{agent.name}</p>
                            <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{agent.email}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                        {agent.department || 'General'}
                      </td>
                      <td>
                        <span className="badge badge-open" style={{ fontSize: '0.75rem' }}>
                          {agent.activeTickets}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-resolved" style={{ fontSize: '0.75rem' }}>
                          {agent.resolvedTickets}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${agent.breachedTickets > 0 ? 'badge-critical' : 'badge-low'}`}
                          style={{ fontSize: '0.75rem' }}
                        >
                          {agent.breachedTickets}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Recent Tickets Feed */}
        <div className="card">
          <div className="card-header">
            <h3>Recent Ticket Activity</h3>
            <Link to="/tickets" className="btn btn-sm btn-secondary">
              View All Tickets <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Customer</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>SLA Target</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentTickets?.map((ticket) => (
                  <tr key={ticket._id}>
                    <td>
                      <div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                          {ticket.ticketNumber}
                        </span>
                        <p style={{ fontWeight: 600, fontSize: '0.875rem', maxWidth: '280px' }} className="truncate">
                          {ticket.title}
                        </p>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: '0.8125rem' }}>{ticket.customer?.name || 'Customer'}</span>
                      </div>
                    </td>
                    <td>
                      <CategoryBadge category={ticket.category} />
                    </td>
                    <td>
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td>
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td>
                      <SLATimerBadge
                        deadline={ticket.sla?.resolutionDeadline}
                        isBreached={ticket.sla?.resolutionBreached}
                        completedAt={ticket.sla?.resolvedAt}
                        createdAt={ticket.createdAt}
                      />
                    </td>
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
        </div>
      </div>
    );
  }

  // =========================================================================
  // AGENT DASHBOARD VIEW
  // =========================================================================
  if (isAgent) {
    const myTickets = agentTickets.filter((t) => t.assignedAgent?._id === user?._id);
    const unassignedTickets = agentTickets.filter((t) => !t.assignedAgent);
    const displayTickets = activeTab === 'assigned' ? myTickets : unassignedTickets;

    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
              Support Agent Workbench
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Welcome back, {user?.name}. Manage your queue and prioritize SLA compliance.
            </p>
          </div>
          <Link to="/tickets" className="btn btn-secondary">
            All Tickets
          </Link>
        </div>

        {/* Agent Metric Overview */}
        <div className="grid grid-cols-3 gap-4">
          <div className="card">
            <div className="card-body">
              <span className="form-label">My Assigned Tickets</span>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                {myTickets.length}
              </h2>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <span className="form-label">Unassigned Queue</span>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f59e0b' }}>
                {unassignedTickets.length}
              </h2>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <span className="form-label">SLA Attention Required</span>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ef4444' }}>
                {agentTickets.filter((t) => t.sla?.firstResponseBreached || t.sla?.resolutionBreached).length}
              </h2>
            </div>
          </div>
        </div>

        {/* Agent Queue Table */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <button
                className={`btn btn-sm ${activeTab === 'assigned' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setActiveTab('assigned')}
              >
                My Queue ({myTickets.length})
              </button>
              <button
                className={`btn btn-sm ${activeTab === 'unassigned' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setActiveTab('unassigned')}
              >
                Unassigned Queue ({unassignedTickets.length})
              </button>
            </div>
          </div>

          {displayTickets.length === 0 ? (
            <EmptyState
              title={activeTab === 'assigned' ? 'No Assigned Tickets' : 'No Unassigned Tickets'}
              description="Your support queue is currently clear."
            />
          ) : (
            <div className="table-container" style={{ border: 'none' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Customer</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Resolution SLA</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {displayTickets.map((ticket) => (
                    <tr key={ticket._id}>
                      <td>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                          {ticket.ticketNumber}
                        </span>
                        <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{ticket.title}</p>
                      </td>
                      <td>{ticket.customer?.name || 'Customer'}</td>
                      <td>
                        <PriorityBadge priority={ticket.priority} />
                      </td>
                      <td>
                        <StatusBadge status={ticket.status} />
                      </td>
                      <td>
                        <SLATimerBadge
                          deadline={ticket.sla?.resolutionDeadline}
                          isBreached={ticket.sla?.resolutionBreached}
                          completedAt={ticket.sla?.resolvedAt}
                          createdAt={ticket.createdAt}
                        />
                      </td>
                      <td>
                        <Link to={`/tickets/${ticket._id}`} className="btn btn-sm btn-primary">
                          Open Ticket
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // CUSTOMER DASHBOARD VIEW
  // =========================================================================
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            Student & Faculty Help Portal
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Track your open support requests, upload attachments, and get expedited staff support.
          </p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary">
          <PlusCircle size={18} />
          Submit New Ticket
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card">
          <div className="card-body">
            <span className="form-label">Total Requests</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
              {customerTickets.length}
            </h2>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <span className="form-label">Open / In Progress</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f59e0b' }}>
              {customerTickets.filter((t) => ['Open', 'In Progress', 'Pending Customer'].includes(t.status)).length}
            </h2>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <span className="form-label">Resolved Tickets</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#10b981' }}>
              {customerTickets.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length}
            </h2>
          </div>
        </div>
      </div>

      {/* Customer Tickets List */}
      <div className="card">
        <div className="card-header">
          <h3>Your Support Tickets</h3>
          <Link to="/tickets/new" className="btn btn-sm btn-primary">
            <PlusCircle size={14} /> New Ticket
          </Link>
        </div>

        {customerTickets.length === 0 ? (
          <EmptyState
            title="No support tickets opened"
            description="Have a question or technical issue? Submit a ticket and our team will assist you."
            action={
              <Link to="/tickets/new" className="btn btn-primary">
                <PlusCircle size={16} /> Open a Support Ticket
              </Link>
            }
          />
        ) : (
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {customerTickets.map((ticket) => (
                  <tr key={ticket._id}>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                        {ticket.ticketNumber}
                      </span>
                      <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{ticket.title}</p>
                    </td>
                    <td>
                      <CategoryBadge category={ticket.category} />
                    </td>
                    <td>
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td>
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <Link to={`/tickets/${ticket._id}`} className="btn btn-sm btn-secondary">
                        View Thread
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
