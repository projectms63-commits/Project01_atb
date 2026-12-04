import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Heart,
  ShoppingBag,
  Sparkles,
  Star,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Clock,
  Ruler,
  ShieldCheck,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { catalogAPI, shippingAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import BangleCustomizer from '../components/customizer/BangleCustomizer';
import ProductCard from '../components/shop/ProductCard';
import { SilkSpinner } from '../components/common/HeritageMotifs';
import {
  formatINR,
  formatDate,
  getDiscountPercent,
  resolveImageUrl,
  PRODUCT_TYPE_LABELS,
} from '../utils/formatters';

const SIZE_GUIDE = [
  { size: '2.2', diameterMm: '54.0 mm', inches: '2.125"' },
  { size: '2.4', diameterMm: '57.2 mm', inches: '2.250"' },
  { size: '2.6', diameterMm: '60.3 mm', inches: '2.375"' },
  { size: '2.8', diameterMm: '63.5 mm', inches: '2.500"' },
  { size: '2.10', diameterMm: '66.7 mm', inches: '2.625"' },
];

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const [selectedSize, setSelectedSize] = useState('2.4');
  const [quantity, setQuantity] = useState(1);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [customConfig, setCustomConfig] = useState(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  // Karnataka PIN code checker
  const [pincode, setPincode] = useState('');
  const [pinResult, setPinResult] = useState(null);
  const [checkingPin, setCheckingPin] = useState(false);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImageIdx(0);
    setShowCustomizer(false);
    setCustomConfig(null);
    catalogAPI
      .getProduct(id)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.relatedProducts || []);
        setSelectedSize(res.product.availableSizes?.[1] || res.product.availableSizes?.[0] || '2.4');
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <SilkSpinner label="Unwrapping silk bangle details..." />;

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-[#332C38]">Design Not Found</h1>
        <p className="mt-2 text-sm text-[#887F8E]">This bangle design may have moved or been retired.</p>
        <Link
          to="/shop"
          className="mt-6 inline-block px-6 py-3 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium"
        >
          Back to Catalogue
        </Link>
      </div>
    );
  }

  const effectivePrice = product.discountPrice || product.price;
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const outOfStock = product.productType === 'READY_MADE' && product.stockQuantity <= 0;
  const isWishlisted = wishlistIds.has(product.id);
  const extraPrice = showCustomizer && customConfig ? customConfig.estimatedExtraPrice || 0 : 0;

  const handleAdd = async (buyNow = false) => {
    if (!isAuthenticated) {
      showToast('Please sign in to shop with ARCHITHA.', 'info');
      navigate('/login', { state: { from: `/products/${product.slug}` } });
      return;
    }
    if (outOfStock) return;

    setAdding(true);
    try {
      const payload = {
        productId: product.id,
        size: showCustomizer && customConfig ? customConfig.bangleSize : selectedSize,
        quantity,
        ...(showCustomizer && customConfig
          ? {
              customization: {
                threadColors: customConfig.threadColors,
                bangleSize: customConfig.bangleSize,
                customMeasurementMm: customConfig.customMeasurementMm || null,
                stoneSelection: customConfig.stoneSelection,
                beadSelection: customConfig.beadSelection,
                decorativeElements: customConfig.decorativeElements,
                designPattern: customConfig.designPattern,
                bangleCount: customConfig.bangleCount,
                preferredCombination: customConfig.preferredCombination,
                personalizedInstructions: customConfig.personalizedInstructions,
                referenceImageUrl: customConfig.referenceImageUrl,
              },
            }
          : {}),
      };
      await addToCart(payload);
      if (buyNow) navigate('/checkout');
    } catch (err) {
      showToast(err.message || 'Could not add item to bag', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleCheckPin = async (e) => {
    e.preventDefault();
    if (!pincode.trim()) return;
    setCheckingPin(true);
    try {
      const res = await shippingAPI.validate({
        pincode: pincode.trim(),
        subtotal: (effectivePrice + extraPrice) * quantity,
      });
      setPinResult(res);
    } catch (err) {
      setPinResult({ serviceable: false, message: err.message });
    } finally {
      setCheckingPin(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      await catalogAPI.addReview(product.id, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      showToast('Thank you for reviewing this ARCHITHA design!', 'success');
      setReviewTitle('');
      setReviewComment('');
      const refreshed = await catalogAPI.getProduct(product.slug);
      setProduct(refreshed.product);
    } catch (err) {
      showToast(err.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="bg-[#FFFEFC] min-h-screen pb-20">
      {/* Breadcrumb */}
      <div className="border-b border-[#E7D8C5] bg-[#F8F3EA]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 text-xs text-[#887F8E] overflow-x-auto">
          <Link to="/" className="hover:text-[#9277B7]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link to="/shop" className="hover:text-[#9277B7]">Shop</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link to={`/shop?category=${product.category?.slug}`} className="hover:text-[#9277B7] whitespace-nowrap">
            {product.category?.name}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[#332C38] font-medium truncate">{product.name}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left: Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <motion.div
              key={activeImageIdx}
              initial={{ opacity: 0.7 }}
              animate={{ opacity: 1 }}
              className="aspect-square rounded-3xl overflow-hidden bg-[#F8F3EA] border border-[#E7D8C5]"
            >
              <img
                src={resolveImageUrl(product.images?.[activeImageIdx] || product.images?.[0])}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </motion.div>

            {product.images?.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      activeImageIdx === i ? 'border-[#9277B7]' : 'border-[#E7D8C5] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveImageUrl(img)}
                      alt={`${product.name} view ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* MongoDB Design Specification Card */}
            {product.designSpecification && (
              <div className="bg-[#F8F3EA]/65 border border-[#E7D8C5] rounded-2xl p-5 space-y-3 text-xs">
                <h3 className="font-display text-base font-semibold text-[#332C38]">
                  Artisanal Specifications & Silk Care
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[#332C38]">
                  <div>
                    <span className="text-[#887F8E] block">Silk Grade</span>
                    {product.designSpecification.silkGrade}
                  </div>
                  <div>
                    <span className="text-[#887F8E] block">Base Core</span>
                    {product.designSpecification.baseMaterial}
                  </div>
                  <div>
                    <span className="text-[#887F8E] block">Wrapping Technique</span>
                    {product.designSpecification.wrappingTechnique}
                  </div>
                  <div>
                    <span className="text-[#887F8E] block">Craftsmanship Effort</span>
                    ~{product.designSpecification.craftsmanshipHours || 4} artisan hours
                  </div>
                </div>
                {product.designSpecification.careInstructions?.length > 0 && (
                  <div className="pt-2 border-t border-[#E7D8C5]">
                    <span className="text-[#887F8E] font-medium block mb-1">Care Instructions:</span>
                    <ul className="list-disc pl-4 space-y-1 text-[#887F8E]">
                      {product.designSpecification.careInstructions.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Purchase & Customiser Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-[#EFEAF7] text-[#6B4E94] font-medium">
                  {PRODUCT_TYPE_LABELS[product.productType]}
                </span>
                <span className="text-[#887F8E]">SKU: {product.sku}</span>
                {product.ratingAvg > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#332C38] font-medium">
                    <Star className="w-3.5 h-3.5 fill-[#B89A65] text-[#B89A65]" />
                    {product.ratingAvg.toFixed(1)} ({product.reviewCount} reviews)
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-display text-2xl sm:text-4xl font-semibold text-[#332C38] leading-tight">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-3xl font-semibold text-[#332C38]">
                  {formatINR(effectivePrice + extraPrice)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="text-base text-[#887F8E] line-through">
                      {formatINR(product.price)}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-semibold">
                      Save {discountPct}%
                    </span>
                  </>
                )}
                {extraPrice > 0 && (
                  <span className="text-xs text-[#9277B7] font-medium">
                    (Includes +{formatINR(extraPrice)} customisation)
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#887F8E]">Inclusive of artisanal keepsake box • INR (₹)</p>
            </div>

            <p className="text-sm text-[#332C38]/90 leading-relaxed">{product.description}</p>

            {/* Quick specs */}
            <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5] text-xs">
              <div>
                <span className="text-[#887F8E] block">Thread Shades</span>
                <span className="font-medium text-[#332C38]">{product.threadColors?.join(', ')}</span>
              </div>
              <div>
                <span className="text-[#887F8E] block">Materials</span>
                <span className="font-medium text-[#332C38]">{product.materials?.join(', ')}</span>
              </div>
              {product.stoneDetails && (
                <div className="col-span-2">
                  <span className="text-[#887F8E] block">Stone & Embellishment Work</span>
                  <span className="font-medium text-[#332C38]">{product.stoneDetails}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-[#332C38]">
                <Clock className="w-3.5 h-3.5 text-[#9277B7]" />
                <span>Crafting time: ~{product.productionDays} day(s)</span>
              </div>
              <div className="flex items-center gap-1.5">
                {outOfStock ? (
                  <span className="text-rose-600 font-medium">Currently Out of Stock</span>
                ) : product.productType === 'READY_MADE' ? (
                  <span className="text-emerald-700 font-medium">
                    In Stock ({product.stockQuantity} available)
                  </span>
                ) : (
                  <span className="text-[#9277B7] font-medium">Handcrafted to Order</span>
                )}
              </div>
            </div>

            {/* Size Selection */}
            {!showCustomizer && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#332C38]">
                    Select Bangle Size
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen((o) => !o)}
                    className="inline-flex items-center gap-1 text-xs text-[#9277B7] hover:underline"
                  >
                    <Ruler className="w-3.5 h-3.5" /> Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(product.availableSizes || ['2.2', '2.4', '2.6', '2.8', '2.10']).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-[56px] py-2.5 px-3 rounded-xl text-sm font-medium border transition-all ${
                        selectedSize === sz
                          ? 'bg-[#332C38] text-[#FFFEFC] border-[#332C38]'
                          : 'bg-[#FFFEFC] text-[#332C38] border-[#E7D8C5] hover:border-[#9277B7]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>

                {sizeGuideOpen && (
                  <div className="mt-3 p-4 rounded-xl bg-[#F8F3EA] border border-[#E7D8C5] text-xs">
                    <p className="font-semibold text-[#332C38] mb-2">Indian Bangle Inner Diameter Guide</p>
                    <div className="grid grid-cols-3 gap-1.5 text-[#887F8E] font-medium pb-1 border-b border-[#E7D8C5]">
                      <span>Size</span>
                      <span>Diameter (mm)</span>
                      <span>Diameter (in)</span>
                    </div>
                    {SIZE_GUIDE.map((row) => (
                      <div key={row.size} className="grid grid-cols-3 gap-1.5 py-1 text-[#332C38]">
                        <span className="font-semibold">{row.size}</span>
                        <span>{row.diameterMm}</span>
                        <span>{row.inches}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Toggle Interactive Customiser */}
            {product.isCustomizable && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowCustomizer((s) => !s)}
                  className={`w-full flex items-center justify-between px-5 py-3.5 rounded-2xl border text-sm font-medium transition-colors ${
                    showCustomizer
                      ? 'bg-[#EFEAF7] border-[#9277B7] text-[#332C38]'
                      : 'bg-[#FFFEFC] border-[#B89A65] text-[#332C38] hover:bg-[#F8F3EA]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#B89A65]" />
                    {showCustomizer ? 'Customisation Active (Click to Collapse)' : 'Customise Thread Colours, Stones, Beads & Size'}
                  </span>
                  <span className="text-xs text-[#9277B7] font-semibold">
                    {showCustomizer ? 'Hide' : 'Personalise'}
                  </span>
                </button>

                {showCustomizer && (
                  <BangleCustomizer
                    availableSizes={product.availableSizes}
                    defaultPrimaryColor={product.threadColors?.[0] || 'Primary Lavender'}
                    onChange={setCustomConfig}
                  />
                )}
              </div>
            )}

            {/* Quantity & CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center border border-[#E7D8C5] rounded-full bg-[#FFFEFC]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-2.5 text-sm font-semibold hover:text-[#9277B7]"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="px-3.5 py-2.5 text-sm font-semibold hover:text-[#9277B7]"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={adding || outOfStock}
                onClick={() => handleAdd(false)}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-sm font-medium hover:bg-[#7A5DA0] transition-colors disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                {adding ? 'Adding...' : 'Add to Cart'}
              </button>

              <button
                type="button"
                disabled={adding || outOfStock}
                onClick={() => handleAdd(true)}
                className="inline-flex items-center justify-center gap-1.5 px-6 py-3.5 rounded-full bg-[#332C38] text-[#FFFEFC] text-sm font-medium hover:bg-[#494050] transition-colors disabled:opacity-50"
              >
                <Zap className="w-4 h-4 text-[#B89A65]" /> Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`p-3.5 rounded-full border transition-colors ${
                  isWishlisted
                    ? 'bg-[#EFEAF7] border-[#9277B7] text-[#9277B7]'
                    : 'border-[#E7D8C5] text-[#332C38] hover:border-[#9277B7]'
                }`}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Karnataka PIN Code Serviceability Widget */}
            <div className="p-4 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#332C38] mb-2">
                <MapPin className="w-4 h-4 text-[#9277B7]" />
                <span>Check Karnataka Delivery Availability</span>
              </div>
              <form onSubmit={handleCheckPin} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit Karnataka PIN (e.g., 560011, 570001)"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
                />
                <button
                  type="submit"
                  disabled={checkingPin}
                  className="px-4 py-2 rounded-xl bg-[#332C38] text-[#FFFEFC] text-xs font-medium hover:bg-[#9277B7]"
                >
                  {checkingPin ? '...' : 'Check'}
                </button>
              </form>
              {pinResult && (
                <div
                  className={`mt-2.5 flex items-start gap-2 text-xs p-2.5 rounded-lg ${
                    pinResult.serviceable
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {pinResult.serviceable ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    {pinResult.serviceable ? (
                      <>
                        <p className="font-semibold">
                          Deliverable to {pinResult.city}, {pinResult.district} (Karnataka)
                        </p>
                        <p className="mt-0.5">
                          Shipping:{' '}
                          {pinResult.shippingFee === 0
                            ? 'FREE'
                            : formatINR(pinResult.shippingFee)}{' '}
                          • {pinResult.estimatedDeliveryText}
                        </p>
                      </>
                    ) : (
                      <p>{pinResult.message}</p>
                    )}
                  </div>
                </div>
              )}
              <p className="mt-2 text-[11px] text-[#887F8E] flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#B89A65]" />
                ARCHITHA ships exclusively within Karnataka, India (Bengaluru, Mysuru, Mangaluru, Hubballi, Belagavi & more).
              </p>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <section className="mt-16 pt-12 border-t border-[#E7D8C5]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl font-semibold text-[#332C38]">
                Customer Reviews ({product.reviews?.length || 0})
              </h2>
              {product.reviews?.length > 0 ? (
                <div className="mt-6 space-y-4">
                  {product.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 rounded-2xl bg-[#F8F3EA]/50 border border-[#E7D8C5]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-[#B89A65]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'opacity-30'}`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-[#887F8E]">{formatDate(rev.createdAt)}</span>
                      </div>
                      {rev.title && (
                        <h4 className="mt-2 font-display text-base font-semibold text-[#332C38]">
                          {rev.title}
                        </h4>
                      )}
                      <p className="mt-1 text-sm text-[#332C38]/85">{rev.comment}</p>
                      <p className="mt-2 text-xs text-[#887F8E]">
                        — {rev.user?.name}{' '}
                        {rev.isVerifiedPurchase && (
                          <span className="text-emerald-700 font-medium">• Verified Purchase</span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#887F8E]">
                  No reviews yet. Be the first to share how these silk bangles paired with your attire!
                </p>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="p-6 rounded-2xl bg-[#F8F3EA]/70 border border-[#E7D8C5]">
                <h3 className="font-display text-xl font-semibold text-[#332C38]">
                  Write a Review
                </h3>
                {isAuthenticated ? (
                  <form onSubmit={handleSubmitReview} className="mt-4 space-y-3.5">
                    <div>
                      <label className="block text-xs text-[#887F8E] mb-1">Your Rating</label>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className="p-1"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= reviewRating
                                  ? 'fill-[#B89A65] text-[#B89A65]'
                                  : 'text-[#E7D8C5]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="Review title (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
                    />
                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share your thoughts on silk quality, colour accuracy, and fit..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D8C5] bg-[#FFFEFC] text-xs"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full py-2.5 rounded-full bg-[#9277B7] text-[#FFFEFC] text-xs font-medium hover:bg-[#7D61A5]"
                    >
                      {submittingReview ? 'Submitting...' : 'Submit Review'}
                    </button>
                  </form>
                ) : (
                  <p className="mt-3 text-xs text-[#887F8E]">
                    Please{' '}
                    <Link to="/login" className="text-[#9277B7] font-medium underline">
                      sign in
                    </Link>{' '}
                    to leave a review.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E7D8C5]">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#332C38]">
              You May Also Adore
            </h2>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
