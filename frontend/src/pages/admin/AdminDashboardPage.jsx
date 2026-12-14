import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Package,
  Boxes,
  AlertTriangle,
  XCircle,
  Clock,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import api from '../../lib/api';

function MiniBarChart({ title, data, emptyText = 'No sales recorded in this period yet' }) {
  const maxVal = Math.max(...(data || []).map((d) => d.revenue || 0), 1);
  return (
    <div className="card p-5">
      <h3 className="mb-4 text-sm font-bold text-gray-900">{title}</h3>
      {!data || data.length === 0 ? (
        <div className="flex h-40 items-center justify-center text-xs text-gray-400">
          {emptyText}
        </div>
      ) : (
        <div className="flex h-40 items-end gap-2 overflow-x-auto pt-4">
          {data.map((item) => {
            const pct = Math.max(8, Math.round(((item.revenue || 0) / maxVal) * 100));
            return (
              <div key={item._id} className="flex min-w-[38px] flex-1 flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-orange-700">₹{Math.round(item.revenue)}</span>
                <div className="flex h-24 w-full items-end rounded-lg bg-orange-50 p-0.5">
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full rounded-md bg-gradient-to-t from-orange-600 to-saffron-400 transition-all"
                  />
                </div>
                <span className="truncate text-[10px] text-gray-500">{item._id.slice(-5)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card p-8 text-sm text-gray-500">Loading store analytics...</div>;
  if (!data) return <div className="card p-8 text-sm text-red-600">Unable to load dashboard analytics.</div>;

  const { cards, charts, bestSellingProducts, recentOrders, recentCustomers } = data;

  const metrics = [
    { label: 'Total Revenue', value: `₹${cards.totalRevenue}`, icon: IndianRupee, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Orders', value: cards.totalOrders, icon: ShoppingBag, tone: 'text-orange-600 bg-orange-50' },
    { label: 'Total Customers', value: cards.totalCustomers, icon: Users, tone: 'text-blue-600 bg-blue-50' },
    { label: 'Total Products', value: cards.totalProducts, icon: Package, tone: 'text-purple-600 bg-purple-50' },
    { label: 'Available Stock', value: cards.totalAvailableStock, icon: Boxes, tone: 'text-teal-600 bg-teal-50' },
    { label: 'Low Stock SKUs', value: cards.lowStockProducts, icon: AlertTriangle, tone: 'text-amber-600 bg-amber-50' },
    { label: 'Out of Stock', value: cards.outOfStockProducts, icon: XCircle, tone: 'text-red-600 bg-red-50' },
    { label: 'Pending Orders', value: cards.pendingOrders, icon: Clock, tone: 'text-orange-600 bg-orange-50' },
    { label: 'Delivered Orders', value: cards.deliveredOrders, icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Cancelled Orders', value: cards.cancelledOrders, icon: Ban, tone: 'text-gray-600 bg-gray-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Admin Store Overview</h1>
          <p className="text-xs text-gray-500">Real-time Cotton Wicks Store metrics connected to MongoDB</p>
        </div>
        <Link to="/admin/products/add" className="btn-primary !py-2 text-xs">
          + Add Cotton Wick Product
        </Link>
      </div>

      {/* 10 Analytics Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {metrics.map((m) => (
          <div key={m.label} className="card p-4">
            <div className={`mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl ${m.tone}`}>
              <m.icon className="h-4 w-4" />
            </div>
            <p className="text-xl font-extrabold text-gray-900">{m.value}</p>
            <p className="text-xs font-medium text-gray-500">{m.label}</p>
          </div>
        ))}
      </div>

      {/* 4 Revenue Charts */}
      <div className="grid gap-5 md:grid-cols-2">
        <MiniBarChart title="Daily Sales (Last 14 Days)" data={charts.dailySales} />
        <MiniBarChart title="Weekly Sales Trend" data={charts.weeklySales} />
        <MiniBarChart title="Monthly Revenue" data={charts.monthlyRevenue} />
        <MiniBarChart title="Yearly Revenue" data={charts.yearlyRevenue} />
      </div>

      {/* Best Selling + Recent Orders + Recent Customers */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 text-base font-bold text-gray-900">Best-Selling Cotton Wicks</h3>
          <div className="divide-y divide-gray-100 text-xs">
            {bestSellingProducts.map((p) => (
              <div key={p._id} className="flex items-center justify-between py-2.5">
                <div className="min-w-0 pr-3">
                  <p className="truncate font-bold text-gray-900">{p.name}</p>
                  <p className="text-gray-500">{p.sku} • ₹{p.sellingPrice}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-orange-50 px-2.5 py-1 font-bold text-orange-700">
                  {p.soldCount} sold
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-base font-bold text-gray-900">Recent Customer Registrations</h3>
          <div className="divide-y divide-gray-100 text-xs">
            {recentCustomers.map((c) => (
              <div key={c._id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-bold text-gray-900">{c.name}</p>
                  <p className="text-gray-500">{c.email}</p>
                </div>
                <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-gray-600">
                  {c.authProvider}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-900">Recent Orders</h3>
          <Link to="/admin/orders" className="text-xs font-bold text-orange-600 hover:underline">
            Manage All Orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-gray-500">
                <th className="py-2 pr-3">Order #</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Payment</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentOrders.map((o) => (
                <tr key={o._id}>
                  <td className="py-2.5 pr-3 font-bold text-gray-900">{o.orderNumber}</td>
                  <td className="py-2.5 pr-3">{o.customerDetails.fullName}</td>
                  <td className="py-2.5 pr-3">{o.paymentMethod} ({o.paymentStatus})</td>
                  <td className="py-2.5 pr-3">
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 font-semibold text-orange-700">
                      {o.orderStatus}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-bold">₹{o.pricing.grandTotal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
