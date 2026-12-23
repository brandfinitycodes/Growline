import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Bell, Shield, Paintbrush, Check, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const Settings = () => {
  const { user, updateUserProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    mobile: user?.mobile || '',
    city: user?.city || '',
    bio: user?.bio || ''
  });

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        mobile: user.mobile || '',
        city: user.city || '',
        bio: user.bio || ''
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      await updateUserProfile({
        name: formData.name.trim(),
        city: formData.city.trim(),
        mobile: formData.mobile.trim(),
        bio: formData.bio.trim()
      });

      setSuccessMsg('Profile updated successfully in Firebase!');
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      console.error('Error updating profile in Firebase:', err);
      setErrorMsg(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
      navigate('/login');
    }
  };

  return (
    <div className="layout">
      {mobileMenuOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/dashboard" className="back-link" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            <ArrowLeft size={18} /> Back to Dashboard
          </Link>
          <button
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>
        
        <nav className="sidebar-nav mt-4">
          <div className="nav-section-title" style={{ padding: '0.5rem 1rem', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
            Settings
          </div>
          <Link to="/settings" className="nav-item active" onClick={() => setMobileMenuOpen(false)}>
            <User size={18} /> Profile & Details
          </Link>
          <a href="#notifications" className="nav-item text-secondary" onClick={() => setMobileMenuOpen(false)}>
            <Bell size={18} /> Notifications
          </a>
          <a href="#security" className="nav-item text-secondary" onClick={() => setMobileMenuOpen(false)}>
            <Shield size={18} /> Security
          </a>
          <a href="#appearance" className="nav-item text-secondary" onClick={() => setMobileMenuOpen(false)}>
            <Paintbrush size={18} /> Appearance
          </a>
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h2 style={{ margin: 0 }}>Profile Settings</h2>
          </div>
          <ThemeToggle showLabel />
        </header>

        <div className="content-area max-w-2xl">
          {successMsg && (
            <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Check size={18} /> {successMsg}
            </div>
          )}

          {errorMsg && (
            <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger-color)', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
              {errorMsg}
            </div>
          )}

          <div className="settings-section" style={{ backgroundColor: 'var(--bg-secondary)', padding: '2rem', borderRadius: '1rem', border: '1px solid var(--border-color)' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Personal Information</h3>
            <form onSubmit={handleSubmit} className="settings-form" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label>Full Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  required 
                />
              </div>

              <div className="form-group">
                <label>Email Address (Account ID)</label>
                <input 
                  type="email" 
                  className="input-field" 
                  value={formData.email}
                  disabled
                  style={{ opacity: 0.7, cursor: 'not-allowed' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ flex: '1 1 200px' }}>
                  <label>Mobile Number</label>
                  <input 
                    type="tel" 
                    className="input-field" 
                    placeholder="+91..."
                    value={formData.mobile}
                    onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                  />
                </div>

                <div className="form-group" style={{ flex: '1 1 200px' }}>
                  <label>City</label>
                  <input 
                    type="text" 
                    className="input-field" 
                    placeholder="e.g. Nagpur"
                    value={formData.city}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Role</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={user?.role || 'Leader'}
                  disabled
                  style={{ opacity: 0.7, cursor: 'not-allowed' }}
                />
              </div>

              <div className="form-group">
                <label>Bio / Team Mission</label>
                <textarea 
                  className="input-field min-h-32" 
                  placeholder="Tell your team about yourself or your mission..."
                  value={formData.bio}
                  onChange={e => setFormData({ ...formData, bio: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving to Firebase...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
          
          <div className="settings-section mt-8 border-t border-color pt-8" style={{ marginTop: '2.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '2rem' }}>
            <h3 className="text-danger" style={{ marginTop: 0 }}>Danger Zone</h3>
            <p className="text-secondary mb-4" style={{ marginBottom: '1rem' }}>
              Logging out will end your Firebase session on this device.
            </p>
            <button 
              type="button"
              className="btn-ghost text-danger" 
              style={{ border: '1px solid var(--danger-color)', padding: '0.5rem 1rem', borderRadius: '0.5rem', cursor: 'pointer' }}
              onClick={handleSignOut}
            >
              Sign Out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Settings;
