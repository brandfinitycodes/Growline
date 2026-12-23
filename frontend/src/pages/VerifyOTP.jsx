import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layers, CheckCircle } from 'lucide-react';

const VerifyOTP = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  const [email, setEmail] = useState('');
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (user) {
      // If user is already authenticated via Firebase Auth, redirect to dashboard
      const timer = setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
      setVerified(true);
      return () => clearTimeout(timer);
    } else if (location.state?.email) {
      setEmail(location.state.email);
    } else {
      navigate('/login');
    }
  }, [user, location, navigate]);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <Link to="/" className="logo-center">
            <Layers className="icon-blue" size={32} />
          </Link>
          <h2>{verified ? 'Account Verified!' : 'Email Verification'}</h2>
          <p>
            {verified 
              ? 'Your Firebase authentication is active. Redirecting to dashboard...' 
              : `Your account for ${email || 'your email'} is ready to sign in.`}
          </p>
        </div>

        {verified ? (
          <div className="flex-center py-6" style={{ flexDirection: 'column', gap: '1rem', color: '#10b981' }}>
            <CheckCircle size={48} />
            <Link to="/dashboard" className="btn-primary w-full">Go to Dashboard</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
            <Link to="/login" className="btn-primary w-full" style={{ textAlign: 'center' }}>
              Proceed to Sign In
            </Link>
            <Link to="/register" className="btn-ghost w-full" style={{ textAlign: 'center', border: '1px solid var(--border-color)' }}>
              Back to Registration
            </Link>
          </div>
        )}

        <div className="auth-footer">
          <p>Need help? <Link to="/login" className="text-link">Contact Support</Link></p>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;
