import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layers, UserPlus, ShieldCheck, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { workspaceService } from '../services/workspaceService';

const Register = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const codeFromUrl = searchParams.get('code') || '';

  const { registerLeader, registerMemberWithInvite } = useAuth();

  // Mode: 'member' (join with invite code) or 'leader' (create new workspace)
  const [mode, setMode] = useState(codeFromUrl ? 'member' : 'leader');
  const [showPassword, setShowPassword] = useState(false);

  // Form states
  const [memberForm, setMemberForm] = useState({
    inviteCode: codeFromUrl.toUpperCase(),
    name: '',
    email: '',
    mobile: '',
    city: '',
    password: ''
  });

  const [leaderForm, setLeaderForm] = useState({
    workspaceName: '',
    name: '',
    email: '',
    city: '',
    password: ''
  });

  // Invite code validation state
  const [validatingCode, setValidatingCode] = useState(false);
  const [inviteDetails, setInviteDetails] = useState(null);
  const [codeError, setCodeError] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-validate invite code when it changes or on load
  const validateCode = async (codeToTest) => {
    if (!codeToTest || !codeToTest.trim()) {
      setInviteDetails(null);
      setCodeError('');
      return;
    }

    setValidatingCode(true);
    setCodeError('');
    try {
      const res = await workspaceService.getInviteDetails(codeToTest.trim());
      if (res.valid) {
        setInviteDetails(res);
        setCodeError('');
      } else {
        setInviteDetails(null);
        setCodeError(res.error || 'Invalid or expired invite code');
      }
    } catch (err) {
      console.warn('Invite validation error:', err);
      setInviteDetails(null);
      setCodeError('Could not verify invite code');
    } finally {
      setValidatingCode(false);
    }
  };

  useEffect(() => {
    if (codeFromUrl) {
      setMode('member');
      setMemberForm((prev) => ({ ...prev, inviteCode: codeFromUrl.toUpperCase() }));
      validateCode(codeFromUrl);
    }
  }, [codeFromUrl]);

  const handleMemberSubmit = async (e) => {
    e.preventDefault();
    if (!memberForm.inviteCode.trim()) {
      setError('Please provide an invite code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await registerMemberWithInvite({
        name: memberForm.name,
        email: memberForm.email,
        password: memberForm.password,
        mobile: memberForm.mobile,
        city: memberForm.city,
        inviteCode: memberForm.inviteCode.trim()
      });
      navigate('/dashboard');
    } catch (err) {
      let message = 'Registration failed. Please check your information.';
      if (err.code === 'auth/email-already-in-use') {
        message = 'This email is already registered. Please sign in instead.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password should be at least 6 characters.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please provide a valid email address.';
      } else if (err.message) {
        message = err.message;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleLeaderSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await registerLeader(leaderForm);
      navigate('/dashboard');
    } catch (err) {
      let message = 'Registration failed. Please try again.';
      if (err.code === 'auth/email-already-in-use') {
        message = 'This email is already registered. Please sign in instead.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password should be at least 6 characters.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please provide a valid email address.';
      } else if (err.message) {
        message = err.message;
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card" style={{ maxWidth: '480px' }}>
        <div className="auth-header">
          <Link to="/" className="logo-center">
            <Layers className="icon-blue" size={32} />
          </Link>
          <h2>Get Started on GrowLine</h2>
          <p>The operating system for high-performing direct selling teams</p>
        </div>

        {/* Mode Selector Tabs */}
        <div style={{ display: 'flex', backgroundColor: 'var(--bg-secondary)', borderRadius: '0.75rem', padding: '0.35rem', marginBottom: '1.5rem', border: '1px solid var(--border-color)' }}>
          <button
            type="button"
            onClick={() => { setMode('member'); setError(''); }}
            style={{
              flex: 1,
              padding: '0.6rem 0.5rem',
              borderRadius: '0.5rem',
              border: 'none',
              backgroundColor: mode === 'member' ? 'var(--bg-color)' : 'transparent',
              color: mode === 'member' ? 'var(--primary-color)' : 'var(--text-secondary)',
              fontWeight: mode === 'member' ? 'bold' : 'normal',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              fontSize: '0.9rem',
              transition: 'all 0.2s'
            }}
          >
            <UserPlus size={16} /> Join as Member
          </button>

          <button
            type="button"
            onClick={() => { setMode('leader'); setError(''); }}
            style={{
              flex: 1,
              padding: '0.6rem 0.5rem',
              borderRadius: '0.5rem',
              border: 'none',
              backgroundColor: mode === 'leader' ? 'var(--bg-color)' : 'transparent',
              color: mode === 'leader' ? 'var(--primary-color)' : 'var(--text-secondary)',
              fontWeight: mode === 'leader' ? 'bold' : 'normal',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              fontSize: '0.9rem',
              transition: 'all 0.2s'
            }}
          >
            <ShieldCheck size={16} /> Join as Leader
          </button>
        </div>

        {error && (
          <div className="form-group text-danger" style={{ textAlign: 'center', marginBottom: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.75rem', borderRadius: '0.5rem' }}>
            {error}
          </div>
        )}

        {/* Member Mode (Join Team with Invite Code) */}
        {mode === 'member' && (
          <form onSubmit={handleMemberSubmit} className="auth-form">
            <div className="form-group">
              <label>Team Invite Code</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. GL-7X9K2M"
                value={memberForm.inviteCode}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setMemberForm({ ...memberForm, inviteCode: val });
                  validateCode(val);
                }}
                required
                style={{ textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 'bold' }}
              />

              {validatingCode && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.4rem' }}>
                  Verifying invite code...
                </div>
              )}

              {inviteDetails && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: '#10b981', marginTop: '0.4rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '0.5rem 0.75rem', borderRadius: '0.5rem' }}>
                  <CheckCircle2 size={16} />
                  <span>
                    Joining <strong>{inviteDetails.workspace_name}</strong> • Sponsor: <strong>{inviteDetails.sponsor_name}</strong>
                  </span>
                </div>
              )}

              {codeError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--danger-color)', marginTop: '0.4rem' }}>
                  <AlertCircle size={16} /> {codeError}
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="Ramesh Kulkarni"
                value={memberForm.name}
                onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                className="input-field"
                placeholder="name@example.com"
                value={memberForm.email}
                onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ flex: '1 1 200px' }}>
                <label>Mobile Number</label>
                <input
                  type="tel"
                  className="input-field"
                  placeholder="+91..."
                  value={memberForm.mobile}
                  onChange={(e) => setMemberForm({ ...memberForm, mobile: e.target.value })}
                  required
                />
              </div>

              <div className="form-group" style={{ flex: '1 1 200px' }}>
                <label>City</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Nagpur"
                  value={memberForm.city}
                  onChange={(e) => setMemberForm({ ...memberForm, city: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Create Password (min. 6 characters)</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field"
                  placeholder="••••••••"
                  minLength={6}
                  value={memberForm.password}
                  onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                  autoComplete="new-password"
                  style={{ paddingRight: '2.75rem' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center' }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full mt-4" disabled={loading || (codeError && !inviteDetails)}>
              {loading ? 'Joining Team...' : 'Join Team'}
            </button>
          </form>
        )}

        {/* Leader Mode (Create Workspace) */}
        {mode === 'leader' && (
          <form onSubmit={handleLeaderSubmit} className="auth-form">
            <div className="form-group">
              <label>Workspace / Team Name</label>
              <input
                type="text"
                name="workspaceName"
                className="input-field"
                placeholder="e.g. Apex Champions"
                value={leaderForm.workspaceName}
                onChange={(e) => setLeaderForm({ ...leaderForm, workspaceName: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Leader Full Name</label>
              <input
                type="text"
                name="name"
                className="input-field"
                placeholder="Himanshu Yelane"
                value={leaderForm.name}
                onChange={(e) => setLeaderForm({ ...leaderForm, name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                className="input-field"
                placeholder="leader@company.com"
                value={leaderForm.email}
                onChange={(e) => setLeaderForm({ ...leaderForm, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>City (Optional)</label>
              <input
                type="text"
                name="city"
                className="input-field"
                placeholder="Nagpur"
                value={leaderForm.city}
                onChange={(e) => setLeaderForm({ ...leaderForm, city: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Password (min. 6 characters)</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  className="input-field"
                  placeholder="••••••••"
                  minLength={6}
                  value={leaderForm.password}
                  onChange={(e) => setLeaderForm({ ...leaderForm, password: e.target.value })}
                  autoComplete="new-password"
                  style={{ paddingRight: '2.75rem' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center' }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary w-full mt-4" disabled={loading}>
              {loading ? 'Creating Workspace...' : 'Create Workspace'}
            </button>
          </form>
        )}

        <div className="auth-footer" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <p>Already have an account? <Link to="/login" className="text-link">Log in</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
