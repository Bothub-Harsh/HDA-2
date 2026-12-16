import { Link, useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { extractErrorMessage } from '../../services/api';

export default function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  const progressPct = Math.min(
    100,
    Math.round(((cart.subtotal - cart.discountAmount) / (cart.freeShippingThreshold || 2999)) * 100)
  );

  const handleQty = async (itemId, nextQty) => {
    try {
      await updateQuantity(itemId, nextQty);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRemove = async (itemId) => {
    try {
      await removeItem(itemId);
      toast.info('Removed from bag');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-xs transition-opacity"
        onClick={() => setDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-ink" />
            <h2 className="text-lg font-bold text-ink">Your Bag ({cart.itemCount})</h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-canvas"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {cart.items.length > 0 && (
          <div className="px-6 py-3 bg-canvas border-b border-line">
            <p className="text-xs font-medium text-ink">
              {cart.amountToFreeShipping > 0
                ? `Add ${formatCurrency(cart.amountToFreeShipping)} more for complimentary express shipping`
                : 'You have unlocked complimentary express shipping!'}
            </p>
            <div className="w-full h-1.5 bg-line rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-canvas flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-muted" />
              </div>
              <p className="text-base font-semibold text-ink">Your bag is empty</p>
              <p className="text-sm text-muted mt-1 max-w-xs">
                Discover precision audio, tactile deskware, and architectural lighting.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/products');
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors"
              >
                Explore Catalog
              </button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.id} className="flex gap-4 pb-4 border-b border-line last:border-0">
                <Link
                  to={`/products/${item.slug}`}
                  onClick={() => setDrawerOpen(false)}
                  className="w-20 h-20 rounded-xl bg-[#F4F3EE] overflow-hidden shrink-0 border border-line"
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
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/products/${item.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="text-sm font-semibold text-ink hover:text-accent line-clamp-2"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="text-muted hover:text-rose-600 p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-muted mt-0.5">{formatCurrency(item.unitPrice)} each</p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-line rounded-lg bg-canvas">
                      <button
                        type="button"
                        onClick={() => handleQty(item.id, item.quantity - 1)}
                        className="p-1.5 text-ink hover:text-accent"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => handleQty(item.id, item.quantity + 1)}
                        className="p-1.5 text-ink hover:text-accent"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-ink">
                      {formatCurrency(item.lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.items.length > 0 && (
          <div className="p-6 border-t border-line bg-canvas space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="font-bold text-ink">{formatCurrency(cart.subtotal)}</span>
            </div>
            <p className="text-[11px] text-muted">
              Taxes, coupons, and final shipping are calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/cart"
                onClick={() => setDrawerOpen(false)}
                className="py-3 rounded-xl border border-ink text-center text-sm font-semibold text-ink hover:bg-white transition-colors"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="py-3 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors inline-flex items-center justify-center gap-1.5"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
