import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SilkSpinner } from '../../components/common/HeritageMotifs';
import { formatINR, formatDateTime, ORDER_STATUS_STYLES } from '../../utils/formatters';

export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const load = () =>
    adminAPI
      .getInventory()
      .then((r) => setItems(r.inventory || []))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const handleSave = async (inv) => {
    const qty = drafts[inv.id] ?? inv.stockQuantity;
    try {
      await adminAPI.updateInventory(inv.id, {
        stockQuantity: Number(qty),
        reason: 'Admin manual inventory adjustment',
      });
      showToast(`Stock updated for ${inv.product?.name}`, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <SilkSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
        Inventory & Stock Movements
      </h1>
      <div className="bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F8F3EA] text-[#887F8E] border-b border-[#E7D8C5]">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">SKU</th>
              <th className="p-3.5">Type</th>
              <th className="p-3.5">Current Stock</th>
              <th className="p-3.5">Update Stock</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8F3EA]">
            {items.map((inv) => {
              const isLow = inv.product?.productType === 'READY_MADE' && inv.stockQuantity <= inv.lowStockThreshold;
              return (
                <tr key={inv.id} className={isLow ? 'bg-rose-50/40' : ''}>
                  <td className="p-3.5 font-medium text-[#332C38]">{inv.product?.name}</td>
                  <td className="p-3.5 font-mono">{inv.product?.sku}</td>
                  <td className="p-3.5">{inv.product?.productType}</td>
                  <td className="p-3.5">
                    <span className={`font-semibold ${isLow ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {inv.stockQuantity} {isLow ? '(Low)' : ''}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <input
                      type="number"
                      min="0"
                      value={drafts[inv.id] ?? inv.stockQuantity}
                      onChange={(e) => setDrafts({ ...drafts, [inv.id]: e.target.value })}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-[#E7D8C5]"
                    />
                  </td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => handleSave(inv)}
                      className="px-3.5 py-1.5 rounded-full bg-[#9277B7] text-[#FFFEFC] font-medium hover:bg-[#7A5DA0]"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'IN_PRODUCTION',
  'QUALITY_CHECK',
  'DISPATCHED',
  'DELIVERED',
  'CANCELLED',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [trackingDrafts, setTrackingDrafts] = useState({});

  const load = () => {
    setLoading(true);
    adminAPI
      .getOrders(statusFilter ? { status: statusFilter } : {})
      .then((r) => setOrders(r.orders || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [statusFilter]);

  const handleUpdate = async (orderId, updates) => {
    try {
      await adminAPI.updateOrderStatus(orderId, updates);
      showToast('Order updated & customer notified!', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
          Orders Management ({orders.length})
        </h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-full border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <SilkSpinner />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F8F3EA]">
                <div>
                  <p className="font-semibold text-base text-[#9277B7]">{ord.orderNumber}</p>
                  <p className="text-[#887F8E]">
                    {ord.user?.name} ({ord.user?.email}) • {formatDateTime(ord.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full border font-medium ${ORDER_STATUS_STYLES[ord.status] || ''}`}>
                    {ord.status}
                  </span>
                  <span className="font-semibold text-base">{formatINR(ord.totalAmount)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[#332C38]">
                <div>
                  <p className="font-semibold text-[#887F8E] mb-1">Items ({ord.items?.length})</p>
                  {ord.items?.map((it) => (
                    <p key={it.id}>
                      • {it.productNameSnapshot} (Size {it.size}) × {it.quantity} — {formatINR(it.lineTotal)}
                    </p>
                  ))}
                </div>
                <div>
                  <p className="font-semibold text-[#887F8E] mb-1">Karnataka Delivery Address</p>
                  <p>
                    {ord.addressSnapshot?.fullName}, {ord.addressSnapshot?.houseFlat},{' '}
                    {ord.addressSnapshot?.street}, {ord.addressSnapshot?.area},{' '}
                    {ord.addressSnapshot?.city}, {ord.addressSnapshot?.district}, Karnataka —{' '}
                    <strong>{ord.addressSnapshot?.pincode}</strong>
                  </p>
                  <p className="mt-1 text-[#887F8E]">
                    Payment: {ord.paymentMethod} ({ord.paymentStatus})
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F8F3EA] flex flex-wrap items-center gap-2.5">
                <select
                  defaultValue={ord.status}
                  onChange={(e) => handleUpdate(ord.id, { status: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-[#E7D8C5] bg-white font-medium"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
                <input
                  placeholder="Courier (e.g., DTDC Karnataka)"
                  defaultValue={ord.dispatchCourier || ''}
                  onChange={(e) =>
                    setTrackingDrafts((p) => ({
                      ...p,
                      [ord.id]: { ...(p[ord.id] || {}), dispatchCourier: e.target.value },
                    }))
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#E7D8C5]"
                />
                <input
                  placeholder="Tracking Number"
                  defaultValue={ord.trackingNumber || ''}
                  onChange={(e) =>
                    setTrackingDrafts((p) => ({
                      ...p,
                      [ord.id]: { ...(p[ord.id] || {}), trackingNumber: e.target.value },
                    }))
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#E7D8C5]"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleUpdate(ord.id, {
                      dispatchCourier: trackingDrafts[ord.id]?.dispatchCourier ?? ord.dispatchCourier,
                      trackingNumber: trackingDrafts[ord.id]?.trackingNumber ?? ord.trackingNumber,
                      status: 'DISPATCHED',
                    })
                  }
                  className="px-4 py-1.5 rounded-full bg-[#332C38] text-[#FFFEFC] font-medium hover:bg-[#9277B7]"
                >
                  Save Dispatch
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getPayments().then((r) => setPayments(r.payments || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <SilkSpinner />;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
        Simulated Payments Ledger ({payments.length})
      </h1>
      <div className="bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5] overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F8F3EA] text-[#887F8E] border-b border-[#E7D8C5]">
            <tr>
              <th className="p-3.5">Demo Transaction ID</th>
              <th className="p-3.5">Order</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Method</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Amount</th>
              <th className="p-3.5">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8F3EA]">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-3.5 font-mono text-[11px]">{p.transactionId}</td>
                <td className="p-3.5 font-semibold text-[#9277B7]">{p.order?.orderNumber || '—'}</td>
                <td className="p-3.5">{p.user?.name}</td>
                <td className="p-3.5">{p.method}</td>
                <td className="p-3.5 font-semibold">{p.status}</td>
                <td className="p-3.5 text-right font-semibold">{formatINR(p.amount)}</td>
                <td className="p-3.5 text-[#887F8E]">{formatDateTime(p.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
