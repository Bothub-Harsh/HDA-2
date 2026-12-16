import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data?.data?.order))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <div className="h-72 rounded-3xl bg-white border border-line skeleton-shimmer" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-lg font-semibold text-ink">Order could not be loaded.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-3xl border border-line p-8 sm:p-10 shadow-sm space-y-8">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Order Confirmed
          </p>
          <h1 className="text-3xl font-bold text-ink">Thank you for your order!</h1>
          <p className="text-sm text-muted">
            Order <span className="font-mono font-bold text-ink">{order.orderNumber}</span> placed on{' '}
            {formatDate(order.createdAt, true)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-canvas rounded-2xl p-5 border border-line text-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted mb-1">
              Shipping To
            </p>
            <p className="font-semibold text-ink">{order.shippingAddress?.fullName}</p>
            <p className="text-muted text-xs mt-0.5 leading-relaxed">
              {order.shippingAddress?.addressLine1}, {order.shippingAddress?.city},{' '}
              {order.shippingAddress?.state} {order.shippingAddress?.postalCode}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted mb-1">
              Payment &amp; Status
            </p>
            <p className="font-semibold text-ink capitalize">
              Method: {order.paymentMethod} ({order.paymentStatus})
            </p>
            <p className="text-xs text-muted mt-0.5 capitalize">Order Status: {order.status}</p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted">Items Ordered</h2>
          <div className="divide-y divide-line border border-line rounded-2xl overflow-hidden">
            {order.items?.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-12 h-12 rounded-lg object-cover border border-line"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{item.productName}</p>
                    <p className="text-xs text-muted">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-ink shrink-0">
                  {formatCurrency(item.totalPrice)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            to={`/account/orders/${order.id}`}
            className="flex-1 py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors inline-flex items-center justify-center gap-2"
          >
            <Package className="w-4 h-4" />
            Track Order Status
          </Link>
          <Link
            to="/products"
            className="flex-1 py-3.5 rounded-xl border border-line text-sm font-semibold text-ink hover:border-ink transition-colors inline-flex items-center justify-center gap-2"
          >
            Continue Shopping
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
