// Keeps the number of items in the cart (for the header badge in Part 6) and refreshes it when the user changes.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!user || user.role !== 'buyer') return setCount(0);
    try { setCount((await api.get('/cart')).data.count); } catch { /* the badge is not important: ignore errors */ }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  return <CartContext.Provider value={{ count, setCount, refresh }}>{children}</CartContext.Provider>;
}
