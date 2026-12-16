import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      toast.success(res.data?.message || 'Reset instructions dispatched.');
      if (res.data?.data?.devResetToken) {
        setDevToken(res.data.data.devResetToken);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-line p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-ink">Reset your password</h1>
          <p className="text-sm text-muted">
            Enter your account email and we will send password reset instructions.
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

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        {devToken && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs space-y-2">
            <p className="font-semibold text-amber-900">Development Reset Token Ready</p>
            <button
              type="button"
              onClick={() => navigate(`/reset-password?token=${encodeURIComponent(devToken)}`)}
              className="text-accent font-semibold underline"
            >
              Proceed to Reset Password Page
            </button>
          </div>
        )}

        <Link
          to="/login"
          className="flex items-center justify-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
