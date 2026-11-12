"use client";

import { ShopTalkProvider } from "@/components/easter-egg/ShopTalk";
import { CartProvider } from "@/components/cart/CartProvider";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return <CartProvider><ShopTalkProvider>{children}</ShopTalkProvider></CartProvider>;
}
