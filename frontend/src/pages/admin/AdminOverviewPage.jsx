import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Package,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DashboardSkeleton } from '../../components/common/Skeletons';
import {
  formatCurrency,
  formatDate,
  ORDER_STATUS_STYLES,
} from '../../utils/formatters';

export default function AdminOverviewPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setData(res.data?.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading || !data) return <DashboardSkeleton />;

  const { kpis, salesChart, categoryBreakdown, recentOrders, lowStockAlerts } = data;
  const maxRevenue = Math.max(1, ...salesChart.map((d) => d.revenue));
  const maxCatRevenue = Math.max(1, ...categoryBreakdown.map((c) => c.revenue));

  const kpiCards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(kpis.totalRevenue),
      icon: IndianRupee,
      sub: 'Paid & confirmed sales',
    },
    {
      label: 'Total Orders',
      value: kpis.totalOrders,
      icon: ShoppingBag,
      sub: 'All-time platform orders',
    },
    {
      label: 'Total Customers',
      value: kpis.totalCustomers,
      icon: Users,
      sub: 'Registered buyers',
    },
    {
      label: 'Catalog Objects',
      value: kpis.totalProducts,
      icon: Package,
      sub: `${kpis.lowStockCount} low-stock alert(s)`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Analytics Overview</h2>
          <p className="text-sm text-muted">Real-time PostgreSQL revenue, orders, and inventory health.</p>
        </div>
        <Link
          to="/admin/products"
          className="px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent transition-colors"
        >
          Manage Catalog
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-line p-5 flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-ink mt-1.5">{card.value}</p>
                <p className="text-xs text-muted mt-1">{card.sub}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-canvas flex items-center justify-center text-accent">
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 14-Day Sales Bar Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-line p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-ink">14-Day Revenue Trajectory</h3>
              <p className="text-xs text-muted">Daily gross merchandise revenue (₹)</p>
            </div>
          </div>

          <div className="h-56 flex items-end gap-2 pt-4 border-b border-line">
            {salesChart.map((day) => {
              const heightPct = day.revenue > 0 ? Math.max(8, Math.round((day.revenue / maxRevenue) * 100)) : 2;
              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-ink text-white text-[10px] px-2 py-1 rounded whitespace-nowrap pointer-events-none z-10">
                    {day.label}: {formatCurrency(day.revenue)} ({day.orders} ord)
                  </div>
                  <div
                    className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                      day.revenue > 0 ? 'bg-ink group-hover:bg-accent' : 'bg-line/70'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-muted mt-2">
            <span>{salesChart[0]?.label}</span>
            <span>{salesChart[Math.floor(salesChart.length / 2)]?.label}</span>
            <span>{salesChart[salesChart.length - 1]?.label}</span>
          </div>
        </div>

        {/* Category Revenue Breakdown */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-line p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-ink">Revenue by Category</h3>
            <p className="text-xs text-muted">Non-cancelled order share</p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">No order data recorded yet.</p>
          ) : (
            <div className="space-y-4 pt-2">
              {categoryBreakdown.map((cat) => {
                const widthPct = Math.round((cat.revenue / maxCatRevenue) * 100);
                return (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">{cat.name}</span>
                      <span className="font-bold text-ink">{formatCurrency(cat.revenue)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-canvas overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-line p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-ink">Recent Orders</h3>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted border-b border-line">
                <tr>
                  <th className="py-2.5 pr-4">Order</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-canvas/60">
                    <td className="py-3 pr-4">
                      <p className="font-mono text-xs font-bold text-ink">{order.orderNumber}</p>
                      <p className="text-[11px] text-muted">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <p className="font-semibold text-ink">{order.user?.name || 'Customer'}</p>
                      <p className="text-muted">{order.user?.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
                          ORDER_STATUS_STYLES[order.status] || ''
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 text-right font-bold text-ink text-xs">
                      {formatCurrency(order.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-line p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Low Stock Alerts
            </h3>
            <Link to="/admin/inventory" className="text-xs font-semibold text-accent hover:underline">
              Restock →
            </Link>
          </div>
          {lowStockAlerts.length === 0 ? (
            <p className="text-xs text-muted py-6 text-center">
              All products are above low-stock thresholds.
            </p>
          ) : (
            <div className="space-y-3">
              {lowStockAlerts.map((item) => (
                <div
                  key={item.productId}
                  className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink truncate">{item.name}</p>
                    <p className="text-[11px] text-muted">{item.sku}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-200/70 text-amber-950 text-xs font-bold shrink-0">
                    {item.stockQuantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
