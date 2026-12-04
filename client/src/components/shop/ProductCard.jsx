import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Sparkles, Star, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import {
  formatINR,
  getDiscountPercent,
  resolveImageUrl,
  PRODUCT_TYPE_LABELS,
} from '../../utils/formatters';
import { EASE_LUXURY } from '../../animations/variants';

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const isWishlisted = wishlistIds.has(product.id);
  const effectivePrice = product.discountPrice || product.price;
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const outOfStock = product.productType === 'READY_MADE' && product.stockQuantity <= 0;

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Sign in to add bangles to your shopping bag.', 'info');
      navigate('/login', { state: { from: `/products/${product.slug}` } });
      return;
    }
    if (outOfStock) return;
    setAdding(true);
    try {
      await addToCart({
        productId: product.id,
        size: product.availableSizes?.[1] || product.availableSizes?.[0] || '2.4',
        quantity: 1,
      });
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1400);
    } catch (err) {
      showToast(err.message || 'Could not add item to bag', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product.id);
  };

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ duration: 0.3, ease: EASE_LUXURY }}
      className="group bg-[#FFFEFC] rounded-2xl border border-[#E7D8C5]/80 overflow-hidden flex flex-col transition-colors hover:border-[#B9A3D6]"
    >
      <Link to={`/products/${product.slug}`} className="relative block aspect-square overflow-hidden bg-[#F8F3EA]">
        <img
          src={resolveImageUrl(product.images?.[0])}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-[#9277B7] text-[#FFFEFC]">
              {discountPct}% Off
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium tracking-wide bg-[#FFFEFC]/92 text-[#332C38] border border-[#E7D8C5]">
            {PRODUCT_TYPE_LABELS[product.productType] || 'Handmade'}
          </span>
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center border transition-all ${
            isWishlisted
              ? 'bg-[#9277B7] border-[#9277B7] text-[#FFFEFC]'
              : 'bg-[#FFFEFC]/90 border-[#E7D8C5] text-[#332C38] hover:border-[#9277B7] hover:text-[#9277B7]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Customisable indicator */}
        {product.isCustomizable && (
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#332C38]/80 text-[#F8F3EA] text-[10px] tracking-wide backdrop-blur-xs">
            <Sparkles className="w-3 h-3 text-[#B89A65]" />
            <span>Customisable</span>
          </div>
        )}

        {outOfStock && (
          <div className="absolute inset-0 bg-[#332C38]/45 flex items-center justify-center">
            <span className="px-4 py-1.5 rounded-full bg-[#FFFEFC] text-[#332C38] text-xs font-semibold uppercase tracking-widest">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#887F8E] mb-1">
          <span className="truncate">{product.category?.name || 'Thread Bangles'}</span>
          {product.ratingAvg > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[#332C38] font-medium shrink-0">
              <Star className="w-3 h-3 fill-[#B89A65] text-[#B89A65]" />
              {product.ratingAvg.toFixed(1)}
            </span>
          )}
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="font-display text-[15px] sm:text-base font-medium text-[#332C38] leading-snug line-clamp-2 group-hover:text-[#9277B7] transition-colors"
        >
          {product.name}
        </Link>

        {product.threadColors?.length > 0 && (
          <p className="text-[11px] text-[#887F8E] mt-1 truncate">
            {product.threadColors.slice(0, 3).join(' • ')}
          </p>
        )}

        <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-[#F8F3EA]">
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-semibold text-[#332C38]">
              {formatINR(effectivePrice)}
            </span>
            {discountPct > 0 && (
              <span className="text-xs text-[#887F8E] line-through">
                {formatINR(product.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={adding || outOfStock}
            onClick={handleQuickAdd}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              addedFeedback
                ? 'bg-emerald-600 text-white'
                : outOfStock
                ? 'bg-[#E7D8C5] text-[#887F8E] cursor-not-allowed'
                : 'bg-[#F8F3EA] text-[#332C38] border border-[#E7D8C5] hover:bg-[#9277B7] hover:text-[#FFFEFC] hover:border-[#9277B7]'
            }`}
          >
            {addedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5" /> Added
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" /> {adding ? '...' : 'Add'}
              </>
            )}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
