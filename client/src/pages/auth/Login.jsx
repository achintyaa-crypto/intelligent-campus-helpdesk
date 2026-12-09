import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LogIn,
  Zap,
  Shield,
  Headphones,
  User,
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

const ROLE_PROFILES = [
  {
    id: 'admin',
    title: 'System Admin',
    badge: 'Full Operations',
    description: 'SLA engine control, user administration & real-time analytics',
    email: 'admin@smartsupport.com',
    password: 'Password123!',
    icon: Shield,
    accentColor: '#ff2e4d',
    borderGlow: 'rgba(255, 46, 77, 0.5)',
    bgActive: 'rgba(255, 46, 77, 0.12)',
  },
  {
    id: 'agent',
    title: 'Support Agent',
    badge: 'Staff Queue',
    description: 'Ticket assignment, SLA tracking, status updates & internal notes',
    email: 'agent1@smartsupport.com',
    password: 'Password123!',
    icon: Headphones,
    accentColor: '#38bdf8',
    borderGlow: 'rgba(56, 189, 248, 0.5)',
    bgActive: 'rgba(56, 189, 248, 0.12)',
  },
  {
    id: 'customer',
    title: 'Student / Faculty',
    badge: 'Student / Staff',
    description: 'Submit campus issues, upload attachments & track resolution live',
    email: 'customer1@smartsupport.com',
    password: 'Password123!',
    icon: User,
    accentColor: '#34d399',
    borderGlow: 'rgba(52, 211, 153, 0.5)',
    bgActive: 'rgba(52, 211, 153, 0.12)',
  },
];

export const Login = () => {
  // Start with clean, empty fields by default (no automatic pre-selection)
  const [selectedRole, setSelectedRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [authFeedback, setAuthFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    if (selectedRole === role.id) {
      // Toggle off if already selected
      setSelectedRole(null);
      setEmail('');
      setPassword('');
      setError('');
      setAuthFeedback('');
    } else {
      // Select role and populate test credentials
      setSelectedRole(role.id);
      setEmail(role.email);
      setPassword(role.password);
      setError('');
      setAuthFeedback('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setAuthFeedback('');
    setLoading(true);

    try {
      // 1. Authenticate with backend API
      const data = await login(email, password);

      // 2. Strict Role-Based Verification if a role profile was selected
      const authenticatedUser = data.user;
      if (selectedRole && authenticatedUser.role !== selectedRole) {
        throw new Error(
          `Role Mismatch: Account "${authenticatedUser.name}" has role [${authenticatedUser.role}], but you selected [${selectedRole}].`
        );
      }

      setAuthFeedback(
        `✓ Authorized as ${authenticatedUser.name} (${authenticatedUser.role.toUpperCase()}). Loading dashboard...`
      );

      // 3. Smooth transition to dashboard
      setTimeout(() => {
        navigate('/');
      }, 500);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const currentRoleObj = ROLE_PROFILES.find((r) => r.id === selectedRole);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1rem',
      }}
    >
      <div style={{ width: '100%', maxWidth: '520px' }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--accent-gradient)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: 'var(--accent-glow)',
              marginBottom: '1rem',
            }}
          >
            <Zap size={30} />
          </div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, marginBottom: '0.25rem', letterSpacing: '-0.02em' }}>
            Campus Helpdesk Portal
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Sign in with your campus account or select your role profile
          </p>
        </div>

        {/* Interactive Role Selector Deck */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '0.625rem', padding: '0 0.25rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Campus Role Profiles
            </span>
            {currentRoleObj ? (
              <span style={{ fontSize: '0.75rem', color: currentRoleObj.accentColor, fontWeight: 600 }}>
                Active: {currentRoleObj.title}
              </span>
            ) : (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Select role to load credentials
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {ROLE_PROFILES.map((role) => {
              const isSelected = selectedRole === role.id;
              const IconComponent = role.icon;

              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSelect(role)}
                  disabled={loading}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    padding: '1rem 0.5rem',
                    borderRadius: 'var(--radius-lg)',
                    background: isSelected ? role.bgActive : 'var(--bg-card)',
                    border: isSelected
                      ? `2px solid ${role.accentColor}`
                      : '1px solid var(--border-subtle)',
                    boxShadow: isSelected ? `0 0 20px ${role.borderGlow}` : 'var(--shadow-card)',
                    transform: isSelected ? 'scale(1.04) translateY(-2px)' : 'scale(1)',
                    transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  {/* Active Indicator Top Pill */}
                  {isSelected && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '3px',
                        background: role.accentColor,
                      }}
                    />
                  )}

                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? role.accentColor : 'rgba(255, 255, 255, 0.05)',
                      color: isSelected ? '#ffffff' : role.accentColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '0.5rem',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <IconComponent size={20} />
                  </div>

                  <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {role.title.split(' ')[0]}
                  </span>
                  <span style={{ fontSize: '0.6875rem', color: isSelected ? role.accentColor : 'var(--text-muted)', marginTop: '0.125rem', fontWeight: 600 }}>
                    {isSelected ? '✓ Selected' : role.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Authentication Card */}
        <div className="card" style={{ boxShadow: 'var(--shadow-lg)' }}>
          <div className="card-body" style={{ padding: '1.75rem' }}>
            {/* Selected Role Context Banner (Shown only when a role is clicked) */}
            {currentRoleObj && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: currentRoleObj.bgActive,
                  border: `1px solid ${currentRoleObj.borderColor || currentRoleObj.accentColor}`,
                  marginBottom: '1.25rem',
                }}
              >
                <div style={{ color: currentRoleObj.accentColor }}>
                  <CheckCircle2 size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {currentRoleObj.title} Profile Selected
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.3 }}>
                    {currentRoleObj.description}
                  </div>
                </div>
              </div>
            )}

            {/* Error Message Alert */}
            {error && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: '#ef4444',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Success Feedback Alert */}
            {authFeedback && (
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#34d399',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>{authFeedback}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Mail size={13} style={{ color: 'var(--text-muted)' }} />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="name@campushelpdesk.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Lock size={13} style={{ color: 'var(--text-muted)' }} />
                  <span>Password</span>
                </label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{
                  width: '100%',
                  marginTop: '0.75rem',
                  padding: '0.75rem 1rem',
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                }}
                disabled={loading}
              >
                <LogIn size={18} />
                <span>
                  {loading
                    ? 'Authenticating...'
                    : currentRoleObj
                    ? `Sign In as ${currentRoleObj.title}`
                    : 'Sign In'}
                </span>
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>
          </div>

          <div className="card-footer" style={{ justifyContent: 'center', padding: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Need a new student account?{' '}
              <Link to="/register" style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
                Register Account
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
