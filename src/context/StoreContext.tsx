import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cartApi, extractApiError, wishlistApi } from '../services/api';
import type { CartItem, Product } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface StoreContextValue {
  cart: CartItem[];
  wishlist: Product[];
  loadingStore: boolean;
  cartCount: number;
  subtotal: number;
  totalSavings: number;
  shippingFee: number;
  finalTotal: number;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  toggleWishlist: (product: Product) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  moveWishlistToCart: (product: Product) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  refreshStore: () => Promise<void>;
  clearLocalCart: () => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [loadingStore, setLoadingStore] = useState(false);

  const refreshStore = useCallback(async () => {
    if (!user) return;
    setLoadingStore(true);
    try {
      const [cartData, wishlistData] = await Promise.all([cartApi.get(), wishlistApi.get()]);
      setCart(cartData.items);
      setWishlist(wishlistData.products);
    } catch {
      // ignore initial fetch failure
    } finally {
      setLoadingStore(false);
    }
  }, [user]);

  const prevUserIdRef = useRef<string | null>(null);

  // Sync guest selections to MongoDB/backend upon sign-in, and clear on sign-out
  useEffect(() => {
    const prevId = prevUserIdRef.current;
    const nextId = user?._id || null;
    prevUserIdRef.current = nextId;

    if (!user) {
      if (prevId) {
        setCart([]);
        setWishlist([]);
      }
      return;
    }
    const syncAndLoad = async () => {
      setLoadingStore(true);
      try {
        if (cart.length > 0) {
          for (const item of cart) {
            await cartApi.add(item.product._id, item.quantity);
          }
        }
        if (wishlist.length > 0) {
          for (const prod of wishlist) {
            await wishlistApi.add(prod._id);
          }
        }
        const [cartData, wishlistData] = await Promise.all([cartApi.get(), wishlistApi.get()]);
        setCart(cartData.items);
        setWishlist(wishlistData.products);
      } catch {
        // fallback load
      } finally {
        setLoadingStore(false);
      }
    };
    void syncAndLoad();
    // Only trigger when user._id transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (product.stock <= 0) {
        showToast('This item is currently out of stock.', 'error');
        return;
      }
      if (!user) {
        setCart((prev) => {
          const existing = prev.find((i) => i.product._id === product._id);
          if (existing) {
            return prev.map((i) =>
              i.product._id === product._id
                ? { ...i, quantity: Math.min(i.quantity + quantity, product.stock) }
                : i
            );
          }
          return [...prev, { product, quantity: Math.min(quantity, product.stock) }];
        });
        showToast(`Added "${product.name}" to your bag.`, 'success');
        return;
      }
      try {
        const data = await cartApi.add(product._id, quantity);
        setCart(data.items);
        showToast(`Added "${product.name}" to your bag.`, 'success');
      } catch (err) {
        showToast(extractApiError(err, 'Could not add item to bag.'), 'error');
      }
    },
    [user, showToast]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (!user) {
        setCart((prev) =>
          quantity <= 0
            ? prev.filter((i) => i.product._id !== productId)
            : prev.map((i) =>
                i.product._id === productId
                  ? { ...i, quantity: Math.min(quantity, i.product.stock) }
                  : i
              )
        );
        return;
      }
      try {
        const data = await cartApi.update(productId, quantity);
        setCart(data.items);
      } catch (err) {
        showToast(extractApiError(err, 'Failed to update quantity.'), 'error');
      }
    },
    [user, showToast]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      if (!user) {
        setCart((prev) => prev.filter((i) => i.product._id !== productId));
        showToast('Item removed from bag.', 'info');
        return;
      }
      try {
        const data = await cartApi.remove(productId);
        setCart(data.items);
        showToast('Item removed from bag.', 'info');
      } catch (err) {
        showToast(extractApiError(err, 'Failed to remove item.'), 'error');
      }
    },
    [user, showToast]
  );

  const toggleWishlist = useCallback(
    async (product: Product) => {
      const exists = wishlist.some((p) => p._id === product._id);
      if (!user) {
        setWishlist((prev) =>
          exists ? prev.filter((p) => p._id !== product._id) : [...prev, product]
        );
        showToast(
          exists ? `Removed "${product.name}" from wishlist.` : `Saved "${product.name}" to wishlist.`,
          'info'
        );
        return;
      }
      try {
        const data = exists
          ? await wishlistApi.remove(product._id)
          : await wishlistApi.add(product._id);
        setWishlist(data.products);
        showToast(
          exists ? `Removed "${product.name}" from wishlist.` : `Saved "${product.name}" to wishlist.`,
          'info'
        );
      } catch (err) {
        showToast(extractApiError(err, 'Wishlist update failed.'), 'error');
      }
    },
    [user, wishlist, showToast]
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        setWishlist((prev) => prev.filter((p) => p._id !== productId));
        return;
      }
      try {
        const data = await wishlistApi.remove(productId);
        setWishlist(data.products);
        showToast('Removed from wishlist.', 'info');
      } catch (err) {
        showToast(extractApiError(err, 'Could not remove from wishlist.'), 'error');
      }
    },
    [user, showToast]
  );

  const moveWishlistToCart = useCallback(
    async (product: Product) => {
      await addToCart(product, 1);
      await removeFromWishlist(product._id);
    },
    [addToCart, removeFromWishlist]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlist.some((p) => p._id === productId),
    [wishlist]
  );

  const clearLocalCart = useCallback(() => {
    setCart([]);
  }, []);

  const totals = useMemo(() => {
    const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
    const originalTotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
    const subtotal = cart.reduce(
      (acc, item) => acc + (item.product.discountPrice ?? item.product.price) * item.quantity,
      0
    );
    const totalSavings = Math.max(0, Number((originalTotal - subtotal).toFixed(2)));
    const shippingFee = subtotal === 0 || subtotal >= 150 ? 0 : 12;
    const finalTotal = Number((subtotal + shippingFee).toFixed(2));
    return {
      cartCount,
      subtotal: Number(subtotal.toFixed(2)),
      totalSavings,
      shippingFee,
      finalTotal,
    };
  }, [cart]);

  return (
    <StoreContext.Provider
      value={{
        cart,
        wishlist,
        loadingStore,
        ...totals,
        addToCart,
        updateQuantity,
        removeFromCart,
        toggleWishlist,
        removeFromWishlist,
        moveWishlistToCart,
        isInWishlist,
        refreshStore,
        clearLocalCart,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
