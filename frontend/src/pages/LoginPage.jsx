import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-line p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Customer Portal
          </p>
          <h1 className="text-2xl font-bold text-ink">Sign in to KOVA</h1>
          <p className="text-sm text-muted">
            Access your saved objects, orders, and express checkout.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-muted">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-accent hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo credentials helper for testing */}
        <div className="rounded-2xl bg-canvas border border-line p-4 text-xs space-y-2">
          <p className="font-semibold text-ink">Demo Customer Account</p>
          <p className="text-muted">
            aarav.mehta@example.com / Customer@123
          </p>
          <button
            type="button"
            onClick={() => {
              setEmail('aarav.mehta@example.com');
              setPassword('Customer@123');
            }}
            className="text-accent font-semibold hover:underline"
          >
            Fill Demo Customer Credentials
          </button>
        </div>

        <div className="text-center text-sm text-muted pt-2 border-t border-line">
          New to KOVA?{' '}
          <Link to="/register" className="font-semibold text-ink hover:text-accent">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
