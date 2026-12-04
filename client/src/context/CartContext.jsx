import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  discountAmount: 0,
  taxAmount: 0,
  estimatedTotalBeforeShipping: 0,
  itemCount: 0,
  coupon: null,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [wishlistItems, setWishlistItems] = useState([]);
  const [cartPulse, setCartPulse] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    try {
      const res = await cartAPI.getCart();
      setCart(res.cart || EMPTY_CART);
    } catch {
      setCart(EMPTY_CART);
    }
  }, [isAuthenticated]);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistIds(new Set());
      setWishlistItems([]);
      return;
    }
    try {
      const res = await cartAPI.getWishlist();
      const list = res.wishlist || [];
      setWishlistItems(list);
      setWishlistIds(new Set(list.map((w) => w.productId)));
    } catch {
      setWishlistIds(new Set());
      setWishlistItems([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
  }, [refreshCart, refreshWishlist]);

  const triggerPulse = () => {
    setCartPulse(true);
    setTimeout(() => setCartPulse(false), 650);
  };

  const addToCart = async (payload) => {
    const res = await cartAPI.addToCart(payload);
    setCart(res.cart || EMPTY_CART);
    triggerPulse();
    showToast(res.message || 'Added to your bag', 'success');
    return res;
  };

  const updateCartItem = async (id, payload) => {
    const res = await cartAPI.updateItem(id, payload);
    setCart(res.cart || EMPTY_CART);
    return res;
  };

  const removeCartItem = async (id) => {
    const res = await cartAPI.removeItem(id);
    setCart(res.cart || EMPTY_CART);
    showToast('Removed from your bag', 'info');
    return res;
  };

  const applyCoupon = async (code) => {
    const res = await cartAPI.applyCoupon(code);
    await refreshCart();
    showToast(res.message, 'success');
    return res;
  };

  const removeCoupon = async () => {
    await cartAPI.removeCoupon();
    await refreshCart();
    showToast('Coupon removed', 'info');
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please log in to save favourites to your wishlist.', 'info');
      return false;
    }
    if (wishlistIds.has(productId)) {
      await cartAPI.removeFromWishlist(productId);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
      setWishlistItems((prev) => prev.filter((w) => w.productId !== productId));
      showToast('Removed from wishlist', 'info');
      return false;
    } else {
      const res = await cartAPI.addToWishlist(productId);
      await refreshWishlist();
      showToast(res.message || 'Saved to wishlist', 'success');
      return true;
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlistIds,
        wishlistItems,
        cartPulse,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateCartItem,
        removeCartItem,
        applyCoupon,
        removeCoupon,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
