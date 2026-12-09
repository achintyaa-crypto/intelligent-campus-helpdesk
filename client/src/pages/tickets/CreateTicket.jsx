import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Paperclip,
  ArrowLeft,
  Clock,
  AlertCircle,
  FileText,
  X,
  Send,
} from 'lucide-react';
import ticketService from '../../services/ticketService.js';

export const CreateTicket = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState('Medium');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...selectedFiles].slice(0, 5));
      e.target.value = '';
    }
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please provide both ticket title and detailed description.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('category', category);
      formData.append('priority', priority);

      files.forEach((file) => {
        formData.append('attachments', file);
      });

      const newTicket = await ticketService.createTicket(formData);
      navigate(`/tickets/${newTicket._id}`);
    } catch (err) {
      setError(err.message || 'Failed to create support ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const slaEstimates = {
    Critical: { response: '30 Minutes', resolution: '2 Hours' },
    High: { response: '2 Hours', resolution: '8 Hours' },
    Medium: { response: '8 Hours', resolution: '24 Hours' },
    Low: { response: '24 Hours', resolution: '72 Hours' },
  };

  return (
    <div className="flex flex-col gap-6" style={{ maxWidth: '850px', margin: '0 auto' }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link to="/tickets" className="btn btn-secondary btn-sm" style={{ marginBottom: '0.5rem' }}>
            <ArrowLeft size={14} /> Back to Tickets
          </Link>
          <h1 style={{ fontSize: '1.75rem' }}>Submit New Support Request</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Submit a support ticket and our specialized support team will assist you within SLA targets.
          </p>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#ef4444',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Main Ticket Form */}
      <div className="card">
        <form onSubmit={handleSubmit} className="card-body flex flex-col gap-4">
          <div className="form-group">
            <label className="form-label">Ticket Title *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Cannot process credit card payment on checkout"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={150}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Description *</label>
            <textarea
              className="form-textarea"
              placeholder="Please describe the steps to reproduce, error codes, affected users, or details..."
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          {/* Category & Priority Selectors */}
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="General">General Inquiry</option>
                <option value="Billing">Billing & Payments</option>
                <option value="Technical">Technical & Bug</option>
                <option value="Account">Account & Security</option>
                <option value="Hardware">Hardware & Equipment</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Priority / Urgency</label>
              <select
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Low">Low (Minor inquiry / cosmetic)</option>
                <option value="Medium">Medium (Normal business impact)</option>
                <option value="High">High (Major operational impact)</option>
                <option value="Critical">Critical (Production Outage / Emergency)</option>
              </select>
            </div>
          </div>

          {/* SLA Target Estimate Banner */}
          <div
            style={{
              padding: '0.875rem 1rem',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-2" style={{ marginBottom: '0.25rem' }}>
              <Clock size={16} style={{ color: 'var(--accent-primary)' }} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                Guaranteed SLA Targets for [{priority}] Priority:
              </span>
            </div>
            <div className="flex items-center gap-4" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              <span>First Response Target: <strong>{slaEstimates[priority]?.response}</strong></span>
              <span>•</span>
              <span>Resolution Target: <strong>{slaEstimates[priority]?.resolution}</strong></span>
            </div>
          </div>

          {/* Attachments Section */}
          <div className="form-group">
            <label className="form-label">Attachments (Optional)</label>
            <label
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1.25rem',
                border: '2px dashed var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                background: 'var(--bg-secondary)',
              }}
            >
              <Paperclip size={20} style={{ color: 'var(--accent-primary)', marginBottom: '0.25rem' }} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Click to attach screenshots, documents, or logs</span>
              <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                PNG, JPG, PDF, DOCX, TXT, LOG up to 10MB (Max 5 files)
              </span>
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
            </label>

            {/* Selected File Chips with remove button */}
            {files.length > 0 && (
              <div className="flex items-center gap-2" style={{ marginTop: '0.75rem', flexWrap: 'wrap' }}>
                {files.map((file, idx) => (
                  <span
                    key={idx}
                    className="badge"
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                      padding: '0.375rem 0.625rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                    }}
                  >
                    <FileText size={12} />
                    <span className="truncate" style={{ maxWidth: '150px' }}>{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      title="Remove attachment"
                      style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Link to="/tickets" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={16} />
              {submitting ? 'Submitting ticket...' : 'Submit Support Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTicket;
