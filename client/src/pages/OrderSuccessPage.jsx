import { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  MapPin,
  CreditCard,
  Truck,
  Sparkles,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import { orderAPI } from '../services/api';
import { SilkSpinner, TempleDivider, FloatingJasmine } from '../components/common/HeritageMotifs';
import { formatINR, formatDateTime, resolveImageUrl, ORDER_STATUS_LABELS } from '../utils/formatters';

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [payment, setPayment] = useState(location.state?.payment || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!order && orderId) {
      setLoading(true);
      orderAPI
        .getOrder(orderId)
        .then((res) => {
          setOrder(res.order);
          setPayment(res.order?.payments?.[0] || null);
        })
        .catch((err) => setError(err.message || 'Order not found.'))
        .finally(() => setLoading(false));
    }
  }, [order, orderId]);

  if (loading) return <SilkSpinner label="Loading your order confirmation..." />;

  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-[#332C38]">Order Not Available</h1>
        <p className="mt-2 text-sm text-[#887F8E]">{error || 'Unable to load order details.'}</p>
        <Link
          to="/account/orders"
          className="mt-6 inline-block px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
        >
          View My Orders
        </Link>
      </div>
    );
  }

  const addr = order.addressSnapshot || {};
  const txId = payment?.transactionId || order.payments?.[0]?.transactionId;

  return (
    <div className="relative bg-[#FFFEFC] min-h-screen py-12 sm:py-16 overflow-hidden">
      <FloatingJasmine className="hidden md:block absolute top-14 left-10 w-16 h-16" />
      <FloatingJasmine className="hidden md:block absolute bottom-20 right-10 w-14 h-14" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="bg-[#FFFEFC] rounded-3xl border border-[#E7D8C5] p-6 sm:p-10 shadow-xs space-y-8"
        >
          {/* Celebration Header */}
          <div className="text-center">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16 }}
              className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto"
            >
              <CheckCircle2 className="w-9 h-9 text-emerald-600" />
            </motion.div>
            <TempleDivider label="Order Confirmed • Karnataka Delivery" className="mt-5" />
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
              Your order has been placed successfully!
            </h1>
            <p className="mt-2 text-sm text-[#887F8E]">
              Thank you for supporting handcrafted South Indian silk thread bangle artistry in Bengaluru.
            </p>
          </div>

          {/* Key Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-[#F8F3EA] border border-[#E7D8C5] text-xs">
            <div>
              <span className="text-[#887F8E] block">Order Number</span>
              <strong className="text-sm text-[#9277B7]">{order.orderNumber}</strong>
            </div>
            <div>
              <span className="text-[#887F8E] block">Order Date</span>
              <strong className="text-[#332C38]">{formatDateTime(order.createdAt)}</strong>
            </div>
            <div>
              <span className="text-[#887F8E] block">Order Status</span>
              <strong className="text-[#332C38]">
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </strong>
            </div>
            <div>
              <span className="text-[#887F8E] block">Total Amount</span>
              <strong className="text-sm text-[#332C38]">{formatINR(order.totalAmount)}</strong>
            </div>
          </div>

          {/* Items Purchased */}
          <div className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#332C38] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#9277B7]" /> Items Purchased ({order.items?.length || 0})
            </h2>
            <div className="divide-y divide-[#F8F3EA] border border-[#E7D8C5] rounded-2xl overflow-hidden">
              {order.items?.map((item) => (
                <div key={item.id} className="p-4 bg-[#FFFEFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={resolveImageUrl(item.imageSnapshot)}
                      alt={item.productNameSnapshot}
                      className="w-16 h-16 rounded-xl object-cover border border-[#E7D8C5] shrink-0"
                    />
                    <div className="text-xs space-y-1">
                      <p className="font-display text-sm sm:text-base font-semibold text-[#332C38]">
                        {item.productNameSnapshot}
                      </p>
                      <p className="text-[#887F8E]">
                        Size <strong>{item.size}</strong> • Qty <strong>{item.quantity}</strong> • SKU {item.skuSnapshot}
                      </p>
                      {item.customizationSnapshot && (
                        <div className="mt-1 inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFEAF7] text-[#6B4E94] text-[11px]">
                          <Sparkles className="w-3 h-3" />
                          <span>
                            Customised:{' '}
                            {item.customizationSnapshot.threadColors?.primary ||
                              item.customizationSnapshot.preferredColors?.join(', ')}
                            {item.customizationSnapshot.stoneSelection
                              ? ` • ${item.customizationSnapshot.stoneSelection}`
                              : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="font-semibold text-sm text-[#332C38] shrink-0">
                    {formatINR(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery, Payment & Totals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="p-5 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5] space-y-2">
              <h3 className="font-display text-base font-semibold text-[#332C38] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#9277B7]" /> Delivery Address
              </h3>
              <p className="font-semibold text-[#332C38]">{addr.fullName}</p>
              <p className="text-[#887F8E]">
                {addr.houseFlat}, {addr.street}, {addr.area}
                {addr.landmark ? `, Near ${addr.landmark}` : ''}
              </p>
              <p className="text-[#332C38] font-medium">
                {addr.city}, {addr.district}, {addr.state} — {addr.pincode}
              </p>
              <p className="text-[#887F8E]">Phone: {addr.phone}</p>
              <div className="pt-2 border-t border-[#E7D8C5] flex items-start gap-1.5 text-[#6B4E94]">
                <Truck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{order.estimatedDelivery}</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5] space-y-2">
              <h3 className="font-display text-base font-semibold text-[#332C38] flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#9277B7]" /> Payment & Totals
              </h3>
              <div className="flex justify-between">
                <span className="text-[#887F8E]">Payment Method</span>
                <span className="font-medium text-[#332C38]">
                  {order.paymentMethod.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#887F8E]">Payment Status</span>
                <span
                  className={`font-semibold ${
                    order.paymentStatus === 'PAID' ? 'text-emerald-700' : 'text-amber-800'
                  }`}
                >
                  {order.paymentStatus}
                  {order.paymentMethod === 'COD' ? ' (Pay on Delivery)' : ''}
                </span>
              </div>
              {txId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#887F8E]">Demo Transaction ID</span>
                  <code className="text-[11px] font-semibold text-[#332C38]">{txId}</code>
                </div>
              )}
              <div className="pt-2 border-t border-[#E7D8C5] space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Subtotal</span>
                  <span>{formatINR(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>−{formatINR(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Karnataka Shipping</span>
                  <span>{order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}</span>
                </div>
                <div className="flex justify-between font-semibold text-sm text-[#332C38] pt-1 border-t border-[#E7D8C5]">
                  <span>Total</span>
                  <span className="text-[#9277B7]">{formatINR(order.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={`/account/orders/${order.id}`}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-semibold hover:bg-[#7A5DA0] transition-colors"
            >
              <span>Track Your Order</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/shop"
              className="px-8 py-3.5 rounded-full border border-[#E7D8C5] text-[#332C38] text-sm font-medium hover:border-[#9277B7] transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
