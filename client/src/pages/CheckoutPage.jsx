import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin,
  Plus,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  Loader2,
  XCircle,
  Pencil,
  Trash2,
} from 'lucide-react';
import { authAPI, shippingAPI, orderAPI, customDesignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import KarnatakaAddressForm from '../components/common/KarnatakaAddressForm';
import { formatINR } from '../utils/formatters';
import { TempleDivider } from '../components/common/HeritageMotifs';

function createIdempotencyKey() {
  return `PAY-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const customRequestId = searchParams.get('customRequestId');

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  const [shippingCheck, setShippingCheck] = useState(null);
  const [checkingShipping, setCheckingShipping] = useState(false);

  const [customReq, setCustomReq] = useState(null);

  // ARCHITHA DEMO PAYMENT state
  const [paymentMethod, setPaymentMethod] = useState('UPI_SIMULATED');
  const [scenario, setScenario] = useState('SUCCESS');
  const [demoUpiId, setDemoUpiId] = useState('architha.demo@upi');
  const [demoCardLabel, setDemoCardLabel] = useState('Demo Visa Test Card (Simulated)');
  const [notes, setNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  const [processing, setProcessing] = useState(false);
  const [paymentFailureResult, setPaymentFailureResult] = useState(null);

  const loadAddresses = async (selectId = null) => {
    const res = await authAPI.getAddresses();
    const list = res.addresses || [];
    setAddresses(list);
    if (selectId) {
      setSelectedAddressId(selectId);
    } else if (list.length > 0) {
      setSelectedAddressId((prev) => (list.some((a) => a.id === prev) ? prev : list[0].id));
    } else {
      setSelectedAddressId('');
      setShowAddressForm(true);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    loadAddresses();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (customRequestId && isAuthenticated) {
      customDesignAPI
        .getRequest(customRequestId)
        .then((res) => setCustomReq(res.request))
        .catch(() => setCustomReq(null));
    }
  }, [customRequestId, isAuthenticated]);

  const activeAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) || null,
    [addresses, selectedAddressId]
  );

  const subtotal = customReq
    ? (customReq.quotation?.unitPrice || 0) * (customReq.quotation?.quantity || 1) +
      (customReq.quotation?.customizationFee || 0)
    : cart.subtotal;

  const discountAmount = customReq ? 0 : cart.discountAmount;

  useEffect(() => {
    if (!activeAddress) {
      setShippingCheck(null);
      return;
    }
    setCheckingShipping(true);
    shippingAPI
      .validate({
        pincode: activeAddress.pincode,
        state: activeAddress.state,
        subtotal,
      })
      .then((res) => setShippingCheck(res))
      .catch((err) => setShippingCheck({ serviceable: false, message: err.message }))
      .finally(() => setCheckingShipping(false));
  }, [activeAddress, subtotal]);

  const shippingFee = customReq
    ? customReq.quotation?.estimatedShipping ?? (shippingCheck?.shippingFee || 0)
    : shippingCheck?.serviceable
    ? shippingCheck.shippingFee
    : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount) + shippingFee;

  const handleSaveAddress = async (payload) => {
    if (editingAddress) {
      const res = await authAPI.updateAddress(editingAddress.id, payload);
      await loadAddresses(res.address.id);
      setEditingAddress(null);
      setShowAddressForm(false);
      showToast('Address updated!', 'success');
    } else {
      const res = await authAPI.createAddress(payload);
      await loadAddresses(res.address.id);
      setShowAddressForm(false);
      showToast(res.message || 'Karnataka delivery address saved!', 'success');
    }
  };

  const handleDeleteAddress = async (id) => {
    await authAPI.deleteAddress(id);
    showToast('Address removed.', 'info');
    await loadAddresses();
  };

  const handlePlaceOrderAndPay = async () => {
    if (!activeAddress) {
      showToast('Please select or save a Karnataka delivery address.', 'error');
      return;
    }
    if (!shippingCheck?.serviceable) {
      showToast(
        shippingCheck?.message || 'Selected address is not serviceable within Karnataka.',
        'error'
      );
      return;
    }

    setPaymentFailureResult(null);
    setProcessing(true);
    try {
      await new Promise((r) => setTimeout(r, 950));
      const res = await orderAPI.simulatePayment({
        addressId: activeAddress.id,
        paymentMethod,
        scenario: paymentMethod === 'COD' ? 'SUCCESS' : scenario,
        idempotencyKey,
        couponCode: customReq ? null : cart.coupon?.code || null,
        customRequestId: customReq ? customReq._id : null,
        notes,
        demoInput: {
          upiId: paymentMethod === 'UPI_SIMULATED' ? demoUpiId : undefined,
          demoCardLabel: paymentMethod === 'CARD_SIMULATED' ? demoCardLabel : undefined,
        },
      });

      if (res.success && res.order) {
        await refreshCart();
        showToast(`Order ${res.order.orderNumber} placed successfully!`, 'success');
        navigate(`/order-success/${res.order.id}`, {
          replace: true,
          state: { order: res.order, payment: res.payment },
        });
      } else {
        setPaymentFailureResult(res);
        setIdempotencyKey(createIdempotencyKey());
        showToast(res.message || 'Demo payment did not complete.', 'error');
      }
    } catch (err) {
      setIdempotencyKey(createIdempotencyKey());
      showToast(err.message || 'Checkout could not be completed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  if (!customReq && cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-[#332C38]">Your bag is empty</h1>
        <p className="mt-2 text-sm text-[#887F8E]">Add handcrafted silk thread bangles before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="mt-6 inline-block px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
        >
          Browse Thread Bangles
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FFFEFC] min-h-screen pb-20">
      <div className="silk-weave-bg border-b border-[#E7D8C5] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <TempleDivider label="Karnataka-Only Checkout" />
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
            Secure Checkout & ARCHITHA Demo Payment
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          {/* Simulated Failure / Cancellation Alert Banner */}
          {paymentFailureResult && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3"
            >
              <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm space-y-1 flex-1">
                <p className="font-semibold text-rose-900">
                  ARCHITHA Demo Payment {paymentFailureResult.payment?.status || 'Failed'}
                </p>
                <p className="text-rose-800">{paymentFailureResult.message}</p>
                {paymentFailureResult.payment?.transactionId && (
                  <p className="text-[11px] text-rose-700">
                    Demo Ref: <code>{paymentFailureResult.payment.transactionId}</code> • Switch scenario to <strong>Test Success</strong> or <strong>Cash on Delivery</strong> to retry safely.
                  </p>
                )}
              </div>
            </motion.div>
          )}

          {/* 1. Karnataka Delivery Address */}
          <section className="p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-display text-xl font-semibold text-[#332C38] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#9277B7]" /> 1. Karnataka Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingAddress(null);
                  setShowAddressForm((s) => !s);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9277B7] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> {showAddressForm ? 'Close Form' : 'Add New Address'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#EFEAF7]/60 border border-[#B9A3D6]/50 text-xs text-[#332C38]">
              <strong>Karnataka-Only Delivery:</strong> Enter any verified India Post Karnataka PIN code (including all Bengaluru `560xxx` areas like `560045`, Mysuru, Mangaluru, Hubballi, Belagavi & 30 Karnataka districts). City and district auto-fill automatically.
            </div>

            {addresses.length > 0 && !showAddressForm && (
              <div className="space-y-3">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      selectedAddressId === addr.id
                        ? 'border-[#9277B7] bg-[#EFEAF7]/35'
                        : 'border-[#E7D8C5] hover:border-[#B9A3D6]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="deliveryAddress"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 accent-[#9277B7]"
                        />
                        <div className="text-xs sm:text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[#332C38]">{addr.fullName}</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#F8F3EA] border border-[#E7D8C5] text-[10px] font-semibold text-[#6B4E94]">
                              {addr.addressType || 'HOME'}
                            </span>
                            {addr.isDefault && (
                              <span className="text-[10px] text-[#B89A65] font-semibold">Default</span>
                            )}
                          </div>
                          <p className="text-[#887F8E] mt-0.5">
                            {addr.houseFlat}, {addr.street}, {addr.area}
                            {addr.landmark ? `, Near ${addr.landmark}` : ''}
                          </p>
                          <p className="text-[#332C38] font-medium mt-0.5">
                            {addr.city}, {addr.district}, {addr.state} — {addr.pincode} • {addr.phone}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingAddress(addr);
                            setShowAddressForm(true);
                          }}
                          aria-label="Edit address"
                          className="p-1.5 rounded-lg text-[#887F8E] hover:text-[#9277B7] hover:bg-[#FFFEFC]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAddress(addr.id);
                          }}
                          aria-label="Delete address"
                          className="p-1.5 rounded-lg text-[#887F8E] hover:text-rose-600 hover:bg-[#FFFEFC]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {showAddressForm && (
              <div className="pt-2 border-t border-[#E7D8C5]">
                <KarnatakaAddressForm
                  initialValues={editingAddress}
                  defaultName={user?.name || ''}
                  defaultPhone={user?.phone || ''}
                  subtotal={subtotal}
                  submitLabel={editingAddress ? 'Update Karnataka Address' : 'Verify & Save Karnataka Address'}
                  onSubmit={handleSaveAddress}
                  onCancel={addresses.length > 0 ? () => { setShowAddressForm(false); setEditingAddress(null); } : null}
                />
              </div>
            )}

            {/* Backend Shipping Validation Feedback */}
            {checkingShipping ? (
              <p className="text-xs text-[#887F8E]">Verifying Karnataka delivery serviceability...</p>
            ) : (
              shippingCheck && !showAddressForm && (
                <div
                  className={`p-3.5 rounded-xl text-xs flex items-start gap-2 ${
                    shippingCheck.serviceable
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-800'
                  }`}
                >
                  {shippingCheck.serviceable ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    {shippingCheck.serviceable ? (
                      <>
                        <p className="font-semibold">
                          Serviceable Karnataka Zone: {shippingCheck.zoneName} ({shippingCheck.city}, {shippingCheck.district})
                        </p>
                        <p>{shippingCheck.estimatedDeliveryText}</p>
                      </>
                    ) : (
                      <p>{shippingCheck.message}</p>
                    )}
                  </div>
                </div>
              )
            )}
          </section>

          {/* 2. ARCHITHA DEMO PAYMENT GATEWAY */}
          <section className="p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-[#332C38] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#9277B7]" /> 2. ARCHITHA DEMO PAYMENT
              </h2>
              <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-semibold tracking-wide">
                ARCHITHA DEMO PAYMENT • TEST MODE
              </span>
            </div>

            <p className="text-xs text-[#887F8E]">
              Demonstration payment environment only — no real bank or payment processor is connected. <strong>Never enter real card numbers, CVVs, or UPI PINs.</strong> All totals and transactions are verified strictly on the server.
            </p>

            {/* Payment Option Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'UPI_SIMULATED', label: 'UPI Demo', icon: Smartphone },
                { id: 'CARD_SIMULATED', label: 'Debit/Credit Card Demo', icon: CreditCard },
                { id: 'COD', label: 'Cash on Delivery', icon: Banknote },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(m.id);
                    setPaymentFailureResult(null);
                  }}
                  className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border text-xs font-semibold transition-all ${
                    paymentMethod === m.id
                      ? 'bg-[#EFEAF7] border-[#9277B7] text-[#332C38]'
                      : 'border-[#E7D8C5] text-[#887F8E] hover:border-[#B9A3D6]'
                  }`}
                >
                  <m.icon className="w-4 h-4 text-[#9277B7]" />
                  {m.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'UPI_SIMULATED' && (
              <div className="p-4 rounded-xl bg-[#F8F3EA]/75 border border-[#E7D8C5] space-y-2">
                <label className="block text-xs font-medium text-[#332C38]">
                  Demo UPI Handle (Test Placeholder Only — No UPI PIN required)
                </label>
                <input
                  type="text"
                  value={demoUpiId}
                  onChange={(e) => setDemoUpiId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
                />
              </div>
            )}

            {paymentMethod === 'CARD_SIMULATED' && (
              <div className="p-4 rounded-xl bg-[#F8F3EA]/75 border border-[#E7D8C5] space-y-2">
                <label className="block text-xs font-medium text-[#332C38]">
                  Demo Card Profile (Predefined Simulation — Do Not Enter Real Card Details)
                </label>
                <select
                  value={demoCardLabel}
                  onChange={(e) => setDemoCardLabel(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
                >
                  <option value="Demo Visa Test Card (Simulated)">Demo Visa Test Card (Simulated)</option>
                  <option value="Demo RuPay Test Card (Simulated)">Demo RuPay Test Card (Simulated)</option>
                  <option value="Demo Mastercard Test Card (Simulated)">Demo Mastercard Test Card (Simulated)</option>
                </select>
              </div>
            )}

            {paymentMethod === 'COD' && (
              <div className="p-4 rounded-xl bg-[#F8F3EA]/75 border border-[#E7D8C5] text-xs text-[#332C38] space-y-1">
                <p className="font-semibold">Cash on Delivery (Karnataka Only)</p>
                <p className="text-[#887F8E]">
                  Your order will be marked <strong>CONFIRMED</strong> with payment status <strong>PENDING</strong> until collected at doorstep delivery.
                </p>
              </div>
            )}

            {/* Predefined Demo Outcome Scenarios */}
            {paymentMethod !== 'COD' && (
              <div className="p-4 rounded-xl bg-[#EFEAF7]/45 border border-[#B9A3D6]/50 space-y-2">
                <label className="block text-xs font-semibold text-[#332C38]">
                  Predefined Test Scenario (Server-Controlled Simulation)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'SUCCESS', label: 'Test Success' },
                    { id: 'FAILURE', label: 'Test Failure' },
                    { id: 'CANCELLED', label: 'Cancel Payment' },
                  ].map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setScenario(sc.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
                        scenario === sc.id
                          ? 'bg-[#332C38] text-[#FFFEFC] border-[#332C38]'
                          : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5]'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#332C38] mb-1">
                Order / Delivery Note (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Gift wrap note or preferred delivery window"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
              />
            </div>
          </section>
        </div>

        {/* Right: Authoritative Checkout Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 p-6 rounded-2xl bg-[#F8F3EA]/85 border border-[#E7D8C5] space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#332C38]">
              Order Summary
            </h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {customReq ? (
                <div className="p-3 rounded-xl bg-[#FFFEFC] border border-[#E7D8C5] text-xs">
                  <p className="font-semibold text-[#332C38]">
                    Custom Design ({customReq.requestCode})
                  </p>
                  <p className="text-[#887F8E] mt-0.5">
                    {customReq.productCategory} • Size {customReq.bangleSize} × {customReq.quantity}
                  </p>
                  <p className="font-semibold text-[#9277B7] mt-1">{formatINR(subtotal)}</p>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs pb-2.5 border-b border-[#E7D8C5]/70"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#332C38] truncate">{item.product?.name}</p>
                      <p className="text-[#887F8E]">
                        Size {item.size} × {item.quantity}
                        {item.customizationSummary ? ' • Customised' : ''}
                      </p>
                    </div>
                    <span className="font-semibold text-[#332C38] shrink-0">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2 text-sm pt-2 border-t border-[#E7D8C5]">
              <div className="flex justify-between">
                <span className="text-[#887F8E]">Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon ({cart.coupon?.code})</span>
                  <span>−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#887F8E]">Karnataka Shipping</span>
                <span>
                  {shippingCheck?.serviceable
                    ? shippingFee === 0
                      ? 'FREE'
                      : formatINR(shippingFee)
                    : 'Select Valid PIN'}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-lg text-[#332C38] pt-3 border-t border-[#E7D8C5]">
                <span>Final Total</span>
                <span className="text-[#9277B7]">{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={processing || !shippingCheck?.serviceable || showAddressForm}
              onClick={handlePlaceOrderAndPay}
              className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-semibold hover:bg-[#7A5DA0] transition-colors disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Processing ARCHITHA Demo Payment...
                </>
              ) : paymentMethod === 'COD' ? (
                `Confirm COD Order • ${formatINR(finalTotal)}`
              ) : (
                `Pay ${formatINR(finalTotal)} (ARCHITHA Demo)`
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
