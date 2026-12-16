import { useCallback, useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminCustomersPage() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [detailCustomer, setDetailCustomer] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get(
        `/admin/customers?page=${page}&limit=15&search=${encodeURIComponent(search)}`
      );
      setCustomers(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [page, search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const inspectCustomer = async (id) => {
    try {
      const res = await api.get(`/admin/customers/${id}`);
      setDetailCustomer(res.data?.data?.customer);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const toggleActive = async (cust) => {
    try {
      await api.patch(`/admin/customers/${cust.id}/status`, { isActive: !cust.isActive });
      toast.success(`Customer ${cust.isActive ? 'suspended' : 'reactivated'}`);
      await load();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Customers</h2>
          <p className="text-sm text-muted">Inspect buyer profiles, order history, and account access.</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or email..."
            className="pl-9 pr-3 py-2 rounded-xl bg-white border border-line text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase text-muted border-b border-line">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Lifetime Spend</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-ink">{c.name}</p>
                    <p className="text-xs text-muted">{c.email}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">{c.orderCount}</td>
                  <td className="py-3 px-4 font-bold text-ink">{formatCurrency(c.totalSpent)}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        c.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => inspectCustomer(c.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line hover:border-ink text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination pagination={pagination} onPageChange={setPage} />

      <Modal
        open={Boolean(detailCustomer)}
        onClose={() => setDetailCustomer(null)}
        title={detailCustomer?.name || 'Customer Details'}
        maxWidth="max-w-2xl"
      >
        {detailCustomer && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-4 bg-canvas p-4 rounded-xl border border-line text-xs">
              <div>
                <p className="text-muted">Email</p>
                <p className="font-semibold text-ink">{detailCustomer.email}</p>
              </div>
              <div>
                <p className="text-muted">Phone</p>
                <p className="font-semibold text-ink">{detailCustomer.phone || '—'}</p>
              </div>
              <div>
                <p className="text-muted">Joined</p>
                <p className="font-semibold text-ink">{formatDate(detailCustomer.createdAt)}</p>
              </div>
              <div>
                <p className="text-muted">Verified Email</p>
                <p className="font-semibold text-ink">
                  {detailCustomer.isEmailVerified ? 'Yes' : 'Pending'}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-muted mb-2">
                Saved Addresses ({detailCustomer.addresses?.length || 0})
              </h4>
              <div className="space-y-2">
                {(detailCustomer.addresses || []).map((a) => (
                  <div key={a.id} className="p-3 rounded-xl border border-line text-xs">
                    <span className="font-bold text-accent">{a.label}: </span>
                    {a.addressLine1}, {a.city}, {a.state} {a.postalCode}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-muted mb-2">
                Orders ({detailCustomer.orders?.length || 0})
              </h4>
              <div className="space-y-2">
                {(detailCustomer.orders || []).map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-xl border border-line flex justify-between text-xs"
                  >
                    <span className="font-mono font-bold">{o.orderNumber}</span>
                    <span className="capitalize">{o.status}</span>
                    <span className="font-bold">{formatCurrency(o.totalAmount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
