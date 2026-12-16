import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Minus,
  Trash2,
  Tag,
  ArrowRight,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';
import { extractErrorMessage } from '../services/api';
import EmptyState from '../components/common/EmptyState';

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const {
    cart,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleQty = async (itemId, nextQty) => {
    try {
      await updateQuantity(itemId, nextQty);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    if (!isAuthenticated) {
      toast.info('Please sign in first to apply promotional coupons');
      navigate('/login', { state: { from: { pathname: '/cart' } } });
      return;
    }
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponInput.trim());
      toast.success('Coupon applied!');
      setCouponInput('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping bag is empty"
          description="Explore KOVA studio headphones, keyboards, lighting, and daily carry objects."
          actionLabel="Browse Collection"
          actionTo="/products"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <h1 className="text-3xl font-bold text-ink mb-8">Shopping Bag ({cart.itemCount})</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Items List */}
        <div className="lg:col-span-8 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-line p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
            >
              <Link
                to={`/products/${item.slug}`}
                className="w-24 h-24 rounded-xl bg-[#F4F3EE] border border-line overflow-hidden shrink-0"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </Link>

              <div className="flex-1 min-w-0">
                <Link
                  to={`/products/${item.slug}`}
                  className="text-base font-semibold text-ink hover:text-accent transition-colors"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-muted mt-0.5">SKU: {item.sku}</p>
                <p className="text-sm font-semibold text-ink mt-1">
                  {formatCurrency(item.unitPrice)} each
                </p>
                {item.stockQuantity <= 5 && (
                  <p className="text-xs text-amber-700 font-medium mt-1">
                    Only {item.stockQuantity} remaining in warehouse
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5">
                <div className="inline-flex items-center border border-line rounded-xl bg-canvas">
                  <button
                    type="button"
                    onClick={() => handleQty(item.id, item.quantity - 1)}
                    className="p-2 text-ink hover:text-accent"
                    aria-label="Decrease"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => handleQty(item.id, item.quantity + 1)}
                    className="p-2 text-ink hover:text-accent"
                    aria-label="Increase"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-right min-w-[90px]">
                  <p className="text-base font-bold text-ink">
                    {formatCurrency(item.lineTotal)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-2 text-muted hover:text-rose-600 transition-colors"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl border border-line p-6 space-y-5 sticky top-28">
            <h2 className="text-lg font-bold text-ink">Order Summary</h2>

            {/* Coupon Form */}
            {cart.coupon ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                  <Tag className="w-4 h-4" />
                  <span>{cart.coupon.code} applied</span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-emerald-800 hover:text-rose-700"
                  aria-label="Remove coupon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Promo code (e.g. WELCOME10)"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm uppercase focus:outline-none focus:border-ink"
                  />
                  <button
                    type="submit"
                    disabled={applyingCoupon}
                    className="px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent disabled:opacity-60 transition-colors"
                  >
                    Apply
                  </button>
                </div>
                <p className="text-[11px] text-muted">
                  Try <span className="font-mono font-semibold text-ink">WELCOME10</span> or{' '}
                  <span className="font-mono font-semibold text-ink">KOVA1500</span>
                </p>
              </form>
            )}

            <div className="space-y-2.5 pt-2 border-t border-line text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="font-medium text-ink">{formatCurrency(cart.subtotal)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-semibold">-{formatCurrency(cart.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Shipping</span>
                <span className="font-medium text-ink">
                  {cart.shippingAmount === 0 ? 'Free' : formatCurrency(cart.shippingAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Estimated Tax (12% GST)</span>
                <span className="font-medium text-ink">{formatCurrency(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-line text-base font-bold text-ink">
                <span>Total</span>
                <span>{formatCurrency(cart.totalAmount)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors flex items-center justify-center gap-2"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
