import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Sparkles, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import adminService from '../../services/adminService.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';

export const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await adminService.getDashboardStats();
        setData(res.data || res);
      } catch (err) {
        console.error('Failed to fetch analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Calculating system analytics and performance KPIs..." />;
  }

  const { overview, priorityBreakdown, categoryDistribution, sla, agentPerformance, aiStats } = data || {};

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Helpdesk Analytics & Reporting</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          Deep-dive insights into SLA adherence, auto-triage categorization accuracy, and agent throughput.
        </p>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-4 gap-4">
        <div className="card">
          <div className="card-body">
            <span className="form-label">SLA Compliance</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: (sla?.complianceRate || 100) < 90 ? '#f59e0b' : '#10b981' }}>
              {sla?.complianceRate ?? 100}%
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {sla?.totalBreached || 0} total breaches
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <span className="form-label">Total Volume</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
              {overview?.totalTickets || 0}
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {overview?.resolvedTickets || 0} resolved ({overview?.totalTickets ? Math.round(((overview.resolvedTickets || 0) / overview.totalTickets) * 100) : 0}%)
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <span className="form-label">Auto-Triaged Rate</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#c084fc' }}>
              {aiStats?.classificationRate || 0}%
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {aiStats?.totalClassified || 0} tickets auto-routed
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <span className="form-label">Avg Resolution Duration</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f59e0b' }}>
              {sla?.avgResolutionMinutes ? `${Math.round(sla.avgResolutionMinutes / 60)}h ${sla.avgResolutionMinutes % 60}m` : 'N/A'}
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              From open to resolution
            </p>
          </div>
        </div>
      </div>

      {/* Category Volume Breakdown */}
      <div className="card">
        <div className="card-header">
          <h3>Category Distribution & Volume</h3>
        </div>
        <div className="card-body flex flex-col gap-3">
          {categoryDistribution?.map((cat) => {
            const percent = overview?.totalTickets ? Math.round((cat.count / overview.totalTickets) * 100) : 0;
            return (
              <div key={cat.category} className="flex flex-col gap-1">
                <div className="flex items-center justify-between" style={{ fontSize: '0.875rem' }}>
                  <span style={{ fontWeight: 600 }}>{cat.category}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{cat.count} tickets ({percent}%)</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '99px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${percent}%`,
                      height: '100%',
                      background: 'var(--accent-gradient)',
                      borderRadius: '99px',
                    }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3>Agent Throughput & Compliance Matrix</h3>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Department</th>
                <th>Active Tickets</th>
                <th>Resolved Tickets</th>
                <th>Breached SLA Count</th>
                <th>Resolution Rate</th>
              </tr>
            </thead>
            <tbody>
              {agentPerformance?.map((agent) => {
                const totalHandled = (agent.activeTickets || 0) + (agent.resolvedTickets || 0);
                const rate = totalHandled > 0 ? Math.round(((agent.resolvedTickets || 0) / totalHandled) * 100) : 0;
                return (
                  <tr key={agent._id}>
                    <td>
                      <p style={{ fontWeight: 600 }}>{agent.name}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{agent.email}</p>
                    </td>
                    <td>{agent.department || 'General'}</td>
                    <td>{agent.activeTickets}</td>
                    <td>{agent.resolvedTickets}</td>
                    <td>
                      <span className={`badge ${agent.breachedTickets > 0 ? 'badge-critical' : 'badge-low'}`}>
                        {agent.breachedTickets}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>{rate}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
