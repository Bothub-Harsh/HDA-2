import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Plus,
  CreditCard,
  Truck,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import RazorpayTestModal from '../components/common/RazorpayTestModal';
import { formatCurrency } from '../utils/formatters';

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
};

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, fetchServerCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');
  const [addressForm, setAddressForm] = useState({
    ...EMPTY_ADDRESS,
    fullName: user?.name || '',
    phone: user?.phone || '',
  });
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Razorpay modal state (simulate mode)
  const [simModalOpen, setSimModalOpen] = useState(false);
  const [activePaymentOrder, setActivePaymentOrder] = useState(null);

  useEffect(() => {
    api
      .get('/users/addresses')
      .then((res) => {
        const list = res.data?.data?.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
        }
      })
      .catch(() => {});
  }, []);

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-ink">Your cart is empty</h1>
        <p className="text-sm text-muted mt-2">Add products before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-5 px-6 py-3 rounded-xl bg-ink text-white text-sm font-semibold"
        >
          Browse Products
        </button>
      </div>
    );
  }

  const getShippingAddressPayload = () => {
    if (selectedAddressId !== 'new') {
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (found) {
        return {
          fullName: found.fullName,
          phone: found.phone,
          addressLine1: found.addressLine1,
          addressLine2: found.addressLine2 || '',
          city: found.city,
          state: found.state,
          postalCode: found.postalCode,
          country: found.country || 'India',
        };
      }
    }
    return addressForm;
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    const shippingAddress = getShippingAddressPayload();

    if (
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.addressLine1 ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.postalCode
    ) {
      toast.error('Please complete all required shipping address fields');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedAddressId === 'new' && saveAddress) {
        await api
          .post('/users/addresses', { ...addressForm, isDefault: addresses.length === 0 })
          .catch(() => {});
      }

      // 1. Create Order inside DB transaction
      const orderRes = await api.post('/orders', {
        shippingAddress,
        paymentMethod,
        customerNotes: customerNotes.trim() || undefined,
      });
      const createdOrder = orderRes.data?.data?.order;

      // 2. If Cash on Delivery, proceed straight to confirmation
      if (paymentMethod === 'cod') {
        await fetchServerCart();
        toast.success('Order confirmed!');
        navigate(`/orders/${createdOrder.id}/confirmation`);
        return;
      }

      // 3. Initialize Razorpay Payment Order on Backend
      const payRes = await api.post('/payments/create-order', {
        orderId: createdOrder.id,
      });
      const paymentOrder = payRes.data?.data?.paymentOrder;

      if (paymentOrder.mode === 'razorpay' && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: paymentOrder.keyId,
          amount: paymentOrder.amount,
          currency: paymentOrder.currency,
          name: 'KOVA Studio Objects',
          description: `Order ${paymentOrder.orderNumber}`,
          order_id: paymentOrder.razorpayOrderId,
          prefill: {
            name: user?.name,
            email: user?.email,
            contact: shippingAddress.phone,
          },
          theme: { color: '#111315' },
          handler: async (response) => {
            try {
              await api.post('/payments/verify', {
                orderId: createdOrder.id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              await fetchServerCart();
              toast.success('Payment verified! Order confirmed.');
              navigate(`/orders/${createdOrder.id}/confirmation`);
            } catch (err) {
              toast.error(extractErrorMessage(err, 'Payment verification failed'));
            }
          },
          modal: {
            ondismiss: async () => {
              await api.post('/payments/fail', {
                orderId: createdOrder.id,
                razorpay_order_id: paymentOrder.razorpayOrderId,
                reason: 'Customer closed Razorpay checkout window',
              });
              toast.error('Payment cancelled. Inventory has been released.');
            },
          },
        });
        rzp.open();
      } else {
        // Local Test Mode: Open Razorpay Test Simulator Modal
        setActivePaymentOrder(paymentOrder);
        setSimModalOpen(true);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatedAuthorize = async () => {
    if (!activePaymentOrder) return;
    try {
      const simRes = await api.post('/payments/simulate-capture', {
        orderId: activePaymentOrder.orderId,
        razorpayOrderId: activePaymentOrder.razorpayOrderId,
      });
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = simRes.data.data;

      await api.post('/payments/verify', {
        orderId: activePaymentOrder.orderId,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      });

      setSimModalOpen(false);
      await fetchServerCart();
      toast.success('Payment verified and order confirmed!');
      navigate(`/orders/${activePaymentOrder.orderId}/confirmation`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSimulatedFailure = async (reason) => {
    if (!activePaymentOrder) return;
    try {
      await api.post('/payments/fail', {
        orderId: activePaymentOrder.orderId,
        razorpay_order_id: activePaymentOrder.razorpayOrderId,
        reason,
      });
      setSimModalOpen(false);
      toast.error('Payment failed/cancelled. Stock has been restored to inventory.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
      setSimModalOpen(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Secure Checkout</p>
        <h1 className="text-3xl font-bold text-ink mt-1">Shipping &amp; Payment</h1>
      </div>

      <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Shipping Address */}
          <div className="bg-white rounded-2xl border border-line p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <MapPin className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-bold text-ink">1. Delivery Address</h2>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      selectedAddressId === addr.id
                        ? 'border-ink bg-canvas ring-1 ring-ink'
                        : 'border-line hover:border-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-accent">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-ink text-white">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-ink">{addr.fullName}</p>
                    <p className="text-xs text-muted mt-0.5 leading-relaxed">
                      {addr.addressLine1}, {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                    <p className="text-xs text-muted mt-1">{addr.phone}</p>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setSelectedAddressId('new')}
                  className={`flex flex-col items-center justify-center p-4 rounded-xl border border-dashed text-sm font-semibold transition-colors ${
                    selectedAddressId === 'new'
                      ? 'border-ink bg-canvas text-ink'
                      : 'border-line text-muted hover:border-ink hover:text-ink'
                  }`}
                >
                  <Plus className="w-5 h-5 mb-1" />
                  Use New Address
                </button>
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Full Name *</label>
                  <input
                    required
                    value={addressForm.fullName}
                    onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Phone Number *</label>
                  <input
                    required
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted mb-1">Address Line 1 *</label>
                  <input
                    required
                    value={addressForm.addressLine1}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, addressLine1: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-muted mb-1">
                    Address Line 2 (Optional)
                  </label>
                  <input
                    value={addressForm.addressLine2}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, addressLine2: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">City *</label>
                  <input
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">State *</label>
                  <input
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Postal Code *</label>
                  <input
                    required
                    value={addressForm.postalCode}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, postalCode: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Country</label>
                  <input
                    required
                    value={addressForm.country}
                    onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-ink pt-1">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="accent-accent"
                  />
                  Save this address to my account for faster checkout
                </label>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-2xl border border-line p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <CreditCard className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-bold text-ink">2. Payment Method</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  paymentMethod === 'razorpay'
                    ? 'border-ink bg-canvas ring-1 ring-ink'
                    : 'border-line hover:border-ink'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-ink">Razorpay Secure</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-xs text-muted mt-1">
                  UPI, Credit/Debit Cards, NetBanking (HMAC verified)
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-xl border text-left transition-all ${
                  paymentMethod === 'cod'
                    ? 'border-ink bg-canvas ring-1 ring-ink'
                    : 'border-line hover:border-ink'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-ink">Cash on Delivery</span>
                  <Truck className="w-4 h-4 text-accent" />
                </div>
                <p className="text-xs text-muted mt-1">Pay via cash or UPI upon studio courier arrival</p>
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Delivery Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Gate access code, preferred delivery hours..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
          </div>
        </div>

        {/* Sticky Order Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-line p-6 space-y-5 sticky top-28">
            <h2 className="text-lg font-bold text-ink">Order Summary</h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-[#F4F3EE] border border-line overflow-hidden shrink-0">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{item.name}</p>
                    <p className="text-xs text-muted">Qty: {item.quantity}</p>
                  </div>
                  <span className="text-sm font-bold text-ink">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-4 border-t border-line text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="font-medium text-ink">{formatCurrency(cart.subtotal)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({cart.coupon?.code})</span>
                  <span className="font-semibold">-{formatCurrency(cart.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Express Shipping</span>
                <span className="font-medium text-ink">
                  {cart.shippingAmount === 0 ? 'Free' : formatCurrency(cart.shippingAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Tax (12% GST)</span>
                <span className="font-medium text-ink">{formatCurrency(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-line text-lg font-bold text-ink">
                <span>Total Payable</span>
                <span>{formatCurrency(cart.totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {submitting
                ? 'Creating Order...'
                : paymentMethod === 'razorpay'
                ? `Pay ${formatCurrency(cart.totalAmount)} with Razorpay`
                : `Place Order (${formatCurrency(cart.totalAmount)})`}
            </button>
          </div>
        </div>
      </form>

      <RazorpayTestModal
        open={simModalOpen}
        paymentOrder={activePaymentOrder}
        user={user}
        onAuthorize={handleSimulatedAuthorize}
        onCancelFailure={handleSimulatedFailure}
      />
    </div>
  );
}
