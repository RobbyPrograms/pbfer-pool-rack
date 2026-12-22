"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { cartLineKey, type CartLine, type NewCartLine } from "@/lib/cart";
import { CUSTOM_FONTS, MAX_ORDER_QUANTITY } from "@/lib/customization";
import { SHOP_COLORS } from "@/lib/shop-colors";

type CartContextValue = {
  lines: CartLine[];
  totalQuantity: number;
  error: string | null;
  addLines: (lines: NewCartLine[]) => boolean;
  updateQuantity: (id: string, quantity: number) => void;
  removeLine: (id: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "built-true-cart";
const CartContext = createContext<CartContextValue | null>(null);

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || typeof item.color !== "string" || !SHOP_COLORS.some((color) => color.name === item.color)) return false;
  if (!Number.isInteger(item.quantity) || Number(item.quantity) < 1 || Number(item.quantity) > MAX_ORDER_QUANTITY) return false;
  if (item.kind === "standard") return true;
  if (item.kind === "logo") return true;
  return item.kind === "name"
    && typeof item.name === "string"
    && Boolean(item.name.trim())
    && item.name.length <= 40
    && !/[\r\n\x00-\x1f]/.test(item.name)
    && CUSTOM_FONTS.some((font) => font.id === item.font);
}

function readStoredCart(): CartLine[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(isCartLine) || parsed.reduce((sum, line) => sum + line.quantity, 0) > MAX_ORDER_QUANTITY) {
    throw new Error("Saved cart data is invalid.");
  }
  return parsed;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setLines(readStoredCart());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your saved cart could not be loaded.");
    }
    setReady(true);

    function syncCart(event: StorageEvent) {
      if (event.key !== STORAGE_KEY) return;
      try {
        setLines(readStoredCart());
        setError(null);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Your saved cart could not be loaded.");
      }
    }
    window.addEventListener("storage", syncCart);
    return () => window.removeEventListener("storage", syncCart);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your cart could not be saved.");
    }
  }, [lines, ready]);

  const addLines = useCallback((incoming: NewCartLine[]) => {
    const currentTotal = lines.reduce((sum, line) => sum + line.quantity, 0);
    const addingTotal = incoming.reduce((sum, line) => sum + line.quantity, 0);
    if (!incoming.length || currentTotal + addingTotal > MAX_ORDER_QUANTITY) {
      setError(`Your cart can contain up to ${MAX_ORDER_QUANTITY} racks.`);
      return false;
    }
    setLines((current) => {
      const next = [...current];
      for (const added of incoming) {
        const key = cartLineKey(added);
        const existingIndex = next.findIndex((line) => cartLineKey(line) === key);
        if (existingIndex < 0) {
          next.push({ ...added, id: window.crypto.randomUUID() });
        } else {
          next[existingIndex] = { ...next[existingIndex], quantity: next[existingIndex].quantity + added.quantity };
        }
      }
      setError(null);
      return next;
    });
    return true;
  }, [lines]);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setLines((current) => {
      const otherTotal = current.reduce((sum, line) => sum + (line.id === id ? 0 : line.quantity), 0);
      if (otherTotal + quantity > MAX_ORDER_QUANTITY) {
        setError(`Your cart can contain up to ${MAX_ORDER_QUANTITY} racks.`);
        return current;
      }
      setError(null);
      return current.map((line) => line.id === id ? { ...line, quantity } : line);
    });
  }, []);

  const removeLine = useCallback((id: string) => {
    setLines((current) => current.filter((line) => line.id !== id));
    setError(null);
  }, []);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Your cart could not be cleared.";
      setError(message);
      throw new Error(message);
    }
    setLines([]);
    setError(null);
  }, []);

  const value = useMemo(() => ({
    lines,
    totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
    error,
    addLines,
    updateQuantity,
    removeLine,
    clear,
  }), [lines, error, addLines, updateQuantity, removeLine, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider.");
  return context;
}
