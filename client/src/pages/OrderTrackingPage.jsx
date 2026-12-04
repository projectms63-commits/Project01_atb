import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Circle,
  Clock,
  Truck,
  MapPin,
  CreditCard,
  Search,
  RefreshCw,
  ArrowLeft,
  Sparkles,
  AlertCircle,
  Package,
} from 'lucide-react';
import { orderAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SilkSpinner, TempleDivider } from '../components/common/HeritageMotifs';
import {
  formatINR,
  formatDateTime,
  resolveImageUrl,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from '../utils/formatters';

const READY_MADE_STAGES = [
  { key: 'ORDER_PLACED', label: 'Order Placed', desc: 'Your order has been received by ARCHITHA.' },
  { key: 'CONFIRMED', label: 'Confirmed', desc: 'Order verified and confirmed in our Bengaluru studio.' },
  { key: 'PROCESSING', label: 'Processing', desc: 'Bangles selected, inspected, and prepared for packing.' },
  { key: 'PACKED', label: 'Packed', desc: 'Cushioned in ARCHITHA keepsake box for safe Karnataka transit.' },
  { key: 'SHIPPED', label: 'Shipped', desc: 'Handed over to our Karnataka courier partner.' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'Courier partner is on the way to your doorstep.' },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Delivered safely to your Karnataka address.' },
];

const CUSTOM_STAGES = [
  { key: 'ORDER_PLACED', label: 'Order Placed', desc: 'Your bespoke order has been received.' },
  { key: 'CONFIRMED', label: 'Confirmed', desc: 'Design & sizing verified by our Bengaluru studio.' },
  { key: 'PROCESSING', label: 'Processing', desc: 'Mulberry silk threads, kundan & beads allocated.' },
  { key: 'IN_PRODUCTION', label: 'In Production', desc: 'Hand-wrapped & embellished by our Bengaluru artisans.' },
  { key: 'QUALITY_CHECK', label: 'Quality Check', desc: 'Checked for smooth snag-free finish & stone alignment.' },
  { key: 'PACKED', label: 'Packed', desc: 'Cushioned in ARCHITHA keepsake box.' },
  { key: 'SHIPPED', label: 'Shipped', desc: 'Dispatched via Karnataka courier.' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'Out for doorstep delivery in Karnataka.' },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Delivered safely!' },
];

const EXCEPTION_STATUSES = ['CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUNDED'];

function normalizeStatusKey(st) {
  if (st === 'DISPATCHED') return 'SHIPPED';
  if (st === 'PENDING') return 'ORDER_PLACED';
  return st;
}

export default function OrderTrackingPage() {
  const { orderId } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [myOrders, setMyOrders] = useState([]);
  const [lookupInput, setLookupInput] = useState('');
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState('');

  const fetchOrder = useCallback(async (idOrNumber) => {
    if (!idOrNumber) return;
    setLoading(true);
    setError('');
    try {
      const res = await orderAPI.getOrder(idOrNumber);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err.message || 'Could not find that order.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (orderId) {
      fetchOrder(orderId);
    } else {
      orderAPI
        .getMyOrders()
        .then((res) => setMyOrders(res.orders || []))
        .catch(() => {});
    }
  }, [orderId, isAuthenticated, fetchOrder]);

  const handleLookup = (e) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    fetchOrder(lookupInput.trim());
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <Package className="w-12 h-12 text-[#B9A3D6] mx-auto" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-[#332C38]">
          Track Your ARCHITHA Order
        </h1>
        <p className="mt-2 text-sm text-[#887F8E]">
          Sign in to securely track your orders, status updates, and Karnataka delivery progress.
        </p>
        <Link
          to="/login"
          state={{ from: orderId ? `/account/orders/${orderId}` : '/track-order' }}
          className="mt-6 inline-block px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
        >
          Sign In to Track Order
        </Link>
      </div>
    );
  }

  const isCustomWorkflow =
    order &&
    (order.hasCustomItems ||
      Boolean(order.customRequestMongoId) ||
      order.items?.some((i) => i.productType !== 'READY_MADE' || Boolean(i.customConfigMongoId)) ||
      order.statusHistory?.some((h) => ['IN_PRODUCTION', 'QUALITY_CHECK'].includes(h.newStatus)));

  const stages = isCustomWorkflow ? CUSTOM_STAGES : READY_MADE_STAGES;
  const normalizedCurrent = order ? normalizeStatusKey(order.status) : '';
  const isException = order && EXCEPTION_STATUSES.includes(order.status);

  // Build lookup map of status -> most recent OrderStatusHistory record
  const historyByStatus = {};
  if (order?.statusHistory) {
    for (const h of order.statusHistory) {
      historyByStatus[normalizeStatusKey(h.newStatus)] = h;
    }
  }

  let currentIdx = stages.findIndex((s) => s.key === normalizedCurrent);
  if (isException && order?.statusHistory?.length) {
    // Highlight stages reached prior to cancellation/return
    for (let i = stages.length - 1; i >= 0; i--) {
      if (historyByStatus[stages[i].key]) {
        currentIdx = i;
        break;
      }
    }
  }

  return (
    <div className="bg-[#FFFEFC] min-h-screen pb-20">
      <div className="silk-weave-bg border-b border-[#E7D8C5] py-10">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <TempleDivider label="Live Order Tracking" />
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
            {order ? `Tracking ${order.orderNumber}` : 'Track Your ARCHITHA Order'}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-[#887F8E]">
            Real-time status updates synced directly from our Bengaluru studio & Karnataka dispatch desk.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Search by Order Number bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9277B7] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to My Orders
          </Link>

          <form onSubmit={handleLookup} className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-[#887F8E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Enter Order Number (e.g., ARC-2026-...)"
                className="w-full pl-9 pr-3 py-2 rounded-full border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#332C38] text-[#FFFEFC] text-xs font-medium hover:bg-[#9277B7]"
            >
              Track
            </button>
            {order && (
              <button
                type="button"
                onClick={() => fetchOrder(order.id)}
                title="Refresh latest status"
                className="p-2 rounded-full border border-[#E7D8C5] text-[#332C38] hover:border-[#9277B7]"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>

        {loading && <SilkSpinner label="Fetching live order timeline..." />}

        {error && (
          <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick Order Picker when visiting /track-order without an orderId */}
        {!order && !loading && myOrders.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#332C38]">
              Select One of Your Orders to Track
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {myOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => navigate(`/account/orders/${o.id}`)}
                  className="text-left p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] hover:border-[#9277B7] transition-all flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-[#9277B7]">{o.orderNumber}</p>
                    <p className="text-xs text-[#887F8E] mt-0.5">
                      {formatDateTime(o.createdAt)} • {o.items?.length} item(s) • {formatINR(o.totalAmount)}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full border text-[11px] font-medium shrink-0 ${
                      ORDER_STATUS_STYLES[o.status] || ''
                    }`}
                  >
                    {ORDER_STATUS_LABELS[o.status] || o.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Order Full Tracking Dashboard */}
        {order && !loading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Visual Animated Timeline */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 sm:p-7 rounded-3xl bg-[#FFFEFC] border border-[#E7D8C5]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-[#F8F3EA]">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#887F8E]">
                      {isCustomWorkflow ? 'Artisanal Custom / Made-to-Order Flow' : 'Ready-Made Fulfillment Flow'}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#332C38] mt-0.5">
                      {ORDER_STATUS_LABELS[order.status] || order.status}
                    </h2>
                  </div>
                  <span
                    className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold ${
                      ORDER_STATUS_STYLES[order.status] || ''
                    }`}
                  >
                    {ORDER_STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>

                {isException && (
                  <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                    <strong>Order Status Notice:</strong> This order is currently marked{' '}
                    <strong>{ORDER_STATUS_LABELS[order.status] || order.status}</strong>. See the status log below for remarks and timestamps.
                  </div>
                )}

                {/* Vertical Visual Timeline */}
                <ol className="mt-7 relative space-y-6">
                  {stages.map((stage, idx) => {
                    const completed = idx < currentIdx || (idx === currentIdx && !isException);
                    const isCurrent = idx === currentIdx && !isException;
                    const hist = historyByStatus[stage.key];

                    return (
                      <motion.li
                        key={stage.key}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.06, duration: 0.35 }}
                        className="relative flex items-start gap-4"
                      >
                        {/* Vertical connector line */}
                        {idx < stages.length - 1 && (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[13px] top-7 bottom-[-24px] w-0.5 ${
                              idx < currentIdx ? 'bg-[#9277B7]' : 'bg-[#E7D8C5]'
                            }`}
                          />
                        )}

                        {/* Node icon */}
                        <div className="relative z-10 mt-0.5 shrink-0">
                          {completed ? (
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center ${
                                isCurrent
                                  ? 'bg-[#9277B7] text-[#FFFEFC] ring-4 ring-[#B9A3D6]/35'
                                  : 'bg-emerald-600 text-white'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                          ) : (
                            <span className="w-7 h-7 rounded-full bg-[#F8F3EA] border-2 border-[#E7D8C5] flex items-center justify-center text-[#887F8E]">
                              <Circle className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        {/* Stage Details */}
                        <div className="flex-1 min-w-0 pb-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={`text-sm font-semibold ${
                                completed ? 'text-[#332C38]' : 'text-[#887F8E]'
                              }`}
                            >
                              {stage.label}
                              {isCurrent && (
                                <span className="ml-2 px-2 py-0.5 rounded-full bg-[#EFEAF7] text-[#6B4E94] text-[10px] font-semibold">
                                  Current Stage
                                </span>
                              )}
                            </p>
                            {hist?.createdAt && (
                              <span className="text-[11px] text-[#887F8E] inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDateTime(hist.createdAt)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#887F8E] mt-0.5">{stage.desc}</p>
                          {hist?.remarks && (
                            <p className="mt-1.5 text-xs text-[#6B4E94] bg-[#EFEAF7]/60 px-3 py-1.5 rounded-lg border border-[#B9A3D6]/40">
                              {hist.remarks}
                            </p>
                          )}
                        </div>
                      </motion.li>
                    );
                  })}
                </ol>
              </div>

              {/* Complete Status Update Log */}
              {order.statusHistory?.length > 0 && (
                <div className="p-6 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5] space-y-3">
                  <h3 className="font-display text-lg font-semibold text-[#332C38]">
                    Status Update History ({order.statusHistory.length})
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    {[...order.statusHistory].reverse().map((h) => (
                      <div
                        key={h.id}
                        className="p-3 rounded-xl bg-[#FFFEFC] border border-[#E7D8C5] flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <div>
                          <span className="font-semibold text-[#9277B7]">
                            {ORDER_STATUS_LABELS[h.newStatus] || h.newStatus}
                          </span>
                          {h.remarks && <p className="text-[#332C38] mt-0.5">{h.remarks}</p>}
                        </div>
                        <span className="text-[11px] text-[#887F8E] shrink-0">
                          {formatDateTime(h.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Shipping, Payment & Items */}
            <aside className="lg:col-span-5 space-y-5">
              {/* Courier & Dispatch Info */}
              <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-2.5 text-xs">
                <h3 className="font-display text-base font-semibold text-[#332C38] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#9277B7]" /> Shipping Information
                </h3>
                <p className="text-[#887F8E]">{order.estimatedDelivery}</p>
                {order.dispatchCourier || order.trackingNumber ? (
                  <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 space-y-1">
                    <p>
                      <strong>Courier:</strong> {order.dispatchCourier || 'Karnataka Express Courier'}
                    </p>
                    <p>
                      <strong>Tracking Ref:</strong> <code>{order.trackingNumber || 'Pending'}</code>
                    </p>
                  </div>
                ) : (
                  <p className="text-[#887F8E] italic">
                    Courier tracking reference will appear here once packed and dispatched from Bengaluru.
                  </p>
                )}
              </div>

              {/* Delivery Address */}
              <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-1.5 text-xs">
                <h3 className="font-display text-base font-semibold text-[#332C38] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#9277B7]" /> Karnataka Delivery Address
                </h3>
                <p className="font-semibold text-[#332C38]">{order.addressSnapshot?.fullName}</p>
                <p className="text-[#887F8E]">
                  {order.addressSnapshot?.houseFlat}, {order.addressSnapshot?.street},{' '}
                  {order.addressSnapshot?.area}
                </p>
                <p className="text-[#332C38] font-medium">
                  {order.addressSnapshot?.city}, {order.addressSnapshot?.district}, Karnataka —{' '}
                  {order.addressSnapshot?.pincode}
                </p>
                <p className="text-[#887F8E]">Phone: {order.addressSnapshot?.phone}</p>
              </div>

              {/* Payment Summary */}
              <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-2 text-xs">
                <h3 className="font-display text-base font-semibold text-[#332C38] flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#9277B7]" /> Payment Summary
                </h3>
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Method</span>
                  <span className="font-medium">{order.paymentMethod.replace(/_/g, ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Payment Status</span>
                  <span
                    className={`font-semibold ${
                      order.paymentStatus === 'PAID' ? 'text-emerald-700' : 'text-amber-800'
                    }`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
                {order.payments?.[0]?.transactionId && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#887F8E]">Demo Txn ID</span>
                    <code className="text-[11px]">{order.payments[0].transactionId}</code>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#F8F3EA] font-semibold text-sm text-[#332C38]">
                  <span>Order Total</span>
                  <span className="text-[#9277B7]">{formatINR(order.totalAmount)}</span>
                </div>
              </div>

              {/* Items */}
              <div className="p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-3 text-xs">
                <h3 className="font-display text-base font-semibold text-[#332C38]">
                  Items ({order.items?.length || 0})
                </h3>
                {order.items?.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5">
                      <img
                        src={resolveImageUrl(item.imageSnapshot)}
                        alt={item.productNameSnapshot}
                        className="w-12 h-12 rounded-lg object-cover border border-[#E7D8C5]"
                      />
                      <div>
                        <p className="font-medium text-[#332C38]">{item.productNameSnapshot}</p>
                        <p className="text-[#887F8E]">
                          Size {item.size} × {item.quantity}
                        </p>
                        {item.customizationSnapshot && (
                          <p className="text-[11px] text-[#6B4E94] inline-flex items-center gap-1 mt-0.5">
                            <Sparkles className="w-3 h-3" /> Customised
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="font-semibold shrink-0">{formatINR(item.lineTotal)}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
