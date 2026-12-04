import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, Tag, ArrowRight, Sparkles, MapPin, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR, resolveImageUrl } from '../utils/formatters';
import { TempleDivider } from '../components/common/HeritageMotifs';

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const { cart, updateCartItem, removeCartItem, applyCoupon, removeCoupon } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <ShoppingBag className="w-12 h-12 text-[#B9A3D6] mx-auto" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-[#332C38]">
          Your Shopping Bag
        </h1>
        <p className="mt-2 text-sm text-[#887F8E]">
          Sign in to view your saved silk thread bangles, customisations, and Karnataka checkout options.
        </p>
        <Link
          to="/login"
          state={{ from: '/cart' }}
          className="mt-6 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
        >
          Sign In to Continue
        </Link>
      </div>
    );
  }

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      showToast(err.message || 'Invalid coupon code', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  return (
    <div className="bg-[#FFFEFC] min-h-screen pb-20">
      <div className="silk-weave-bg border-b border-[#E7D8C5] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <TempleDivider label="Shopping Bag" />
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-semibold text-[#332C38]">
            Your ARCHITHA Bag ({cart.itemCount})
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {cart.items.length === 0 ? (
          <div className="text-center py-20 bg-[#F8F3EA]/60 rounded-3xl border border-[#E7D8C5]">
            <ShoppingBag className="w-12 h-12 text-[#B9A3D6] mx-auto" />
            <h2 className="mt-4 font-display text-2xl text-[#332C38]">Your bag is empty</h2>
            <p className="mt-2 text-sm text-[#887F8E]">
              Explore our six handcrafted South Indian silk thread bangle collections.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
            >
              Explore Bangles <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {cart.items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 rounded-2xl bg-[#FFFEFC] border border-[#E7D8C5] flex flex-col sm:flex-row gap-4"
                >
                  <Link
                    to={`/products/${item.product?.slug}`}
                    className="w-24 h-24 rounded-xl overflow-hidden bg-[#F8F3EA] shrink-0"
                  >
                    <img
                      src={resolveImageUrl(item.product?.images?.[0])}
                      alt={item.product?.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/products/${item.product?.slug}`}
                          className="font-display text-base sm:text-lg font-semibold text-[#332C38] hover:text-[#9277B7]"
                        >
                          {item.product?.name}
                        </Link>
                        <p className="text-xs text-[#887F8E] mt-0.5">
                          Size: <strong className="text-[#332C38]">{item.size}</strong> • SKU:{' '}
                          {item.product?.sku}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label="Remove item"
                        className="p-1.5 text-[#887F8E] hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Customisation summary badge */}
                    {item.customizationSummary && (
                      <div className="mt-2.5 p-3 rounded-xl bg-[#EFEAF7]/65 border border-[#B9A3D6]/50 text-[11px] text-[#332C38] space-y-0.5">
                        <p className="font-semibold text-[#6B4E94] inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Personalised Customisation (+
                          {formatINR(item.extraPrice)})
                        </p>
                        <p>
                          Shades: {item.customizationSummary.threadColors?.primary}
                          {item.customizationSummary.threadColors?.secondary
                            ? ` / ${item.customizationSummary.threadColors.secondary}`
                            : ''}{' '}
                          • Pattern: {item.customizationSummary.designPattern} • Count:{' '}
                          {item.customizationSummary.bangleCount}
                        </p>
                        <p>
                          Stones: {item.customizationSummary.stoneSelection} • Beads:{' '}
                          {item.customizationSummary.beadSelection}
                        </p>
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-[#E7D8C5] rounded-full">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1 && updateCartItem(item.id, { quantity: item.quantity - 1 })
                          }
                          className="px-3 py-1 text-sm font-semibold hover:text-[#9277B7]"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-xs font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartItem(item.id, { quantity: item.quantity + 1 }).catch((err) =>
                              showToast(err.message, 'error')
                            )
                          }
                          className="px-3 py-1 text-sm font-semibold hover:text-[#9277B7]"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-semibold text-[#332C38]">
                          {formatINR(item.lineTotal)}
                        </p>
                        <p className="text-[11px] text-[#887F8E]">
                          {formatINR(item.unitPrice + (item.extraPrice || 0))} each
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-28 p-6 rounded-2xl bg-[#F8F3EA]/75 border border-[#E7D8C5] space-y-5">
                <h2 className="font-display text-xl font-semibold text-[#332C38]">
                  Order Summary
                </h2>

                {/* Coupon input */}
                <div>
                  <label className="block text-xs font-medium text-[#332C38] mb-1.5">
                    Promo Coupon Code
                  </label>
                  {cart.coupon ? (
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Tag className="w-3.5 h-3.5" /> {cart.coupon.code} applied
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-rose-600 hover:underline inline-flex items-center gap-0.5"
                      >
                        <X className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="e.g. ARCHITHA10"
                        className="flex-1 px-3.5 py-2 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs uppercase"
                      />
                      <button
                        type="submit"
                        disabled={applyingCoupon}
                        className="px-4 py-2 rounded-xl bg-[#332C38] text-[#FFFEFC] text-xs font-medium hover:bg-[#9277B7]"
                      >
                        Apply
                      </button>
                    </form>
                  )}
                  <p className="mt-1.5 text-[11px] text-[#887F8E]">
                    Try: <code className="text-[#9277B7]">ARCHITHA10</code>,{' '}
                    <code className="text-[#9277B7]">KARNATAKA100</code>,{' '}
                    <code className="text-[#9277B7]">BRIDAL250</code>
                  </p>
                </div>

                {/* Totals */}
                <div className="space-y-2.5 pt-3 border-t border-[#E7D8C5] text-sm">
                  <div className="flex justify-between text-[#332C38]">
                    <span>Subtotal</span>
                    <span>{formatINR(cart.subtotal)}</span>
                  </div>
                  {cart.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Coupon Discount</span>
                      <span>−{formatINR(cart.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#887F8E] text-xs">
                    <span>Karnataka Shipping</span>
                    <span>Calculated at Checkout</span>
                  </div>
                  <div className="pt-3 border-t border-[#E7D8C5] flex justify-between font-semibold text-base text-[#332C38]">
                    <span>Estimated Total</span>
                    <span>{formatINR(cart.estimatedTotalBeforeShipping)}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FFFEFC] border border-[#E7D8C5] text-[11px] text-[#887F8E] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#9277B7] shrink-0 mt-0.5" />
                  <span>
                    ARCHITHA ships exclusively to serviceable PIN codes within <strong>Karnataka, India</strong>. Shipping is verified on the backend at checkout.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/checkout')}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7A5DA0] transition-colors"
                >
                  Proceed to Karnataka Checkout <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
