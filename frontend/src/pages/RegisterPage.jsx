import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await register(form);
      toast.success('Account created! Welcome to KOVA.');
      if (data?.devVerificationToken) {
        navigate(`/verify-email?token=${encodeURIComponent(data.devVerificationToken)}`);
      } else {
        navigate('/account');
      }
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
            Join KOVA Studio
          </p>
          <h1 className="text-2xl font-bold text-ink">Create Your Account</h1>
          <p className="text-sm text-muted">
            Track orders, manage addresses, and save curated studio objects.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Aarav Mehta"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Phone Number (Optional)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98111 00000"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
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
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
              />
            </div>
            <p className="text-[11px] text-muted mt-1">
              Must contain at least 8 characters, one uppercase letter, and one digit.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-sm text-muted pt-2 border-t border-line">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ink hover:text-accent">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
