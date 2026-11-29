import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { useAuth } from "./AuthContext";
import api from "../services/api";
import "./Css/CartContext.css";

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const { user, loading } = useAuth();
  const ownerId = user?._id || user?.id || "guest";
  const storageKey = `vew_cart:${ownerId}`;
  const [items, setItems] = useState([]);
  const [initialized, setInitialized] = useState(false);
  const prevOwnerRef = useRef("guest");

  // Sync / Load cart when auth state or user identity changes
  useEffect(() => {
    if (loading) return;

    const currentOwner = user?._id || user?.id || "guest";

    if (user && currentOwner !== "guest") {
      // 1. Check guest items that were added before logging in
      let guestItems = [];
      try {
        guestItems = JSON.parse(localStorage.getItem("vew_cart:guest") || "[]");
      } catch {
        guestItems = [];
      }

      // Fallback: If localStorage was cleared prematurely or in-memory items were present during guest session
      if ((!guestItems || guestItems.length === 0) && items.length > 0 && prevOwnerRef.current === "guest") {
        guestItems = [...items];
      }

      // 2. Check user's saved items in localStorage
      let localUserItems = [];
      try {
        localUserItems = JSON.parse(localStorage.getItem(`vew_cart:${currentOwner}`) || "[]");
      } catch {
        localUserItems = [];
      }

      // 3. User's cart from backend MongoDB
      const serverItems = Array.isArray(user.cart) ? user.cart : [];

      // Combine / prioritize: start with whichever has items (server or local)
      const baseItems = serverItems.length > 0 ? serverItems : localUserItems;

      // Merge guest items if any existed
      const mergedMap = new Map();
      baseItems.forEach((it) => {
        if (!it) return;
        const key = String(it._id || it.id || it.product || it.productId || "");
        if (key) {
          mergedMap.set(key, { ...it, _id: key });
        }
      });

      let hadGuestItems = false;
      if (Array.isArray(guestItems) && guestItems.length > 0) {
        hadGuestItems = true;
        guestItems.forEach((g) => {
          if (!g) return;
          const key = String(g._id || g.id || g.productId || "");
          if (!key) return;
          const normalizedG = { ...g, _id: key };
          if (mergedMap.has(key)) {
            const existing = mergedMap.get(key);
            mergedMap.set(key, {
              ...existing,
              ...normalizedG,
              quantity: (Number(existing.quantity) || 1) + (Number(g.quantity) || 1),
            });
          } else {
            mergedMap.set(key, normalizedG);
          }
        });

        // Clear guest cart once merged into user account
        localStorage.removeItem("vew_cart:guest");
      }

      const finalCart = Array.from(mergedMap.values());
      setItems(finalCart);
      localStorage.setItem(`vew_cart:${currentOwner}`, JSON.stringify(finalCart));
      setInitialized(true);

      // Sync to backend if guest items were merged or local items existed
      if (hadGuestItems || (serverItems.length === 0 && localUserItems.length > 0)) {
        api.put("/auth/cart", { cart: finalCart }).catch((err) => {
          console.warn("Failed to sync merged cart to server:", err.message);
        });
      }
    } else {
      // Guest user (logged out or unauthenticated)
      try {
        const guestItems = JSON.parse(localStorage.getItem("vew_cart:guest") || "[]");
        setItems(Array.isArray(guestItems) ? guestItems : []);
      } catch {
        setItems([]);
      }
      setInitialized(true);
    }

    prevOwnerRef.current = currentOwner;
  }, [loading, user]);

  // Save changes to localStorage and backend
  useEffect(() => {
    if (!initialized || loading) return;

    localStorage.setItem(storageKey, JSON.stringify(items));

    // If user is logged in, sync to backend MongoDB
    if (user && ownerId !== "guest") {
      const timer = setTimeout(() => {
        api.put("/auth/cart", { cart: items }).catch((err) => {
          console.warn("Failed to sync cart to server:", err.message);
        });
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [items, storageKey, user, ownerId, initialized, loading]);

  const add = (product, qty = 1) => {
    const quantityToAdd = Math.max(1, Number(qty) || 1);
    const prodId = String(product._id || product.id || product.productId || "");
    if (!prodId) return;

    setItems((old) => {
      const found = old.find((item) => String(item._id || item.id) === prodId);
      const updated = found
        ? old.map((item) =>
            String(item._id || item.id) === prodId
              ? { ...item, ...product, _id: prodId, quantity: (Number(item.quantity) || 1) + quantityToAdd }
              : item,
          )
        : [...old, { ...product, _id: prodId, quantity: quantityToAdd }];

      // Immediately write to localStorage to prevent race conditions during navigation
      const curOwner = user?._id || user?.id || "guest";
      try {
        localStorage.setItem(`vew_cart:${curOwner}`, JSON.stringify(updated));
      } catch {}

      return updated;
    });
  };

  const change = (id, quantity) => {
    const nextQty = Math.max(1, Number(quantity) || 1);
    const targetId = String(id);
    setItems((old) => {
      const updated = old.map((item) =>
        String(item._id || item.id) === targetId ? { ...item, quantity: nextQty } : item,
      );
      const curOwner = user?._id || user?.id || "guest";
      try {
        localStorage.setItem(`vew_cart:${curOwner}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const remove = (id) => {
    const targetId = String(id);
    setItems((old) => {
      const updated = old.filter((item) => String(item._id || item.id) !== targetId);
      const curOwner = user?._id || user?.id || "guest";
      try {
        localStorage.setItem(`vew_cart:${curOwner}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const clear = () => {
    setItems([]);
    const curOwner = user?._id || user?.id || "guest";
    localStorage.removeItem(`vew_cart:${curOwner}`);
    if (user && curOwner !== "guest") {
      api.put("/auth/cart", { cart: [] }).catch(() => {});
    }
  };

  return (
    <CartContext.Provider
      value={{
        items,
        add,
        change,
        remove,
        clear,
        count: items.reduce((s, i) => s + (Number(i.quantity) || 1), 0),
        total: items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
