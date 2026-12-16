import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, Lock, Mail, ArrowRight } from 'lucide-react';
import Logo from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await adminLogin({ email, password });
      toast.success('Authenticated to KOVA Operations Console');
      navigate('/admin', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <Logo />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-soft text-accent text-xs font-bold uppercase tracking-wider mt-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            Restricted Admin Portal
          </div>
          <h1 className="text-2xl font-bold text-ink pt-1">Operations Console</h1>
          <p className="text-xs text-muted">
            Role-based access control enforced. Customer accounts are prohibited.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kova.store"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? 'Verifying Role...' : 'Sign In to Console'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="rounded-2xl bg-canvas border border-line p-4 text-xs space-y-1.5">
          <p className="font-semibold text-ink">Demo Admin Credentials</p>
          <p className="text-muted">admin@kova.store / Admin@1234</p>
          <button
            type="button"
            onClick={() => {
              setEmail('admin@kova.store');
              setPassword('Admin@1234');
            }}
            className="text-accent font-semibold hover:underline"
          >
            Fill Admin Credentials
          </button>
        </div>

        <div className="text-center text-xs text-muted">
          <Link to="/" className="hover:text-ink underline">
            ← Return to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
