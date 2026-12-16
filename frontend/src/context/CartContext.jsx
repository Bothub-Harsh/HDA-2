import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'kova_guest_cart';

function computeGuestTotals(items) {
  const subtotal = items.reduce((sum, i) => sum + Number(i.unitPrice) * i.quantity, 0);
  const shippingAmount = items.length === 0 ? 0 : subtotal >= 2999 ? 0 : 149;
  const taxAmount = Math.round(subtotal * 0.12);
  const totalAmount = Math.round((subtotal + shippingAmount + taxAmount) * 100) / 100;
  return {
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal,
    discountAmount: 0,
    shippingAmount,
    taxAmount,
    totalAmount,
    freeShippingThreshold: 2999,
    amountToFreeShipping: Math.max(0, 2999 - subtotal),
    coupon: null,
  };
}

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [cart, setCart] = useState(computeGuestTotals([]));
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadGuestCart = useCallback(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setCart(computeGuestTotals(Array.isArray(parsed) ? parsed : []));
    } catch {
      setCart(computeGuestTotals([]));
    }
  }, []);

  const fetchServerCart = useCallback(async () => {
    if (!isAuthenticated) {
      loadGuestCart();
      return;
    }
    setLoading(true);
    try {
      // Sync any guest items added before signing in
      const rawGuest = localStorage.getItem(GUEST_CART_KEY);
      if (rawGuest) {
        const guestItems = JSON.parse(rawGuest);
        if (Array.isArray(guestItems) && guestItems.length > 0) {
          for (const g of guestItems) {
            try {
              await api.post('/cart/items', { productId: g.productId, quantity: g.quantity });
            } catch {
              // Skip if item went out of stock
            }
          }
        }
        localStorage.removeItem(GUEST_CART_KEY);
      }

      const res = await api.get('/cart');
      setCart(res.data?.data?.cart || computeGuestTotals([]));
    } catch {
      // ignore initial error
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, loadGuestCart]);

  useEffect(() => {
    fetchServerCart();
  }, [fetchServerCart, user?.id]);

  const addToCart = async (product, quantity = 1) => {
    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const items = raw ? JSON.parse(raw) : [];
      const existing = items.find((i) => i.productId === product.id);
      const available = Number(product.stockQuantity ?? 0);
      const nextQty = (existing ? existing.quantity : 0) + quantity;
      if (nextQty > available) {
        throw new Error(`Only ${available} unit(s) available in stock`);
      }
      if (existing) {
        existing.quantity = nextQty;
        existing.lineTotal = existing.unitPrice * nextQty;
      } else {
        items.push({
          id: `guest-${product.id}`,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          sku: product.sku,
          quantity,
          unitPrice: Number(product.price),
          lineTotal: Number(product.price) * quantity,
          imageUrl: product.primaryImage || product.images?.[0]?.url || null,
          stockQuantity: available,
          isAvailable: true,
        });
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
      setCart(computeGuestTotals(items));
      setDrawerOpen(true);
      return;
    }

    const res = await api.post('/cart/items', { productId: product.id, quantity });
    setCart(res.data?.data?.cart);
    setDrawerOpen(true);
  };

  const updateQuantity = async (itemId, quantity) => {
    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      let items = raw ? JSON.parse(raw) : [];
      if (quantity <= 0) {
        items = items.filter((i) => i.id !== itemId);
      } else {
        items = items.map((i) => {
          if (i.id !== itemId) return i;
          if (quantity > i.stockQuantity) {
            throw new Error(`Only ${i.stockQuantity} unit(s) available`);
          }
          return { ...i, quantity, lineTotal: i.unitPrice * quantity };
        });
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
      setCart(computeGuestTotals(items));
      return;
    }

    const res = await api.put(`/cart/items/${itemId}`, { quantity });
    setCart(res.data?.data?.cart);
  };

  const removeItem = async (itemId) => {
    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const items = (raw ? JSON.parse(raw) : []).filter((i) => i.id !== itemId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
      setCart(computeGuestTotals(items));
      return;
    }

    const res = await api.delete(`/cart/items/${itemId}`);
    setCart(res.data?.data?.cart);
  };

  const clearCart = async () => {
    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY);
      setCart(computeGuestTotals([]));
      return;
    }
    const res = await api.delete('/cart');
    setCart(res.data?.data?.cart);
  };

  const applyCoupon = async (code) => {
    const res = await api.post('/cart/apply-coupon', { code });
    setCart(res.data?.data?.cart);
    return res.data?.data?.cart;
  };

  const removeCoupon = async () => {
    const res = await api.delete('/cart/remove-coupon');
    setCart(res.data?.data?.cart);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        setDrawerOpen,
        fetchServerCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
