import { useCallback, useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Pagination from '../../components/common/Pagination';
import {
  formatCurrency,
  formatDate,
  PAYMENT_STATUS_STYLES,
} from '../../utils/formatters';

export default function AdminPaymentsPage() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/admin/payments?${params.toString()}`);
      setPayments(res.data?.data || []);
      setPagination(res.data?.pagination || null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  }, [page, statusFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Payment Records</h2>
          <p className="text-sm text-muted">Razorpay order, payment ID, and cryptographic capture audit log.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-xl bg-white border border-line text-sm"
        >
          <option value="">All Statuses</option>
          <option value="captured">Captured</option>
          <option value="created">Created</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-canvas text-xs uppercase text-muted border-b border-line">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Gateway IDs</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-canvas/50">
                  <td className="py-3 px-4">
                    <p className="font-mono text-xs font-bold text-ink">{p.order?.orderNumber}</p>
                    <p className="text-[11px] text-muted">{formatDate(p.createdAt, true)}</p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <p className="font-semibold text-ink">{p.user?.name}</p>
                    <p className="text-muted">{p.user?.email}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-muted">
                    <p>{p.razorpayOrderId || p.provider.toUpperCase()}</p>
                    {p.razorpayPaymentId && <p className="text-ink">{p.razorpayPaymentId}</p>}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
                        PAYMENT_STATUS_STYLES[p.status] || ''
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-ink">
                    {formatCurrency(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
