import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);

const CART_KEY = 'cart';

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      const storedCart = localStorage.getItem(CART_KEY);
      return storedCart ? JSON.parse(storedCart) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  // FIX: Validar stock antes de agregar
  const addToCart = useCallback((product) => {
    setCart((currentCart) => {
      const existingItem = currentCart.find((item) => item.id === product.id);
      const stock = product.stock ?? 0;

      // Si ya está en el carrito, validamos que no supere el stock
      if (existingItem) {
        if (existingItem.quantity >= stock) {
          // Opcional: aquí podrías lanzar un console.warn o un toast
          return currentCart; 
        }
        return currentCart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      // Si es nuevo, validamos que haya al menos 1 en stock
      if (stock <= 0) return currentCart;

      // FIX: Adaptamos los campos del backend para evitar problemas en ProductCard
      const cartItem = {
        id: product.id,
        nombre: product.nombre,
        precio: product.precio,
        precioOferta: product.precioOferta,
        imagenUrl: product.imagenUrl || product.imagen,
        stock: stock,
        quantity: 1,
      };

      return [...currentCart, cartItem];
    });
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart((currentCart) => currentCart.filter((item) => item.id !== productId));
  }, []);

  // FIX: Validar stock al actualizar cantidad manualmente
  const updateQuantity = useCallback((productId, quantity) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (item.id === productId) {
            // No permitir más cantidad de la que hay en stock
            const safeQuantity = Math.min(Math.max(0, quantity), item.stock ?? 0);
            return { ...item, quantity: safeQuantity };
          }
          return item;
        })
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // FIX: useMemo ahora sí sirve, porque las funciones están memoizadas con useCallback
  const value = useMemo(
    () => ({
      cart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }),
    [cart, addToCart, removeFromCart, updateQuantity, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }

  return context;
};