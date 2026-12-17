"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./BuySection.module.css";
import { MAX_ORDER_QUANTITY } from "@/lib/customization";
import { BRAND } from "@/lib/brand";
import { SHOP_COLORS } from "@/lib/shop-colors";
import { ShopMedia } from "@/components/Shop/ShopMedia";
import { ShopCatalog } from "@/components/Shop/ShopCatalog";
import { useCart } from "@/components/cart/CartProvider";
import type { NewCartLine } from "@/lib/cart";

export function BuySection({ productColor }: { productColor?: string }) {
  const { addLines, totalQuantity } = useCart();
  const [qty, setQty] = useState(1);
  const [quantityText, setQuantityText] = useState("1");
  const color = SHOP_COLORS.find((item) => item.name === productColor) ?? SHOP_COLORS[0];
  const orderColors = Array.from({ length: qty }, () => color.name);
  const displayOrderColors = orderColors.map((name) => SHOP_COLORS.find((item) => item.name === name)?.displayName ?? name);
  const [error, setError] = useState<string | null>(null);

  function addSelectionToCart() {
    if (!quantityText || Number(quantityText) !== qty) { setError("Enter a quantity from 1 to " + MAX_ORDER_QUANTITY + "."); return; }
    const incoming: NewCartLine[] = orderColors.map((selectedColor) => ({
      color: selectedColor,
      quantity: 1,
      kind: "standard",
    }));
    if (!addLines(incoming)) {
      const available = Math.max(0, MAX_ORDER_QUANTITY - totalQuantity);
      setError(`Your cart has ${totalQuantity} racks. You can add up to ${available} more.`);
      return;
    }
    setError(null);
    setNotice(`${qty} ${qty === 1 ? "rack" : "racks"} added to your cart.`);
  }
  const [notice, setNotice] = useState("");

  if (!productColor) return <ShopCatalog />;

  return (
    <section id="shop-product" className="border-t border-ink-line">
      <div className="mx-auto grid max-w-site gap-16 px-5 py-24 md:grid-cols-2 md:px-8 lg:py-32">
        <div className="min-w-0">
          <ShopMedia key={color.name} color={color} />
        </div>

        <div>
          <p className="kicker"><Link href="/#shop" className="hover:text-paper">Shop / TrueRack</Link> / {color.displayName}</p>
          <h2 className="display mt-4 text-5xl sm:text-6xl">&quot;{color.displayName}&quot; <span className="block text-3xl sm:text-4xl"><span className="text-paper">True</span><span className="text-ember">Rack</span></span></h2>
          <p className="mt-4 text-2xl text-ember" aria-live="polite">{BRAND.priceLabel}</p>
          <p className={styles.priceNote}>Standard BuiltTrue branding</p>
          <p className="mt-4 max-w-md text-paper-mute">
            A tight rack. A clean lift. More time playing. TrueRack makes racking simple with a preset opening angle and a design that pushes away easily. Lightweight and foldable, it fits in your bag for wherever you play. Compatible with 8-ball, 9-ball, and 10-ball.
          </p>

          <div className="mt-8 flex flex-col items-start gap-4">
            <div className={styles.quantityGroup}>
              <label htmlFor="shop-quantity" className={styles.quantityLabel}>Quantity</label>
              <div className={styles.quantityControl}>
                <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => { setQty(qty - 1); setQuantityText(String(qty - 1)); setError(null); }}>−</button>
              <input
                id="shop-quantity"
                type="number" min={1} max={MAX_ORDER_QUANTITY} step={1} aria-label="Quantity"
                value={quantityText}
                onChange={(event) => {
                  const value = event.target.value;
                  setQuantityText(value);
                  const number = Number(value);
                  if (Number.isInteger(number) && number >= 1 && number <= MAX_ORDER_QUANTITY) setQty(number);
                  setError(null);
                }}
                onBlur={() => { if (!quantityText || Number(quantityText) !== qty) setQuantityText(String(qty)); }}
                className={styles.quantityInput}
              />
                <button type="button" aria-label="Increase quantity" disabled={qty >= MAX_ORDER_QUANTITY} onClick={() => { setQty(qty + 1); setQuantityText(String(qty + 1)); setError(null); }}>+</button>
              </div>
            </div>
            <section className={styles.selectionReview} aria-live="polite" aria-label="Your selected racks">
              <p className={styles.selectionTitle}>Your selected racks</p>
              <ul>
                {Array.from(new Set(displayOrderColors)).map((selectedColor) => {
                  const count = displayOrderColors.filter((item) => item === selectedColor).length;
                  return <li key={selectedColor}>{count} × {selectedColor}</li>;
                })}
              </ul>
              <p className={styles.selectionHelp}>Choose the quantity, then add your selection to the cart.</p>
            </section>
            <p className="text-sm text-paper" aria-live="polite">Estimated total: ${((BRAND.priceCents * qty) / 100).toFixed(2)}</p>
            <button type="button" onClick={() => addSelectionToCart()} className={styles.checkout}>
              <span>Add to Cart</span>
              <span className={styles.checkoutArrow} aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
            </button>
            {notice && <p className="text-sm text-paper" role="status">{notice} <Link href="/cart" className="text-ember underline">View cart ({totalQuantity})</Link></p>}
          </div>
          {error && <p className="mt-4 text-sm text-paper-mute" role="status">{error}</p>}
        </div>
      </div>
    </section>
  );
}
