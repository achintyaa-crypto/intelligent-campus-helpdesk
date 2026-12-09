import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Edit2, Play, CheckCircle2, AlertTriangle, Shield, RefreshCw } from 'lucide-react';
import slaService from '../../services/slaService.js';
import { PriorityBadge } from '../../components/common/Badge.jsx';
import Modal from '../../components/common/Modal.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';

export const SLASettings = () => {
  const [policies, setPolicies] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningCheck, setRunningCheck] = useState(false);
  const [message, setMessage] = useState('');

  // Edit Modal State
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    responseTargetMinutes: 60,
    resolutionTargetMinutes: 240,
    escalationEmail: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchSLAPolicies = useCallback(async () => {
    try {
      const [policiesData, metricsData] = await Promise.all([
        slaService.getSLAPolicies(),
        slaService.getSLAMetrics(),
      ]);
      setPolicies(policiesData);
      setMetrics(metricsData);
    } catch (err) {
      console.error('Failed to load SLA policies:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSLAPolicies();
  }, [fetchSLAPolicies]);

  const handleManualCheck = async () => {
    setRunningCheck(true);
    setMessage('');
    try {
      const updatedMetrics = await slaService.triggerManualCheck();
      setMetrics(updatedMetrics);
      setMessage('Manual SLA scan executed across all active tickets.');
      setTimeout(() => setMessage(''), 4000);
    } catch (err) {
      alert(err.message || 'SLA scan failed');
    } finally {
      setRunningCheck(false);
    }
  };

  const handleOpenEdit = (policy) => {
    setEditingPolicy(policy);
    setFormData({
      name: policy.name,
      description: policy.description || '',
      responseTargetMinutes: policy.responseTargetMinutes,
      resolutionTargetMinutes: policy.resolutionTargetMinutes,
      escalationEmail: policy.escalationEmail || '',
    });
  };

  const handleSavePolicy = async (e) => {
    e.preventDefault();
    if (!editingPolicy) return;

    setSaving(true);
    try {
      await slaService.updateSLAPolicy(editingPolicy._id, {
        ...formData,
        responseTargetMinutes: parseInt(formData.responseTargetMinutes, 10),
        resolutionTargetMinutes: parseInt(formData.resolutionTargetMinutes, 10),
      });
      setEditingPolicy(null);
      await fetchSLAPolicies();
    } catch (err) {
      alert(err.message || 'Failed to update SLA policy');
    } finally {
      setSaving(false);
    }
  };

  const formatMinutes = (mins) => {
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    const remainder = mins % 60;
    return remainder > 0 ? `${hours}h ${remainder}m` : `${hours}h`;
  };

  if (loading) {
    return <LoadingSpinner message="Loading SLA policies and tracking metrics..." />;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            SLA Policy & Engine Configuration
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Configure turnaround response and resolution targets per priority. Background cron engine evaluates tickets continuously.
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={handleManualCheck}
          disabled={runningCheck}
        >
          <RefreshCw size={16} className={runningCheck ? 'animate-spin' : ''} />
          {runningCheck ? 'Evaluating SLAs...' : 'Trigger SLA Scan Now'}
        </button>
      </div>

      {message && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#10b981',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <CheckCircle2 size={16} />
          <span>{message}</span>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card">
          <div className="card-body">
            <span className="form-label">SLA Compliance Rate</span>
            <h2
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: (metrics?.complianceRate || 100) < 90 ? '#f59e0b' : '#10b981',
              }}
            >
              {metrics?.complianceRate ?? 100}%
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Target: 95.0% compliance
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <span className="form-label">Total Breached Tickets</span>
            <h2
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: (metrics?.totalBreached || 0) > 0 ? '#ef4444' : 'var(--text-primary)',
              }}
            >
              {metrics?.totalBreached || 0}
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {metrics?.responseBreached || 0} response breaches • {metrics?.resolutionBreached || 0} resolution breaches
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <span className="form-label">Avg Resolution Duration</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
              {formatMinutes(metrics?.avgResolutionMinutes || 45)}
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Across {metrics?.resolvedTickets || 0} resolved tickets
            </p>
          </div>
        </div>
      </div>

      {/* SLA Policy Table */}
      <div className="card">
        <div className="card-header">
          <h3>Priority Target Policies</h3>
        </div>
        <div className="table-container" style={{ border: 'none' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Priority</th>
                <th>Policy Name & Description</th>
                <th>First Response Target</th>
                <th>Resolution Target</th>
                <th>Escalation Email</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {policies.map((policy) => (
                <tr key={policy._id}>
                  <td>
                    <PriorityBadge priority={policy.priority} />
                  </td>
                  <td>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{policy.name}</p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {policy.description || 'Standard SLA target rules'}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        color: 'var(--accent-primary)',
                      }}
                    >
                      {formatMinutes(policy.responseTargetMinutes)} ({policy.responseTargetMinutes}m)
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        color: '#10b981',
                      }}
                    >
                      {formatMinutes(policy.resolutionTargetMinutes)} ({policy.resolutionTargetMinutes}m)
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                      {policy.escalationEmail || 'escalations@smartsupport.com'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleOpenEdit(policy)}
                    >
                      <Edit2 size={14} /> Edit Targets
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Policy Modal */}
      <Modal
        isOpen={!!editingPolicy}
        onClose={() => setEditingPolicy(null)}
        title={`Edit SLA: ${editingPolicy?.priority} Priority`}
      >
        <form onSubmit={handleSavePolicy} className="flex flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Policy Name</label>
            <input
              type="text"
              className="form-control"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="form-group">
              <label className="form-label">First Response Target (Minutes)</label>
              <input
                type="number"
                className="form-control"
                min={5}
                value={formData.responseTargetMinutes}
                onChange={(e) => setFormData({ ...formData, responseTargetMinutes: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Resolution Target (Minutes)</label>
              <input
                type="number"
                className="form-control"
                min={15}
                value={formData.resolutionTargetMinutes}
                onChange={(e) => setFormData({ ...formData, resolutionTargetMinutes: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Escalation Notification Email</label>
            <input
              type="email"
              className="form-control"
              placeholder="escalations@smartsupport.com"
              value={formData.escalationEmail}
              onChange={(e) => setFormData({ ...formData, escalationEmail: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditingPolicy(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save SLA Targets'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SLASettings;
