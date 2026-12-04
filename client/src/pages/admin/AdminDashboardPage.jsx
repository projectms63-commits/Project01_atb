import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  Users,
  Package,
  Clock,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { adminAPI } from '../../services/api';
import { SilkSpinner } from '../../components/common/HeritageMotifs';
import { formatINR, formatDate, ORDER_STATUS_STYLES } from '../../utils/formatters';

const PIE_COLORS = ['#9277B7', '#B89A65', '#B9A3D6', '#6B4E94', '#332C38', '#C48B9F', '#7FA99B'];

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminAPI.getDashboard(), adminAPI.getAnalytics()])
      .then(([dash, an]) => {
        setData(dash);
        setAnalytics(an.analytics);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) return <SilkSpinner label="Loading studio dashboard..." />;

  const m = data.metrics;
  const kpis = [
    { label: 'Total Revenue', value: formatINR(m.totalRevenue), icon: IndianRupee, tone: 'text-[#9277B7]' },
    { label: 'Total Orders', value: m.totalOrders, icon: ShoppingCart, tone: 'text-[#332C38]' },
    { label: 'Customers', value: m.totalCustomers, icon: Users, tone: 'text-[#B89A65]' },
    { label: 'Catalog Products', value: m.totalProducts, icon: Package, tone: 'text-[#9277B7]' },
    { label: 'Pending Orders', value: m.pendingOrders, icon: Clock, tone: 'text-amber-700' },
    { label: 'Custom Requests', value: m.customDesignRequests, icon: Sparkles, tone: 'text-[#6B4E94]' },
    { label: 'Low-Stock Items', value: m.lowStockCount, icon: AlertTriangle, tone: 'text-rose-600' },
    { label: 'Completed Orders', value: m.completedOrders, icon: CheckCircle2, tone: 'text-emerald-700' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
          Studio Overview
        </h1>
        <p className="text-xs text-[#887F8E] mt-1">
          Live metrics across PostgreSQL transactional records and MongoDB bespoke design requests.
        </p>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#887F8E]">{k.label}</span>
              <k.icon className={`w-4 h-4 ${k.tone}`} />
            </div>
            <p className="mt-2 font-display text-2xl font-semibold text-[#332C38]">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Charts preview */}
      {analytics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
            <h2 className="font-display text-lg font-semibold text-[#332C38] mb-4">
              Monthly Revenue (INR ₹)
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7D8C5" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Area type="monotone" dataKey="revenue" stroke="#9277B7" fill="#B9A3D6" fillOpacity={0.35} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
            <h2 className="font-display text-lg font-semibold text-[#332C38] mb-4">
              Category-Wise Revenue
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categorySales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7D8C5" />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Bar dataKey="revenue" fill="#B89A65" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-[#332C38]">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-[#9277B7] hover:underline">
              Manage All
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[#887F8E] border-b border-[#E7D8C5]">
                <tr>
                  <th className="py-2">Order</th>
                  <th className="py-2">Customer</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F3EA]">
                {data.recentOrders?.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 font-semibold text-[#9277B7]">{o.orderNumber}</td>
                    <td className="py-2.5">{o.user?.name}</td>
                    <td className="py-2.5">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] ${ORDER_STATUS_STYLES[o.status] || ''}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-semibold">{formatINR(o.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-[#332C38]">Low-Stock Alerts</h2>
            <Link to="/admin/inventory" className="text-xs text-[#9277B7] hover:underline">
              Restock
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.lowStockProducts?.length === 0 ? (
              <p className="text-xs text-[#887F8E]">All ready-made products are well stocked.</p>
            ) : (
              data.lowStockProducts?.map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#332C38] truncate">{inv.product?.name}</p>
                    <p className="text-[11px] text-[#887F8E]">SKU: {inv.product?.sku}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white font-semibold shrink-0">
                    {inv.stockQuantity} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI
      .getAnalytics()
      .then((res) => setAnalytics(res.analytics))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !analytics) return <SilkSpinner label="Building Recharts analytics..." />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
        Sales & Order Analytics
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Monthly Revenue */}
        <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
          <h2 className="font-display text-lg font-semibold mb-4">Monthly Revenue (INR ₹)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7D8C5" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="revenue" stroke="#9277B7" fill="#B9A3D6" fillOpacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Daily Orders */}
        <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
          <h2 className="font-display text-lg font-semibold mb-4">Daily Orders (Last 14 Days)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.dailyOrders}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7D8C5" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="orders" stroke="#B89A65" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Category-wise Sales */}
        <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
          <h2 className="font-display text-lg font-semibold mb-4">Category-Wise Sales</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.categorySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7D8C5" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="revenue" fill="#9277B7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Order Status Distribution */}
        <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
          <h2 className="font-display text-lg font-semibold mb-4">Order Status Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.orderStatusDistribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label={({ status, count }) => `${status}: ${count}`}
                >
                  {analytics.orderStatusDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Best-Selling Products */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5]">
          <h2 className="font-display text-lg font-semibold mb-4">Best-Selling Products</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.bestSellingProducts} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7D8C5" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="revenue" fill="#B89A65" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
