import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  User,
  MapPin,
  Package,
  Heart,
  Sparkles,
  Bell,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Truck,
  MessageSquare,
  Pencil,
  ArrowRight,
  Star,
} from 'lucide-react';
import { authAPI, orderAPI, customDesignAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import ProductCard from '../../components/shop/ProductCard';
import KarnatakaAddressForm from '../../components/common/KarnatakaAddressForm';
import { SilkSpinner } from '../../components/common/HeritageMotifs';
import {
  formatINR,
  formatDate,
  formatDateTime,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
  CUSTOM_STATUS_STYLES,
  resolveImageUrl,
} from '../../utils/formatters';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User, path: '/account' },
  { id: 'addresses', label: 'Address Book', icon: MapPin, path: '/account/addresses' },
  { id: 'orders', label: 'Orders & Tracking', icon: Package, path: '/account/orders' },
  { id: 'wishlist', label: 'Wishlist', icon: Heart, path: '/account/wishlist' },
  { id: 'custom-requests', label: 'Custom Requests', icon: Sparkles, path: '/account/custom-requests' },
  { id: 'notifications', label: 'Notifications', icon: Bell, path: '/account/notifications' },
];

const ORDER_STEPS = ['CONFIRMED', 'PROCESSING', 'IN_PRODUCTION', 'QUALITY_CHECK', 'DISPATCHED', 'DELIVERED'];

export default function CustomerDashboardPage({ initialTab = 'profile' }) {
  const { user, logout, refreshUser } = useAuth();
  const { wishlistItems } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTab =
    TABS.find((t) => location.pathname === t.path)?.id || initialTab;

  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [addresses, setAddresses] = useState([]);
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);

  const [orders, setOrders] = useState([]);
  const [customRequests, setCustomRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msgDrafts, setMsgDrafts] = useState({});

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const loadTabData = useCallback(async () => {
    setLoading(true);
    try {
      if (currentTab === 'addresses') {
        const res = await authAPI.getAddresses();
        setAddresses(res.addresses || []);
      } else if (currentTab === 'orders') {
        const res = await orderAPI.getMyOrders();
        setOrders(res.orders || []);
      } else if (currentTab === 'custom-requests') {
        const res = await customDesignAPI.getMyRequests();
        setCustomRequests(res.requests || []);
      } else if (currentTab === 'notifications') {
        const res = await authAPI.getNotifications();
        setNotifications(res.notifications || []);
      }
    } catch (err) {
      showToast(err.message || 'Could not load dashboard section', 'error');
    } finally {
      setLoading(false);
    }
  }, [currentTab, showToast]);

  useEffect(() => {
    if (['addresses', 'orders', 'custom-requests', 'notifications'].includes(currentTab)) {
      loadTabData();
    }
  }, [currentTab, loadTabData]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await authAPI.updateProfile(profileForm);
      await refreshUser();
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveAddress = async (payload) => {
    if (editingAddr) {
      await authAPI.updateAddress(editingAddr.id, payload);
      showToast('Address updated!', 'success');
    } else {
      await authAPI.createAddress(payload);
      showToast('Karnataka address saved!', 'success');
    }
    setEditingAddr(null);
    setShowAddAddr(false);
    await loadTabData();
  };

  const handleSetDefaultAddress = async (id) => {
    await authAPI.setDefaultAddress(id);
    showToast('Default delivery address updated!', 'success');
    await loadTabData();
  };

  const handleDeleteAddress = async (id) => {
    await authAPI.deleteAddress(id);
    showToast('Address removed', 'info');
    await loadTabData();
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await orderAPI.cancelOrder(orderId);
      showToast('Order cancelled and stock released.', 'info');
      loadTabData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRespondQuotation = async (requestId, action) => {
    try {
      const rejectionReason =
        action === 'REJECT' ? window.prompt('Optional feedback for our studio:') || '' : '';
      const res = await customDesignAPI.respondToQuotation(requestId, { action, rejectionReason });
      showToast(res.message, 'success');
      loadTabData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSendMessage = async (reqId) => {
    const text = (msgDrafts[reqId] || '').trim();
    if (!text) return;
    try {
      await customDesignAPI.addMessage(reqId, text);
      setMsgDrafts((p) => ({ ...p, [reqId]: '' }));
      loadTabData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="bg-[#FFFEFC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E7D8C5]">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#9277B7] font-semibold">
              Customer Account
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#332C38]">
              Namaskara, {user?.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E7D8C5] text-xs font-medium text-[#332C38] hover:border-rose-300 hover:text-rose-700"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar */}
          <aside className="lg:col-span-3">
            <nav className="bg-[#F8F3EA]/70 border border-[#E7D8C5] rounded-2xl p-3 space-y-1">
              {TABS.map((tab) => (
                <Link
                  key={tab.id}
                  to={tab.path}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    currentTab === tab.id
                      ? 'bg-[#9277B7] text-[#FFFEFC]'
                      : 'text-[#332C38] hover:bg-[#FFFEFC]'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </Link>
              ))}
            </nav>
          </aside>

          {/* Content Area */}
          <section className="lg:col-span-9">
            {loading ? (
              <SilkSpinner />
            ) : currentTab === 'profile' ? (
              <div className="p-6 sm:p-8 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] max-w-xl">
                <h2 className="font-display text-2xl font-semibold text-[#332C38]">Profile Details</h2>
                <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#332C38] mb-1">Full Name</label>
                    <input
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#332C38] mb-1">Email Address</label>
                    <input
                      disabled
                      value={user?.email || ''}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#F8F3EA] text-sm text-[#887F8E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#332C38] mb-1">Mobile Number</label>
                    <input
                      maxLength={10}
                      value={profileForm.phone}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, phone: e.target.value.replace(/\D/g, '') })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-[#E7D8C5] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7A5DA0]"
                  >
                    Save Changes
                  </button>
                </form>
              </div>
            ) : currentTab === 'addresses' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                    Saved Karnataka Addresses
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddr(null);
                      setShowAddAddr((s) => !s);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" /> {showAddAddr ? 'Close Form' : 'Add Address'}
                  </button>
                </div>

                {showAddAddr && (
                  <div className="p-5 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5]">
                    <KarnatakaAddressForm
                      initialValues={editingAddr}
                      defaultName={user?.name || ''}
                      defaultPhone={user?.phone || ''}
                      submitLabel={editingAddr ? 'Update Address' : 'Verify & Save Karnataka Address'}
                      onSubmit={handleSaveAddress}
                      onCancel={() => {
                        setShowAddAddr(false);
                        setEditingAddr(null);
                      }}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((a) => (
                    <div
                      key={a.id}
                      className={`p-5 rounded-2xl bg-[#FFFEFC] border flex flex-col justify-between gap-3 ${
                        a.isDefault ? 'border-[#9277B7]' : 'border-[#E7D8C5]'
                      }`}
                    >
                      <div className="text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm text-[#332C38]">{a.fullName}</p>
                            <span className="px-2 py-0.5 rounded-full bg-[#F8F3EA] border border-[#E7D8C5] text-[10px] font-semibold text-[#6B4E94]">
                              {a.addressType || 'HOME'}
                            </span>
                          </div>
                          {a.isDefault && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#B89A65]">
                              <Star className="w-3 h-3 fill-current" /> Default
                            </span>
                          )}
                        </div>
                        <p className="text-[#887F8E]">
                          {a.houseFlat}, {a.street}, {a.area}
                          {a.landmark ? `, Near ${a.landmark}` : ''}
                        </p>
                        <p className="text-[#332C38] font-medium">
                          {a.city}, {a.district}, Karnataka — {a.pincode}
                        </p>
                        <p className="text-[#887F8E]">Phone: {a.phone}</p>
                      </div>
                      <div className="pt-2 border-t border-[#F8F3EA] flex items-center justify-between text-xs">
                        {!a.isDefault ? (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(a.id)}
                            className="text-[#9277B7] font-medium hover:underline"
                          >
                            Set as Default
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#887F8E]">Primary shipping address</span>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAddr(a);
                              setShowAddAddr(true);
                            }}
                            className="p-1 text-[#887F8E] hover:text-[#9277B7]"
                            aria-label="Edit address"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(a.id)}
                            className="p-1 text-[#887F8E] hover:text-rose-600"
                            aria-label="Delete address"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {addresses.length === 0 && (
                    <p className="text-sm text-[#887F8E]">No saved addresses yet.</p>
                  )}
                </div>
              </div>
            ) : currentTab === 'orders' ? (
              <div className="space-y-5">
                <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                  Order History & Tracking ({orders.length})
                </h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#887F8E]">
                    You haven't placed an order yet.{' '}
                    <Link to="/shop" className="text-[#9277B7] underline">Explore bangles</Link>.
                  </p>
                ) : (
                  orders.map((ord) => {
                    const stepIdx = ORDER_STEPS.indexOf(ord.status);
                    return (
                      <div key={ord.id} className="p-5 sm:p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F8F3EA]">
                          <div>
                            <p className="font-semibold text-base text-[#9277B7]">{ord.orderNumber}</p>
                            <p className="text-xs text-[#887F8E]">
                              Placed on {formatDateTime(ord.createdAt)} • {ord.paymentMethod.replace(/_/g, ' ')} ({ord.paymentStatus})
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-full border text-xs font-medium ${ORDER_STATUS_STYLES[ord.status] || ''}`}>
                              {ord.status.replace(/_/g, ' ')}
                            </span>
                            <span className="font-semibold text-base text-[#332C38]">
                              {formatINR(ord.totalAmount)}
                            </span>
                          </div>
                        </div>

                        {/* Tracking progress */}
                        {ord.status !== 'CANCELLED' && (
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[10px]">
                            {ORDER_STEPS.map((st, idx) => (
                              <div
                                key={st}
                                className={`p-2 rounded-lg text-center border ${
                                  idx <= stepIdx
                                    ? 'bg-[#EFEAF7] border-[#9277B7] text-[#332C38] font-semibold'
                                    : 'bg-[#F8F3EA]/40 border-[#E7D8C5] text-[#887F8E]'
                                }`}
                              >
                                {st.replace(/_/g, ' ')}
                              </div>
                            ))}
                          </div>
                        )}

                        {ord.trackingNumber && (
                          <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-center gap-2">
                            <Truck className="w-4 h-4" />
                            <span>
                              Dispatched via <strong>{ord.dispatchCourier || 'Karnataka Courier'}</strong> • Tracking ID: <code>{ord.trackingNumber}</code>
                            </span>
                          </div>
                        )}

                        <div className="space-y-2">
                          {ord.items?.map((item) => (
                            <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-3">
                                <img
                                  src={resolveImageUrl(item.imageSnapshot)}
                                  alt={item.productNameSnapshot}
                                  className="w-11 h-11 rounded-lg object-cover border border-[#E7D8C5]"
                                />
                                <div>
                                  <p className="font-medium text-[#332C38]">{item.productNameSnapshot}</p>
                                  <p className="text-[#887F8E]">Size {item.size} × {item.quantity}</p>
                                </div>
                              </div>
                              <span className="font-medium">{formatINR(item.lineTotal)}</span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F8F3EA]">
                          <Link
                            to={`/account/orders/${ord.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium hover:bg-[#7A5DA0]"
                          >
                            Track Order Timeline <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                          {['PENDING', 'ORDER_PLACED', 'CONFIRMED'].includes(ord.status) && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(ord.id)}
                              className="text-xs text-rose-600 hover:underline"
                            >
                              Cancel Order
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : currentTab === 'wishlist' ? (
              <div className="space-y-5">
                <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                  Saved Wishlist ({wishlistItems.length})
                </h2>
                {wishlistItems.length === 0 ? (
                  <p className="text-sm text-[#887F8E]">No bangles saved yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {wishlistItems.map((w) => (
                      <ProductCard key={w.id} product={w.product} />
                    ))}
                  </div>
                )}
              </div>
            ) : currentTab === 'custom-requests' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                    My Custom Design Requests ({customRequests.length})
                  </h2>
                  <Link
                    to="/custom-designs"
                    className="px-4 py-2 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium"
                  >
                    + New Custom Request
                  </Link>
                </div>

                {customRequests.length === 0 ? (
                  <p className="text-sm text-[#887F8E]">No custom design requests yet.</p>
                ) : (
                  customRequests.map((req) => (
                    <div key={req._id} className="p-6 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F8F3EA]">
                        <div>
                          <p className="font-semibold text-base text-[#9277B7]">{req.requestCode}</p>
                          <p className="text-xs text-[#887F8E]">
                            {req.productCategory} • Size {req.bangleSize} • Qty {req.quantity} • Submitted {formatDate(req.createdAt)}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full border text-xs font-medium ${CUSTOM_STATUS_STYLES[req.status] || ''}`}>
                          {req.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <p className="text-sm text-[#332C38]">{req.designDescription}</p>
                      <p className="text-xs text-[#887F8E]">
                        Colours: {req.preferredColors?.join(', ')} • Budget: {formatINR(req.budgetInr)}
                      </p>

                      {/* Quotation Card */}
                      {req.quotation && (
                        <div className="p-4 rounded-xl bg-[#F8F3EA] border border-[#B89A65]/60 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-display text-base font-semibold text-[#332C38]">
                              Studio Quotation: {formatINR(req.quotation.totalAmount)}
                            </span>
                            <span className="text-[#887F8E]">
                              Crafting time: ~{req.quotation.productionDays} days
                            </span>
                          </div>
                          {req.quotation.notes && <p className="text-[#332C38]">{req.quotation.notes}</p>}

                          {req.status === 'QUOTATION_SENT' && (
                            <div className="pt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleRespondQuotation(req._id, 'APPROVE')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve Quotation
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRespondQuotation(req._id, 'REJECT')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-300 text-rose-700 bg-white text-xs font-medium"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Decline / Request Revision
                              </button>
                            </div>
                          )}

                          {['CUSTOMER_APPROVED', 'PAYMENT_PENDING'].includes(req.status) && !req.linkedOrderId && (
                            <div className="pt-2">
                              <Link
                                to={`/checkout?customRequestId=${req._id}`}
                                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-semibold hover:bg-[#7A5DA0]"
                              >
                                Proceed to Payment ({formatINR(req.quotation.totalAmount)})
                              </Link>
                            </div>
                          )}

                          {req.linkedOrderNumber && (
                            <p className="text-emerald-700 font-semibold">
                              Linked Order: {req.linkedOrderNumber}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Status History */}
                      {req.statusHistory?.length > 0 && (
                        <div className="pt-2">
                          <p className="text-[11px] uppercase tracking-wider text-[#887F8E] font-semibold mb-1.5">
                            Progress Timeline
                          </p>
                          <div className="space-y-1.5 text-xs">
                            {req.statusHistory.map((h, i) => (
                              <div key={i} className="flex items-start gap-2 text-[#887F8E]">
                                <span className="w-2 h-2 rounded-full bg-[#9277B7] mt-1.5 shrink-0" />
                                <span>
                                  <strong className="text-[#332C38]">{h.status.replace(/_/g, ' ')}</strong> — {h.note} ({formatDateTime(h.timestamp)})
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Messages with Studio */}
                      <div className="pt-3 border-t border-[#F8F3EA] space-y-2">
                        <p className="text-xs font-semibold text-[#332C38] flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-[#9277B7]" /> Studio Messages
                        </p>
                        {req.customerMessages?.map((m, idx) => (
                          <div key={idx} className="text-xs p-2.5 rounded-lg bg-[#F8F3EA]/70">
                            <span className="font-semibold text-[#9277B7]">{m.senderName}: </span>
                            <span>{m.message}</span>
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <input
                            value={msgDrafts[req._id] || ''}
                            onChange={(e) => setMsgDrafts({ ...msgDrafts, [req._id]: e.target.value })}
                            placeholder="Send a message to ARCHITHA studio..."
                            className="flex-1 px-3 py-2 rounded-xl border border-[#E7D8C5] text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => handleSendMessage(req._id)}
                            className="px-4 py-2 rounded-xl bg-[#332C38] text-[#FFFEFC] text-xs font-medium"
                          >
                            Send
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                    Notifications ({notifications.length})
                  </h2>
                  {notifications.some((n) => !n.isRead) && (
                    <button
                      type="button"
                      onClick={async () => {
                        await authAPI.markAllNotificationsRead();
                        loadTabData();
                      }}
                      className="text-xs text-[#9277B7] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-sm text-[#887F8E]">All caught up!</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 rounded-2xl border text-sm ${
                        n.isRead
                          ? 'bg-[#FFFEFC] border-[#E7D8C5]'
                          : 'bg-[#EFEAF7]/50 border-[#B9A3D6]'
                      }`}
                    >
                      <div className="flex justify-between gap-2">
                        <p className="font-semibold text-[#332C38]">{n.title}</p>
                        <span className="text-[11px] text-[#887F8E]">{formatDateTime(n.createdAt)}</span>
                      </div>
                      <p className="text-xs text-[#887F8E] mt-1">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
