import { useCallback, useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from '../../utils/formatters';

const STATUS_OPTIONS = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
];

export default function AdminOrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState('confirmed');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [carrier, setCarrier] = useState('');

  const loadOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '12' });
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/admin/orders?${params.toString()}`);
      setOrders(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [page, statusFilter, search, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setTrackingNumber(order.trackingNumber || '');
    setCarrier(order.carrier || '');
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await api.patch(`/admin/orders/${selectedOrder.id}/status`, {
        status: nextStatus,
        trackingNumber: trackingNumber.trim() || null,
        carrier: carrier.trim() || null,
      });
      toast.success('Order updated');
      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Order Fulfillment</h2>
          <p className="text-sm text-muted">Inspect line items, update fulfillment stages, and assign tracking.</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Order number..."
              className="pl-9 pr-3 py-2 rounded-xl bg-white border border-line text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-white border border-line text-sm"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase text-muted border-b border-line">
              <tr>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4">
                    <p className="font-mono text-xs font-bold text-ink">{order.orderNumber}</p>
                    <p className="text-[11px] text-muted">{formatDate(order.createdAt, true)}</p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="font-semibold text-ink">{order.user?.name}</p>
                    <p className="text-muted">{order.user?.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
                        ORDER_STATUS_STYLES[order.status] || ''
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
                        PAYMENT_STATUS_STYLES[order.paymentStatus] || ''
                      }`}
                    >
                      {order.paymentMethod} • {order.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-ink">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openOrderModal(order)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line hover:border-ink text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Manage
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
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderNumber || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-5">
            <div className="bg-canvas p-4 rounded-xl border border-line text-xs space-y-1">
              <p className="font-bold text-ink">Shipping To: {selectedOrder.shippingAddress?.fullName}</p>
              <p className="text-muted">
                {selectedOrder.shippingAddress?.addressLine1}, {selectedOrder.shippingAddress?.city},{' '}
                {selectedOrder.shippingAddress?.state} {selectedOrder.shippingAddress?.postalCode}
              </p>
              <p className="text-muted">Phone: {selectedOrder.shippingAddress?.phone}</p>
            </div>

            <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
              {selectedOrder.items?.map((item) => (
                <div key={item.id} className="p-3 flex justify-between text-xs">
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="font-bold">{formatCurrency(item.totalPrice)}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-3 pt-2 border-t border-line">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Order Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-canvas border border-line text-sm capitalize"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Carrier</label>
                  <input
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    placeholder="BlueDart Express"
                    className="w-full px-3 py-2 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Tracking Number</label>
                  <input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="AWB-123456"
                    className="w-full px-3 py-2 rounded-xl bg-canvas border border-line text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 rounded-xl border border-line text-sm font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent"
                >
                  Update Order
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
