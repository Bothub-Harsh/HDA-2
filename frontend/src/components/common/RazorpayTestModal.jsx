import { useState } from 'react';
import { createPortal } from 'react-dom';
import { CreditCard, Lock, ShieldCheck, Smartphone, Building2, XCircle } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export default function RazorpayTestModal({
  open,
  paymentOrder,
  user,
  onAuthorize,
  onCancelFailure,
}) {
  const [method, setMethod] = useState('upi');
  const [processing, setProcessing] = useState(false);

  if (!open || !paymentOrder) return null;

  const handleAuthorize = async () => {
    setProcessing(true);
    try {
      await onAuthorize();
    } finally {
      setProcessing(false);
    }
  };

  const handleFail = async () => {
    setProcessing(true);
    try {
      await onCancelFailure('Payment cancelled by customer in Razorpay Test Checkout');
    } finally {
      setProcessing(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/65 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-line overflow-hidden">
        {/* Razorpay Header */}
        <div className="bg-[#0B1F44] text-white p-5 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-sky-300 font-semibold">
              Razorpay Test Mode
            </p>
            <h3 className="text-lg font-bold mt-0.5">KOVA Atelier Store</h3>
            <p className="text-xs text-white/75 mt-0.5">
              Order {paymentOrder.orderNumber}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/70">Amount Payable</p>
            <p className="text-xl font-bold">{formatCurrency(paymentOrder.amount / 100)}</p>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Backend cryptographic HMAC-SHA256 verification active ({paymentOrder.razorpayOrderId})
            </span>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
              Select Simulated Payment Instrument
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'upi', label: 'UPI / QR', icon: Smartphone },
                { id: 'card', label: 'Test Card', icon: CreditCard },
                { id: 'netbanking', label: 'NetBanking', icon: Building2 },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMethod(opt.id)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-all ${
                      active
                        ? 'border-[#0B1F44] bg-sky-50/70 text-[#0B1F44]'
                        : 'border-line text-muted hover:border-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-canvas border border-line p-3.5 text-xs space-y-1 text-muted">
            <p className="font-semibold text-ink">Payer Details</p>
            <p>{user?.name} • {user?.email}</p>
            <p>
              {method === 'upi' && 'Test VPA: success@razorpay'}
              {method === 'card' && 'Test Card: 4111 •••• •••• 1111 (Visa Test)'}
              {method === 'netbanking' && 'Test Bank: HDFC Simulated Retail NetBanking'}
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={processing}
              onClick={handleAuthorize}
              className="w-full py-3 rounded-xl bg-[#0B1F44] text-white text-sm font-semibold hover:bg-[#13326B] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {processing
                ? 'Verifying Signature...'
                : `Pay ${formatCurrency(paymentOrder.amount / 100)} (Success)`}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={handleFail}
              className="w-full py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-4 h-4" />
              Simulate Payment Failure / Cancel Order
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
