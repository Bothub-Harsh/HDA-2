import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Tag } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';
import { formatCurrency } from '../../utils/formatters';

export default function AdminCouponsPage() {
  const toast = useToast();
  const [coupons, setCoupons] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: '10',
    minOrderAmount: '1000',
    maxDiscountAmount: '',
    usageLimit: '100',
    isActive: true,
  });

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/coupons');
      setCoupons(res.data?.data?.coupons || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        code: form.code.toUpperCase(),
        description: form.description || null,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        isActive: form.isActive,
      });
      toast.success('Coupon created');
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const toggleActive = async (coupon) => {
    try {
      await api.put(`/admin/coupons/${coupon.id}`, { isActive: !coupon.isActive });
      toast.success('Coupon status updated');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await api.delete(`/admin/coupons/${id}`);
      toast.info('Coupon deleted');
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink">Discounts &amp; Coupons</h2>
          <p className="text-sm text-muted">Create percentage or flat promotional discount codes.</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent"
        >
          <Plus className="w-4 h-4" />
          New Coupon
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl border border-line p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-canvas border border-line font-mono text-sm font-bold text-ink">
                <Tag className="w-3.5 h-3.5 text-accent" />
                {c.code}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(c)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="text-muted hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-base font-bold text-ink">
              {c.discountType === 'percentage'
                ? `${c.discountValue}% Off`
                : `${formatCurrency(c.discountValue)} Off`}
            </p>
            <p className="text-xs text-muted">{c.description || 'Promotional studio discount'}</p>
            <div className="pt-2 border-t border-line flex justify-between text-[11px] text-muted">
              <span>Min: {formatCurrency(c.minOrderAmount)}</span>
              <span>
                Used: {c.usedCount}
                {c.usageLimit ? ` / ${c.usageLimit}` : ''}
              </span>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Promotional Coupon">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-muted mb-1">Coupon Code *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="WINTER25"
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Type</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Value *</label>
              <input
                type="number"
                required
                min="1"
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">Min Order (₹)</label>
              <input
                type="number"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Max Discount Cap (₹)
              </label>
              <input
                type="number"
                min="1"
                value={form.maxDiscountAmount}
                onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-muted mb-1">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-canvas border border-line text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-line text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent"
            >
              Create Coupon
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
