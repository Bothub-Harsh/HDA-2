import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, MailCheck } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const tokenParam = searchParams.get('token') || '';
  const { refreshUser } = useAuth();

  const [token, setToken] = useState(tokenParam);
  const [status, setStatus] = useState(tokenParam ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');

  const submitVerify = async (verifyToken) => {
    if (!verifyToken) return;
    setStatus('verifying');
    try {
      const res = await api.post('/auth/verify-email', { token: verifyToken });
      setStatus('success');
      setMessage(res.data?.message || 'Your email address has been verified.');
      await refreshUser();
    } catch (err) {
      setStatus('error');
      setMessage(extractErrorMessage(err, 'Verification failed or link expired.'));
    }
  };

  useEffect(() => {
    if (tokenParam) {
      submitVerify(tokenParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenParam]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-line p-8 text-center space-y-5 shadow-sm">
        {status === 'verifying' && (
          <>
            <div className="w-12 h-12 mx-auto border-2 border-ink border-t-accent rounded-full animate-spin" />
            <h1 className="text-xl font-bold text-ink">Verifying your email...</h1>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-ink">Email Verified</h1>
            <p className="text-sm text-muted">{message}</p>
            <Link
              to="/"
              className="inline-block w-full py-3 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors"
            >
              Continue to Store
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-ink">Verification Failed</h1>
            <p className="text-sm text-muted">{message}</p>
          </>
        )}

        {(status === 'idle' || status === 'error') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitVerify(token);
            }}
            className="space-y-3 pt-2 text-left"
          >
            <div className="flex items-center justify-center text-accent mb-1">
              <MailCheck className="w-7 h-7" />
            </div>
            <label className="block text-xs font-semibold text-muted">
              Enter Verification Token
            </label>
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste verification token"
              className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors"
            >
              Verify Email
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
