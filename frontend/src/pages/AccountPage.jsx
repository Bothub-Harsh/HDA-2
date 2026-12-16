import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  User,
  MapPin,
  Package,
  Heart,
  KeyRound,
  Plus,
  Trash2,
  CheckCircle2,
  Camera,
  ShoppingBag,
  ArrowLeft,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STYLES,
} from '../utils/formatters';
import EmptyState from '../components/common/EmptyState';

function ProfileTab() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/users/profile', { name, phone });
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const uploadRes = await api.post('/uploads/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await api.put('/users/profile', { avatarKey: uploadRes.data.data.file.key });
      await refreshUser();
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await api.put('/users/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password changed successfully');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      const res = await api.post('/auth/resend-verification');
      if (res.data?.data?.devVerificationToken) {
        toast.info(`Dev token: ${res.data.data.devVerificationToken}`);
      } else {
        toast.success('Verification email sent');
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-line p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-line">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-full bg-ink text-white flex items-center justify-center text-xl font-bold overflow-hidden">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0).toUpperCase()
              )}
              <label
                className="absolute inset-0 bg-ink/50 opacity-0 hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
                title="Upload avatar"
              >
                <Camera className="w-4 h-4 text-white" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink">{user?.name}</h2>
              <p className="text-sm text-muted">{user?.email}</p>
              {uploadingAvatar && <p className="text-xs text-accent">Uploading photo...</p>}
            </div>
          </div>

          <div>
            {user?.isEmailVerified ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified Email
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendVerification}
                className="px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100"
              >
                Verify Email Now
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Password Update */}
      <div className="bg-white rounded-2xl border border-line p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-accent" />
          <h3 className="text-base font-bold text-ink">Change Password</h3>
        </div>
        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={savingPwd}
              className="px-6 py-2.5 rounded-xl border border-ink text-ink text-sm font-semibold hover:bg-ink hover:text-white transition-colors"
            >
              {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddressesTab() {
  const toast = useToast();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false,
  });

  const loadAddresses = useCallback(async () => {
    try {
      const res = await api.get('/users/addresses');
      setAddresses(res.data?.data?.addresses || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/addresses', form);
      toast.success('Address saved');
      setAdding(false);
      setForm({
        label: 'Home',
        fullName: '',
        phone: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false,
      });
      await loadAddresses();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/users/addresses/${id}`);
      toast.info('Address deleted');
      await loadAddresses();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await api.patch(`/users/addresses/${id}/default`);
      toast.success('Default address updated');
      await loadAddresses();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-ink">Saved Addresses</h2>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent transition-colors"
        >
          <Plus className="w-4 h-4" />
          {adding ? 'Cancel' : 'Add Address'}
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-line p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <input
            required
            placeholder="Label (Home / Office)"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
          />
          <input
            required
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
          />
          <input
            required
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
          />
          <input
            required
            placeholder="Postal Code"
            value={form.postalCode}
            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
          />
          <input
            required
            placeholder="Address Line 1"
            value={form.addressLine1}
            onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
          />
          <input
            required
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
          />
          <input
            required
            placeholder="State"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm"
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent"
            >
              Save Address
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-40 rounded-2xl bg-white border border-line skeleton-shimmer" />
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses"
          description="Save your primary shipping addresses for seamless one-click checkout."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div key={addr.id} className="bg-white rounded-2xl border border-line p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-accent">
                  {addr.label}
                </span>
                {addr.isDefault ? (
                  <span className="px-2 py-0.5 rounded bg-ink text-white text-[10px] font-semibold">
                    Default
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr.id)}
                    className="text-xs font-medium text-muted hover:text-ink"
                  >
                    Set as default
                  </button>
                )}
              </div>
              <p className="font-semibold text-ink">{addr.fullName}</p>
              <p className="text-xs text-muted leading-relaxed">
                {addr.addressLine1}
                {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                <br />
                {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
              </p>
              <p className="text-xs text-muted">{addr.phone}</p>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleDelete(addr.id)}
                  className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders')
      .then((res) => setOrders(res.data?.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-56 rounded-2xl bg-white border border-line skeleton-shimmer" />;
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No orders yet"
        description="Once you place an order, you can track shipping status and invoices here."
        actionLabel="Start Shopping"
        actionTo="/products"
      />
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-ink">Order History</h2>
      {orders.map((order) => (
        <Link
          key={order.id}
          to={`/account/orders/${order.id}`}
          className="block bg-white rounded-2xl border border-line p-5 hover:border-ink transition-all"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
            <div>
              <p className="font-mono text-sm font-bold text-ink">{order.orderNumber}</p>
              <p className="text-xs text-muted">{formatDate(order.createdAt, true)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${
                  ORDER_STATUS_STYLES[order.status] || ''
                }`}
              >
                {order.status}
              </span>
              <span className="text-sm font-bold text-ink">
                {formatCurrency(order.totalAmount)}
              </span>
            </div>
          </div>
          <div className="pt-3 flex items-center justify-between text-xs text-muted">
            <span>
              {order.items?.length || 0} item(s) • Payment: {order.paymentStatus}
            </span>
            <span className="font-semibold text-accent">View Details &amp; Track →</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

const TRACKER_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

function OrderDetailTab() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data?.data?.order);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.post(`/orders/${id}/cancel`);
      toast.success('Order cancelled and inventory restored');
      await loadOrder();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <div className="h-64 rounded-2xl bg-white border border-line skeleton-shimmer" />;
  if (!order) return <p className="text-sm text-muted">Order not found.</p>;

  const activeStepIdx = TRACKER_STEPS.indexOf(order.status);

  return (
    <div className="space-y-6">
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Orders
      </Link>

      <div className="bg-white rounded-2xl border border-line p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-lg font-bold text-ink">{order.orderNumber}</p>
            <p className="text-xs text-muted">Placed {formatDate(order.createdAt, true)}</p>
          </div>
          {['pending', 'confirmed'].includes(order.status) && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>

        {/* Order Status Tracker */}
        {!['cancelled', 'refunded'].includes(order.status) ? (
          <div className="py-4">
            <div className="grid grid-cols-5 gap-2">
              {TRACKER_STEPS.map((step, idx) => {
                const reached = idx <= activeStepIdx;
                return (
                  <div key={step} className="text-center">
                    <div
                      className={`h-2 rounded-full mb-2 ${
                        reached ? 'bg-accent' : 'bg-line'
                      }`}
                    />
                    <span
                      className={`text-[11px] font-semibold capitalize ${
                        reached ? 'text-ink' : 'text-muted'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
            {order.trackingNumber && (
              <p className="text-xs text-muted mt-4 bg-canvas px-3.5 py-2 rounded-xl border border-line">
                Tracking: <span className="font-mono font-semibold text-ink">{order.trackingNumber}</span>{' '}
                {order.carrier ? `(${order.carrier})` : ''}
              </p>
            )}
          </div>
        ) : (
          <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 capitalize">
            Order Status: {order.status} (Payment: {order.paymentStatus})
          </div>
        )}

        <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
          {order.items?.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-12 h-12 rounded-lg object-cover border border-line"
                  />
                )}
                <div>
                  <p className="text-sm font-semibold text-ink">{item.productName}</p>
                  <p className="text-xs text-muted">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-ink">{formatCurrency(item.totalPrice)}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2">
          <div className="bg-canvas p-4 rounded-xl border border-line">
            <p className="text-xs font-bold uppercase text-muted mb-1">Shipping Address</p>
            <p className="font-semibold text-ink">{order.shippingAddress?.fullName}</p>
            <p className="text-xs text-muted mt-0.5">
              {order.shippingAddress?.addressLine1}, {order.shippingAddress?.city},{' '}
              {order.shippingAddress?.state} {order.shippingAddress?.postalCode}
            </p>
          </div>
          <div className="bg-canvas p-4 rounded-xl border border-line space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted">Shipping</span>
              <span>{order.shippingAmount === 0 ? 'Free' : formatCurrency(order.shippingAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Tax</span>
              <span>{formatCurrency(order.taxAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm text-ink pt-1.5 border-t border-line">
              <span>Total</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WishlistTab() {
  const { items, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Your wishlist is empty"
        description="Save architectural objects and audio gear you want to revisit later."
        actionLabel="Explore Catalog"
        actionTo="/products"
      />
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-ink">Saved Wishlist ({items.length})</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map((product) => (
          <div
            key={product.id}
            className="bg-white rounded-2xl border border-line p-4 flex gap-4 items-center"
          >
            <img
              src={product.primaryImage}
              alt={product.name}
              onClick={() => navigate(`/products/${product.slug}`)}
              className="w-20 h-20 rounded-xl object-cover bg-[#F4F3EE] cursor-pointer border border-line shrink-0"
            />
            <div className="flex-1 min-w-0">
              <Link
                to={`/products/${product.slug}`}
                className="text-sm font-bold text-ink hover:text-accent line-clamp-1"
              >
                {product.name}
              </Link>
              <p className="text-sm font-semibold text-ink mt-0.5">
                {formatCurrency(product.price)}
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  type="button"
                  disabled={!product.inStock}
                  onClick={async () => {
                    try {
                      await addToCart(product, 1);
                      toast.success('Moved to bag');
                    } catch (err) {
                      toast.error(extractErrorMessage(err));
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-accent disabled:bg-stone-300"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Add to Bag
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="text-xs text-muted hover:text-rose-600 px-2 py-1"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AccountPage() {
  const navItems = [
    { label: 'Profile & Security', to: '/account', icon: User, end: true },
    { label: 'Orders & Tracking', to: '/account/orders', icon: Package },
    { label: 'Saved Addresses', to: '/account/addresses', icon: MapPin },
    { label: 'Wishlist', to: '/account/wishlist', icon: Heart },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">
          Personal Studio
        </p>
        <h1 className="text-3xl font-bold text-ink mt-1">My Account</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3">
          <nav className="bg-white rounded-2xl border border-line p-2.5 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      isActive ? 'bg-ink text-white' : 'text-ink hover:bg-canvas'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9">
          <Routes>
            <Route index element={<ProfileTab />} />
            <Route path="orders" element={<OrdersTab />} />
            <Route path="orders/:id" element={<OrderDetailTab />} />
            <Route path="addresses" element={<AddressesTab />} />
            <Route path="wishlist" element={<WishlistTab />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
