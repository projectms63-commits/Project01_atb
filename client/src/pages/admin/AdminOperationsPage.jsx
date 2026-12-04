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
  'ORDER_PLACED',
  'CONFIRMED',
  'PROCESSING',
  'IN_PRODUCTION',
  'QUALITY_CHECK',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
  'REFUNDED',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState({});
  const [expandedHistory, setExpandedHistory] = useState({});

  const load = () => {
    setLoading(true);
    const params = {};
    if (statusFilter) params.status = statusFilter;
    if (search.trim()) params.search = search.trim();
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    adminAPI
      .getOrders(params)
      .then((r) => setOrders(r.orders || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [statusFilter, startDate, endDate]);

  const getDraft = (ord) =>
    drafts[ord.id] || {
      status: ord.status,
      paymentStatus: ord.paymentStatus,
      dispatchCourier: ord.dispatchCourier || '',
      trackingNumber: ord.trackingNumber || '',
      remarks: '',
    };

  const setDraftField = (ord, field, value) => {
    const cur = getDraft(ord);
    setDrafts((prev) => ({ ...prev, [ord.id]: { ...cur, [field]: value } }));
  };

  const handleSaveOrderUpdate = async (ord) => {
    const d = getDraft(ord);
    try {
      await adminAPI.updateOrderStatus(ord.id, {
        status: d.status,
        paymentStatus: d.paymentStatus,
        dispatchCourier: d.dispatchCourier,
        trackingNumber: d.trackingNumber,
        remarks: d.remarks || undefined,
      });
      showToast(`Order ${ord.orderNumber} updated & customer notified!`, 'success');
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[ord.id];
        return next;
      });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
            Order Management ({orders.length})
          </h1>
          <p className="text-xs text-[#887F8E] mt-0.5">
            Every status change is saved to PostgreSQL OrderStatusHistory and synced live to customer tracking.
          </p>
        </div>
      </div>

      {/* Filter Bar: Search, Status, Date Range */}
      <div className="p-4 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
          placeholder="Search Order #, Customer, Tracking..."
          className="px-3.5 py-2 rounded-xl border border-[#E7D8C5]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-[#E7D8C5] bg-white"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          aria-label="Start date"
          className="px-3 py-2 rounded-xl border border-[#E7D8C5]"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          aria-label="End date"
          className="px-3 py-2 rounded-xl border border-[#E7D8C5]"
        />
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 rounded-full bg-[#332C38] text-[#FFFEFC] font-medium hover:bg-[#9277B7]"
        >
          Apply Filters
        </button>
      </div>

      {loading ? (
        <SilkSpinner />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const d = getDraft(ord);
            return (
              <div key={ord.id} className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F8F3EA]">
                  <div>
                    <p className="font-semibold text-base text-[#9277B7]">{ord.orderNumber}</p>
                    <p className="text-[#887F8E]">
                      {ord.user?.name} ({ord.user?.email} • {ord.user?.phone || 'N/A'}) • {formatDateTime(ord.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className={`px-3 py-1 rounded-full border font-medium ${ORDER_STATUS_STYLES[ord.status] || ''}`}>
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#F8F3EA] border border-[#E7D8C5] font-medium">
                      {ord.paymentMethod.replace(/_/g, ' ')} • {ord.paymentStatus}
                    </span>
                    <span className="font-semibold text-base">{formatINR(ord.totalAmount)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[#332C38]">
                  <div className="space-y-1">
                    <p className="font-semibold text-[#887F8E]">Items ({ord.items?.length})</p>
                    {ord.items?.map((it) => (
                      <div key={it.id} className="p-2 rounded-lg bg-[#F8F3EA]/50">
                        <p className="font-medium">
                          {it.productNameSnapshot} (Size {it.size}) × {it.quantity} — {formatINR(it.lineTotal)}
                        </p>
                        {it.customizationSnapshot && (
                          <p className="text-[11px] text-[#6B4E94]">
                            Custom: {it.customizationSnapshot.threadColors?.primary || it.customizationSnapshot.preferredColors?.join(', ')}{' '}
                            {it.customizationSnapshot.stoneSelection ? `• ${it.customizationSnapshot.stoneSelection}` : ''}
                          </p>
                        )}
                      </div>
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
                    {ord.payments?.[0]?.transactionId && (
                      <p className="mt-1 text-[#887F8E]">
                        Txn ID: <code>{ord.payments[0].transactionId}</code>
                      </p>
                    )}
                  </div>
                </div>

                {/* Admin Status, Remarks & Shipping Update Form */}
                <div className="pt-3 border-t border-[#F8F3EA] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-center">
                  <select
                    value={d.status}
                    onChange={(e) => setDraftField(ord, 'status', e.target.value)}
                    aria-label="Order Status"
                    className="px-3 py-2 rounded-lg border border-[#E7D8C5] bg-white font-medium"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                  <select
                    value={d.paymentStatus}
                    onChange={(e) => setDraftField(ord, 'paymentStatus', e.target.value)}
                    aria-label="Payment Status"
                    className="px-3 py-2 rounded-lg border border-[#E7D8C5] bg-white"
                  >
                    {['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED'].map((ps) => (
                      <option key={ps} value={ps}>Pay: {ps}</option>
                    ))}
                  </select>
                  <input
                    placeholder="Courier (e.g., DTDC Karnataka)"
                    value={d.dispatchCourier}
                    onChange={(e) => setDraftField(ord, 'dispatchCourier', e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#E7D8C5]"
                  />
                  <input
                    placeholder="Tracking Reference #"
                    value={d.trackingNumber}
                    onChange={(e) => setDraftField(ord, 'trackingNumber', e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#E7D8C5]"
                  />
                  <input
                    placeholder="Tracking Remarks (shown to customer)"
                    value={d.remarks}
                    onChange={(e) => setDraftField(ord, 'remarks', e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#E7D8C5]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveOrderUpdate(ord)}
                    className="px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] font-semibold hover:bg-[#7A5DA0]"
                  >
                    Update Order
                  </button>
                </div>

                {/* Expandable Order Status History */}
                {ord.statusHistory?.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHistory((p) => ({ ...p, [ord.id]: !p[ord.id] }))
                      }
                      className="text-[11px] text-[#9277B7] font-medium hover:underline"
                    >
                      {expandedHistory[ord.id]
                        ? 'Hide Status History'
                        : `View Status History (${ord.statusHistory.length} updates)`}
                    </button>
                    {expandedHistory[ord.id] && (
                      <div className="mt-2 space-y-1.5 pl-3 border-l-2 border-[#B9A3D6]">
                        {ord.statusHistory.map((h) => (
                          <div key={h.id} className="text-[11px] text-[#887F8E]">
                            <strong className="text-[#332C38]">
                              {h.previousStatus ? `${h.previousStatus} → ` : ''}
                              {h.newStatus}
                            </strong>{' '}
                            • {h.remarks || 'Updated'} — <em>{h.updatedBy || 'System'}</em> ({formatDateTime(h.createdAt)})
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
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
