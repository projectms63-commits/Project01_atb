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
} from 'lucide-react';
import { authAPI, shippingAPI, orderAPI, customDesignAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/formatters';
import { TempleDivider } from '../components/common/HeritageMotifs';

const EMPTY_ADDRESS = {
  fullName: '',
  phone: '',
  houseFlat: '',
  street: '',
  area: '',
  landmark: '',
  city: 'Bengaluru',
  district: 'Bengaluru Urban',
  state: 'Karnataka',
  country: 'India',
  pincode: '',
  isDefault: true,
};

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
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);

  const [shippingCheck, setShippingCheck] = useState(null);
  const [checkingShipping, setCheckingShipping] = useState(false);

  const [customReq, setCustomReq] = useState(null);

  // Simulated Payment Gateway state
  const [paymentMethod, setPaymentMethod] = useState('UPI_SIMULATED');
  const [scenario, setScenario] = useState('SUCCESS');
  const [demoUpiId, setDemoUpiId] = useState('architha.demo@upi');
  const [demoCardLabel, setDemoCardLabel] = useState('Demo Test Card (Simulated)');
  const [notes, setNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);

  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    authAPI.getAddresses().then((res) => {
      const list = res.addresses || [];
      setAddresses(list);
      if (list.length > 0) {
        setSelectedAddressId(list[0].id);
      } else {
        setShowNewAddress(true);
        setNewAddress((prev) => ({
          ...prev,
          fullName: user?.name || '',
          phone: user?.phone || '',
        }));
      }
    });
  }, [isAuthenticated, navigate, user]);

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

  // Validate active address via Karnataka backend endpoint whenever address or subtotal changes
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

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      const res = await authAPI.createAddress(newAddress);
      setAddresses((prev) => [res.address, ...prev]);
      setSelectedAddressId(res.address.id);
      setShowNewAddress(false);
      setNewAddress(EMPTY_ADDRESS);
      showToast('Karnataka delivery address saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Address could not be verified for Karnataka shipping.', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePlaceOrderAndPay = async () => {
    if (!activeAddress) {
      showToast('Please select or add a Karnataka delivery address.', 'error');
      return;
    }
    if (!shippingCheck?.serviceable) {
      showToast(
        shippingCheck?.message || 'Selected address is not serviceable within Karnataka.',
        'error'
      );
      return;
    }

    setProcessing(true);
    try {
      // Simulate brief gateway processing feel
      await new Promise((r) => setTimeout(r, 900));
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
      setResult(res);
      if (res.success && res.order) {
        await refreshCart();
        showToast(`Order ${res.order.orderNumber} confirmed!`, 'success');
      } else {
        // Generate a fresh idempotency key so the customer can retry after simulated failure/cancel
        setIdempotencyKey(createIdempotencyKey());
        showToast(res.message || 'Simulated payment did not complete.', 'error');
      }
    } catch (err) {
      setIdempotencyKey(createIdempotencyKey());
      showToast(err.message || 'Checkout failed', 'error');
    } finally {
      setProcessing(false);
    }
  };

  // Confirmation / Failure Result Screen
  if (result) {
    const succeeded = Boolean(result.success && result.order);
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#FFFEFC] rounded-3xl border border-[#E7D8C5] p-8 sm:p-10 text-center"
        >
          {succeeded ? (
            <>
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <p className="mt-4 text-xs uppercase tracking-[0.24em] text-[#9277B7] font-semibold">
                Order Confirmed • Karnataka Delivery
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-[#332C38]">
                Thank You for Shopping With ARCHITHA!
              </h1>
              <p className="mt-3 text-sm text-[#887F8E]">
                Your handcrafted silk thread bangles order is recorded and confirmed.
              </p>

              <div className="mt-6 p-5 rounded-2xl bg-[#F8F3EA] border border-[#E7D8C5] text-left text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Order Number</span>
                  <strong className="text-[#9277B7]">{result.order.orderNumber}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Demo Transaction ID</span>
                  <code className="text-xs font-semibold text-[#332C38]">
                    {result.payment.transactionId}
                  </code>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Payment Method</span>
                  <span>{result.order.paymentMethod.replace(/_/g, ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#887F8E]">Payment Status</span>
                  <span className="font-semibold text-emerald-700">{result.order.paymentStatus}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E7D8C5] font-semibold text-base">
                  <span>Total Amount</span>
                  <span>{formatINR(result.order.totalAmount)}</span>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  to="/account/orders"
                  className="px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7D61A5]"
                >
                  Track My Order
                </Link>
                <Link
                  to="/shop"
                  className="px-7 py-3 rounded-full border border-[#E7D8C5] text-[#332C38] text-sm font-medium hover:border-[#9277B7]"
                >
                  Continue Shopping
                </Link>
              </div>
            </>
          ) : (
            <>
              <XCircle className="w-14 h-14 text-rose-500 mx-auto" />
              <h1 className="mt-4 font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
                Simulated Payment {result.payment?.status || 'Failed'}
              </h1>
              <p className="mt-2 text-sm text-[#887F8E]">{result.message}</p>
              {result.payment?.transactionId && (
                <p className="mt-3 text-xs text-[#887F8E]">
                  Demo Reference: <code>{result.payment.transactionId}</code>
                </p>
              )}
              <button
                type="button"
                onClick={() => setResult(null)}
                className="mt-6 px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
              >
                Try Payment Again
              </button>
            </>
          )}
        </motion.div>
      </div>
    );
  }

  if (!customReq && cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-[#332C38]">Your bag is empty</h1>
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
            Secure Checkout & Demo Payment
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Karnataka Delivery Address */}
          <section className="p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#332C38] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#9277B7]" /> 1. Karnataka Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddress((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9277B7] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> {showNewAddress ? 'Cancel' : 'Add Address'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#EFEAF7]/60 border border-[#B9A3D6]/50 text-xs text-[#332C38]">
              <strong>Strict Shipping Policy:</strong> ARCHITHA ships exclusively to serviceable PIN codes within <strong>Karnataka, India</strong> (Bengaluru, Mysuru, Mangaluru, Hubballi, Belagavi, Davanagere, Tumakuru, Shivamogga, Udupi & more). Non-Karnataka addresses are rejected automatically.
            </div>

            {addresses.length > 0 && !showNewAddress && (
              <div className="space-y-3">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`block p-4 rounded-xl border cursor-pointer transition-all ${
                      selectedAddressId === addr.id
                        ? 'border-[#9277B7] bg-[#EFEAF7]/35'
                        : 'border-[#E7D8C5] hover:border-[#B9A3D6]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="deliveryAddress"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1 accent-[#9277B7]"
                      />
                      <div className="text-xs sm:text-sm">
                        <p className="font-semibold text-[#332C38]">
                          {addr.fullName} • {addr.phone}
                        </p>
                        <p className="text-[#887F8E] mt-0.5">
                          {addr.houseFlat}, {addr.street}, {addr.area}
                          {addr.landmark ? `, Near ${addr.landmark}` : ''}
                        </p>
                        <p className="text-[#332C38] font-medium mt-0.5">
                          {addr.city}, {addr.district}, {addr.state} — {addr.pincode}
                        </p>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {/* Add New Address Form */}
            {showNewAddress && (
              <form onSubmit={handleSaveAddress} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <input
                  required
                  placeholder="Full Name"
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  required
                  placeholder="10-digit Mobile Number"
                  maxLength={10}
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value.replace(/\D/g, '') })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  required
                  placeholder="House / Flat No."
                  value={newAddress.houseFlat}
                  onChange={(e) => setNewAddress({ ...newAddress, houseFlat: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  required
                  placeholder="Street / Cross / Main"
                  value={newAddress.street}
                  onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  required
                  placeholder="Area / Locality (e.g., Jayanagar)"
                  value={newAddress.area}
                  onChange={(e) => setNewAddress({ ...newAddress, area: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  placeholder="Landmark (optional)"
                  value={newAddress.landmark}
                  onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  required
                  placeholder="City (e.g., Bengaluru, Mysuru, Mangaluru)"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  required
                  placeholder="District"
                  value={newAddress.district}
                  onChange={(e) => setNewAddress({ ...newAddress, district: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <input
                  required
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  placeholder="State (Karnataka ONLY)"
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#F8F3EA] text-xs"
                />
                <input
                  required
                  maxLength={6}
                  placeholder="6-digit Karnataka PIN Code"
                  value={newAddress.pincode}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '') })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
                />
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="px-6 py-2.5 rounded-full bg-[#332C38] text-[#FFFEFC] text-xs font-medium hover:bg-[#9277B7]"
                  >
                    {savingAddress ? 'Verifying Karnataka PIN...' : 'Verify & Save Karnataka Address'}
                  </button>
                </div>
              </form>
            )}

            {/* Backend Shipping Validation Feedback */}
            {checkingShipping ? (
              <p className="text-xs text-[#887F8E]">Validating Karnataka PIN code serviceability...</p>
            ) : (
              shippingCheck && (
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
                          Serviceable Karnataka Zone: {shippingCheck.zoneName} ({shippingCheck.city})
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

          {/* 2. Simulated Payment Gateway */}
          <section className="p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-[#332C38] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#9277B7]" /> 2. Simulated Payment Gateway
              </h2>
              <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold">
                DEMO / TEST MODE ONLY
              </span>
            </div>

            <p className="text-xs text-[#887F8E]">
              This is a simulated development payment gateway. <strong>Do not enter real card numbers, CVVs, or UPI PINs.</strong> No real banking service is connected.
            </p>

            {/* Payment method tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'UPI_SIMULATED', label: 'UPI (Demo)', icon: Smartphone },
                { id: 'CARD_SIMULATED', label: 'Card (Demo)', icon: CreditCard },
                { id: 'COD', label: 'Cash on Delivery', icon: Banknote },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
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
              <div className="p-4 rounded-xl bg-[#F8F3EA]/70 border border-[#E7D8C5] space-y-2">
                <label className="block text-xs font-medium text-[#332C38]">
                  Demo UPI Handle (Test Placeholder Only)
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
              <div className="p-4 rounded-xl bg-[#F8F3EA]/70 border border-[#E7D8C5] space-y-2">
                <label className="block text-xs font-medium text-[#332C38]">
                  Demo Card Profile Label (Never Enter Real Card Details)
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
              <div className="p-4 rounded-xl bg-[#F8F3EA]/70 border border-[#E7D8C5] text-xs text-[#332C38]">
                Pay in cash or UPI upon delivery anywhere across serviceable Karnataka PIN codes.
              </div>
            )}

            {/* Predefined Test Scenario Selector */}
            {paymentMethod !== 'COD' && (
              <div className="p-4 rounded-xl bg-[#EFEAF7]/45 border border-[#B9A3D6]/50 space-y-2">
                <label className="block text-xs font-semibold text-[#332C38]">
                  Simulated Gateway Outcome Scenario (For Testing)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'SUCCESS', label: 'Success Scenario' },
                    { id: 'FAILURE', label: 'Failure Scenario' },
                    { id: 'CANCELLED', label: 'Cancellation Scenario' },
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
                placeholder="e.g., Gift wrap note or preferred call window in Bengaluru"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] text-xs"
              />
            </div>
          </section>
        </div>

        {/* Right: Authoritative Checkout Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 p-6 rounded-2xl bg-[#F8F3EA]/80 border border-[#E7D8C5] space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#332C38]">
              Checkout Summary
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
                    : 'Verify PIN'}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-lg text-[#332C38] pt-3 border-t border-[#E7D8C5]">
                <span>Final Total</span>
                <span className="text-[#9277B7]">{formatINR(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={processing || !shippingCheck?.serviceable}
              onClick={handlePlaceOrderAndPay}
              className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-semibold hover:bg-[#7A5DA0] transition-colors disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Processing Demo Payment...
                </>
              ) : paymentMethod === 'COD' ? (
                `Place COD Order • ${formatINR(finalTotal)}`
              ) : (
                `Pay ${formatINR(finalTotal)} (Demo Gateway)`
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
