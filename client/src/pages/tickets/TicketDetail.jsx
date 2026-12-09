import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Sparkles,
  Paperclip,
  Send,
  Lock,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  Shield,
  Upload,
  UserPlus,
  Edit2,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import ticketService from '../../services/ticketService.js';
import authService from '../../services/authService.js';
import { PriorityBadge, StatusBadge, CategoryBadge, RoleBadge } from '../../components/common/Badge.jsx';
import SLATimerBadge from '../../components/common/SLATimerBadge.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';

import { API_BASE_URL } from '../../services/api.js';
const SERVER_HOST = API_BASE_URL.replace(/\/api$/, '');

export const TicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isAgent, isCustomer } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noteMessage, setNoteMessage] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [submittingNote, setSubmittingNote] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  // Description Editing State
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editedDescription, setEditedDescription] = useState('');
  const [savingDescription, setSavingDescription] = useState(false);

  // Status & Assignment update state
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('');
  const [updatingTicket, setUpdatingTicket] = useState(false);

  const fetchTicket = useCallback(async () => {
    try {
      const data = await ticketService.getTicketById(id);
      setTicket(data);
      setSelectedStatus(data.status);
      setSelectedAgent(data.assignedAgent?._id || '');
      setEditedDescription(data.description || '');
    } catch (err) {
      console.error('Error fetching ticket:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
    if (isAdmin || isAgent) {
      authService.getAgents().then(setAgents).catch(console.warn);
    }
  }, [fetchTicket, isAdmin, isAgent]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteMessage.trim()) return;

    setSubmittingNote(true);
    try {
      await ticketService.addNote(id, {
        message: noteMessage,
        isInternal: isInternalNote,
      });
      setNoteMessage('');
      setIsInternalNote(false);
      await fetchTicket();
    } catch (err) {
      alert(err.message || 'Failed to add note');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleUpdateStatus = async () => {
    setUpdatingTicket(true);
    try {
      await ticketService.updateTicket(id, { status: selectedStatus });
      await fetchTicket();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    } finally {
      setUpdatingTicket(false);
    }
  };

  const handleAssignAgent = async (agentId) => {
    setUpdatingTicket(true);
    try {
      await ticketService.assignTicket(id, agentId);
      setSelectedAgent(agentId);
      await fetchTicket();
    } catch (err) {
      alert(err.message || 'Failed to assign agent');
    } finally {
      setUpdatingTicket(false);
    }
  };

  const handleSaveDescription = async () => {
    if (!editedDescription.trim()) return;
    setSavingDescription(true);
    try {
      await ticketService.updateTicket(id, { description: editedDescription.trim() });
      setTicket((prev) => ({ ...prev, description: editedDescription.trim() }));
      setIsEditingDescription(false);
      setFeedbackMessage('Description updated successfully!');
      setTimeout(() => setFeedbackMessage(''), 3500);
    } catch (err) {
      alert(err.message || 'Failed to update description');
    } finally {
      setSavingDescription(false);
    }
  };

  const handleFileUpload = async (e) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploadingFiles(true);
    setFeedbackMessage('');

    const formData = new FormData();
    for (let i = 0; i < fileList.length; i++) {
      formData.append('attachments', fileList[i]);
    }
    e.target.value = '';

    try {
      const updatedAttachments = await ticketService.uploadAttachments(id, formData);
      setTicket((prev) => ({ ...prev, attachments: updatedAttachments || prev.attachments }));
      setFeedbackMessage('Attachment uploaded successfully!');
      setTimeout(() => setFeedbackMessage(''), 3500);
      await fetchTicket();
    } catch (err) {
      alert(err.message || 'File upload failed');
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    if (!window.confirm('Are you sure you want to remove this attachment?')) return;
    try {
      const remainingAttachments = await ticketService.deleteAttachment(id, attachmentId);
      setTicket((prev) => ({ ...prev, attachments: remainingAttachments || prev.attachments.filter((a) => a._id !== attachmentId) }));
      setFeedbackMessage('Attachment removed.');
      setTimeout(() => setFeedbackMessage(''), 3500);
    } catch (err) {
      alert(err.message || 'Failed to remove attachment');
    }
  };

  if (loading) {
    return <LoadingSpinner message="Retrieving ticket conversation & SLA deadlines..." />;
  }

  if (!ticket) {
    return (
      <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
        <AlertCircle size={40} style={{ color: '#ef4444', margin: '0 auto 1rem' }} />
        <h2>Ticket Not Found</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          This ticket may have been deleted or you do not have permission to view it.
        </p>
        <Link to="/tickets" className="btn btn-primary">
          Return to Tickets
        </Link>
      </div>
    );
  }

  // Permission check for editing description & deleting attachments
  const canEdit = isAdmin || isAgent || (ticket.customer?._id && ticket.customer._id.toString() === user?._id?.toString());

  return (
    <div className="flex flex-col gap-6">
      {/* Top Breadcrumb & Quick Nav */}
      <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <Link to="/tickets" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to Tickets
        </Link>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            Created {new Date(ticket.createdAt).toLocaleString()}
          </span>
        </div>
      </div>

      {feedbackMessage && (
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
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Main Ticket Header Banner */}
      <div className="card" style={{ background: 'var(--bg-card)', padding: '1.5rem' }}>
        <div className="flex items-start justify-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div className="flex items-center gap-2" style={{ marginBottom: '0.5rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  color: 'var(--accent-primary)',
                  padding: '0.2rem 0.5rem',
                  background: 'var(--bg-active)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                {ticket.ticketNumber}
              </span>
              <PriorityBadge priority={ticket.priority} />
              <StatusBadge status={ticket.status} />
              <CategoryBadge category={ticket.category} />
            </div>
            <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{ticket.title}</h1>
            <div className="flex items-center gap-2" style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
              <span>Submitted by: <strong>{ticket.customer?.name}</strong> ({ticket.customer?.email})</span>
              <span>•</span>
              <span>Org: {ticket.customer?.department || 'General'}</span>
            </div>
          </div>

          {/* SLA Deadlines Overview */}
          <div
            style={{
              padding: '1rem',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              minWidth: '220px',
            }}
          >
            <div className="flex items-center gap-2" style={{ marginBottom: '0.5rem' }}>
              <Clock size={16} style={{ color: 'var(--accent-primary)' }} />
              <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>SLA Status</span>
            </div>
            <div className="flex flex-col gap-1">
              <SLATimerBadge
                type="response"
                deadline={ticket.sla?.firstResponseDeadline}
                isBreached={ticket.sla?.firstResponseBreached}
                completedAt={ticket.sla?.firstResponseAt}
                createdAt={ticket.createdAt}
              />
              <SLATimerBadge
                type="resolution"
                deadline={ticket.sla?.resolutionDeadline}
                isBreached={ticket.sla?.resolutionBreached}
                completedAt={ticket.sla?.resolvedAt}
                createdAt={ticket.createdAt}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-3 gap-6">
        {/* Left Column: Description, Conversation Thread */}
        <div style={{ gridColumn: 'span 2' }} className="flex flex-col gap-6">
          {/* Problem Description Card with Edit Access */}
          <div className="card">
            <div className="card-header">
              <h3>Problem Description</h3>
              {canEdit && !isEditingDescription && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEditedDescription(ticket.description);
                    setIsEditingDescription(true);
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}
                >
                  <Edit2 size={13} />
                  <span>Edit Description</span>
                </button>
              )}
            </div>
            <div className="card-body">
              {isEditingDescription ? (
                <div className="flex flex-col gap-3">
                  <textarea
                    className="form-textarea"
                    rows={6}
                    value={editedDescription}
                    onChange={(e) => setEditedDescription(e.target.value)}
                    placeholder="Enter updated ticket description..."
                    autoFocus
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setIsEditingDescription(false)}
                      disabled={savingDescription}
                    >
                      <X size={14} /> Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={handleSaveDescription}
                      disabled={savingDescription || !editedDescription.trim()}
                    >
                      <Check size={14} /> {savingDescription ? 'Saving...' : 'Save Description'}
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    lineHeight: 1.6,
                    color: 'var(--text-primary)',
                    fontSize: '0.9375rem',
                  }}
                >
                  {ticket.description}
                </div>
              )}

              {/* Attachments Section with View & Remove Capabilities */}
              {ticket.attachments && ticket.attachments.length > 0 && (
                <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <span className="form-label" style={{ marginBottom: '0.5rem' }}>
                    Attachments ({ticket.attachments.length})
                  </span>
                  <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                    {ticket.attachments.map((att) => (
                      <div
                        key={att._id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.375rem',
                          background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '0.25rem 0.5rem',
                        }}
                      >
                        <a
                          href={att.path?.startsWith('http') ? att.path : `${SERVER_HOST}${att.path}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.375rem',
                            fontSize: '0.8125rem',
                            color: 'var(--accent-primary)',
                          }}
                        >
                          <FileText size={14} />
                          <span className="truncate" style={{ maxWidth: '160px' }}>
                            {att.originalName || att.filename}
                          </span>
                          <Download size={12} />
                        </a>

                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAttachment(att._id)}
                            title="Remove attachment"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#ef4444',
                              cursor: 'pointer',
                              padding: '0.125rem',
                              display: 'flex',
                              alignItems: 'center',
                              marginLeft: '0.25rem',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Conversation Notes Thread */}
          <div className="card">
            <div className="card-header">
              <h3>Conversation Thread ({ticket.notes?.length || 0})</h3>
            </div>
            <div className="card-body flex flex-col gap-4">
              {ticket.notes && ticket.notes.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem' }}>
                  No messages yet. Post the first reply below.
                </p>
              ) : (
                ticket.notes?.map((note, index) => {
                  const isInternal = note.isInternal;
                  return (
                    <div
                      key={index}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        background: isInternal
                          ? 'rgba(245, 158, 11, 0.08)'
                          : 'var(--bg-secondary)',
                        border: isInternal
                          ? '1px solid rgba(245, 158, 11, 0.3)'
                          : '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between" style={{ marginBottom: '0.5rem' }}>
                        <div className="flex items-center gap-2">
                          <div
                            style={{
                              width: '26px',
                              height: '26px',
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
                            {note.author?.avatar ? (
                              <img
                                src={note.author.avatar}
                                alt=""
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              note.author?.name ? note.author.name[0] : 'U'
                            )}
                          </div>
                          <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                            {note.author?.name || 'Support Staff'}
                          </span>
                          <RoleBadge role={note.author?.role || 'customer'} />
                          {isInternal && (
                            <span
                              className="badge"
                              style={{
                                background: 'rgba(245, 158, 11, 0.2)',
                                color: '#f59e0b',
                                border: '1px solid rgba(245, 158, 11, 0.4)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                              }}
                            >
                              <Lock size={10} /> Internal Note
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {new Date(note.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div
                        style={{
                          whiteSpace: 'pre-wrap',
                          fontSize: '0.875rem',
                          color: isInternal ? '#fef3c7' : 'var(--text-primary)',
                          lineHeight: 1.5,
                        }}
                      >
                        {note.message}
                      </div>
                    </div>
                  );
                })
              )}

              {/* Reply Form */}
              <form onSubmit={handleAddNote} style={{ marginTop: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Add Reply or Update</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Type your response or update here..."
                    rows={4}
                    value={noteMessage}
                    onChange={(e) => setNoteMessage(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                  {/* Internal Note Toggle for Agent/Admin */}
                  {(isAdmin || isAgent) ? (
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '0.8125rem',
                        cursor: 'pointer',
                        color: isInternalNote ? '#f59e0b' : 'var(--text-secondary)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                      />
                      <Lock size={14} />
                      <span>Post as Internal Note (hidden from customer)</span>
                    </label>
                  ) : (
                    <div></div>
                  )}

                  <button
                    type="submit"
                    className={`btn ${isInternalNote ? 'btn-secondary' : 'btn-primary'}`}
                    disabled={submittingNote}
                  >
                    <Send size={16} />
                    {submittingNote ? 'Posting...' : isInternalNote ? 'Post Internal Note' : 'Send Public Reply'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Column: Ticket Actions & Meta Controls */}
        <div className="flex flex-col gap-6">
          {/* Status & Assignment Actions */}
          {(isAdmin || isAgent) && (
            <div className="card">
              <div className="card-header">
                <h3>Management Actions</h3>
              </div>
              <div className="card-body flex flex-col gap-4">
                {/* Status Updater */}
                <div>
                  <label className="form-label">Ticket Status</label>
                  <div className="flex gap-2">
                    <select
                      className="form-select"
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Pending Customer">Pending Customer</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleUpdateStatus}
                      disabled={updatingTicket || selectedStatus === ticket.status}
                    >
                      Update
                    </button>
                  </div>
                </div>

                {/* Agent Assignment */}
                <div>
                  <div className="flex items-center justify-between" style={{ marginBottom: '0.25rem' }}>
                    <label className="form-label" style={{ margin: 0 }}>Assigned Agent</label>
                    <button
                      type="button"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-primary)',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                      onClick={() => handleAssignAgent(user._id)}
                    >
                      Assign to me
                    </button>
                  </div>
                  <select
                    className="form-select"
                    value={selectedAgent}
                    onChange={(e) => handleAssignAgent(e.target.value)}
                    disabled={updatingTicket}
                  >
                    <option value="">Unassigned</option>
                    {agents.map((agent) => (
                      <option key={agent._id} value={agent._id}>
                        {agent.name} ({agent.department || agent.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Customer Ticket Status Action */}
          {isCustomer && (
            <div className="card">
              <div className="card-header">
                <h3>Ticket Status</h3>
              </div>
              <div className="card-body">
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  If your issue is solved, you can close this ticket.
                </p>
                {ticket.status !== 'Closed' && ticket.status !== 'Resolved' ? (
                  <button
                    className="btn btn-secondary"
                    style={{ width: '100%', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.3)' }}
                    onClick={async () => {
                      await ticketService.updateTicket(id, { status: 'Resolved' });
                      await fetchTicket();
                    }}
                  >
                    <CheckCircle2 size={16} /> Mark as Resolved
                  </button>
                ) : (
                  <span className="badge badge-resolved" style={{ width: '100%', justifyContent: 'center' }}>
                    Ticket is {ticket.status}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* SLA Deadlines Details */}
          <div className="card">
            <div className="card-header">
              <h3>SLA Target Policy</h3>
            </div>
            <div className="card-body flex flex-col gap-3" style={{ fontSize: '0.8125rem' }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Policy Applied:</span>
                <p style={{ fontWeight: 600 }}>{ticket.sla?.policyName || `${ticket.priority} Standard SLA`}</p>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)' }}>First Response Target:</span>
                <p style={{ fontWeight: 600 }}>
                  {ticket.sla?.firstResponseDeadline
                    ? new Date(ticket.sla.firstResponseDeadline).toLocaleString()
                    : 'N/A'}
                </p>
              </div>

              <div>
                <span style={{ color: 'var(--text-muted)' }}>Resolution Target:</span>
                <p style={{ fontWeight: 600 }}>
                  {ticket.sla?.resolutionDeadline
                    ? new Date(ticket.sla.resolutionDeadline).toLocaleString()
                    : 'N/A'}
                </p>
              </div>

              {ticket.sla?.firstResponseAt && (
                <div style={{ color: '#10b981' }}>
                  <CheckCircle2 size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  First response delivered {new Date(ticket.sla.firstResponseAt).toLocaleTimeString()}
                </div>
              )}
            </div>
          </div>

          {/* Attach Additional Files */}
          <div className="card">
            <div className="card-header">
              <h3>Upload Attachments</h3>
            </div>
            <div className="card-body">
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '1.5rem 1rem',
                  border: '2px dashed var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  textAlign: 'center',
                  background: 'var(--bg-secondary)',
                  transition: 'border-color var(--transition-fast)',
                }}
              >
                <Upload size={24} style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }} />
                <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                  {uploadingFiles ? 'Uploading...' : 'Click to add files'}
                </span>
                <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                  PNG, JPG, PDF, DOCX, TXT, LOG up to 10MB
                </span>
                <input
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                  disabled={uploadingFiles}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;
