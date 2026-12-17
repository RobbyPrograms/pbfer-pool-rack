"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoRequest } from "@/components/Shop/LogoRequest";
import { useCart } from "@/components/cart/CartProvider";
import { BRAND } from "@/lib/brand";
import { CUSTOM_FONTS, CUSTOM_PRICE_CENTS, MAX_ORDER_QUANTITY } from "@/lib/customization";
import { SHOP_COLORS } from "@/lib/shop-colors";
import styles from "./CartPage.module.css";

export function CartPage() {
  const { lines, totalQuantity, error: cartError, updateQuantity, removeLine, clear } = useCart();
  const [logoRequestOpen, setLogoRequestOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const totalCents = lines.reduce((sum, line) => sum + (line.kind === "logo" ? 0 : line.quantity * (line.kind === "name" ? CUSTOM_PRICE_CENTS : BRAND.priceCents)), 0);
  const hasLogoRequest = lines.some((line) => line.kind === "logo");
  const logoLines = lines.filter((line) => line.kind === "logo");
  const requestLines = logoLines.length ? logoLines : lines;
  const requestColors = requestLines.flatMap((line) => Array(line.quantity).fill(SHOP_COLORS.find((color) => color.name === line.color)?.displayName ?? line.color));
  const requestQuantity = requestLines.reduce((sum, line) => sum + line.quantity, 0);

  async function checkout() {
    if (hasLogoRequest) {
      setError("Logo orders are completed by email after approval. Remove logo-review racks to check out other items separately.");
      return;
    }
    if (!totalQuantity || totalQuantity > MAX_ORDER_QUANTITY) {
      setError(`Your cart must contain between 1 and ${MAX_ORDER_QUANTITY} racks.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const items: (
        | { color: string; quantity: number; kind: "standard" }
        | { color: string; quantity: number; kind: "name"; name: string; font: string }
      )[] = [];
      for (const line of lines) {
        if (line.kind === "standard") items.push({ color: line.color, quantity: line.quantity, kind: line.kind });
        if (line.kind === "name") items.push({ color: line.color, quantity: line.quantity, kind: line.kind, name: line.name, font: line.font });
      }
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "Checkout is not ready yet.");
      clear();
      window.location.href = result.url;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Checkout failed.");
      setBusy(false);
    }
  }

  return (
    <section className={styles.section}>
      <div className={styles.content}>
        <p className="kicker">Your Selection</p>
        <h1 className="display">Your <span className="text-ember">Cart.</span></h1>
        <p className={styles.intro}>Review your TrueRacks before checkout or requesting logo approval.</p>
        {cartError && <p className={styles.error} role="alert">{cartError}</p>}
        {!lines.length ? <div className={styles.empty}>
          <h2>Your cart is empty.</h2>
          <p>Choose a TrueRack color and add it here to keep building your order.</p>
          <Link href="/#shop" className="ember-btn">Shop TrueRack</Link>
        </div> : <>
          <div className={styles.layout}>
            <div className={styles.lines}>
              {lines.map((line) => {
                const color = SHOP_COLORS.find((item) => item.name === line.color);
                const name = color?.displayName ?? line.color;
                const unitPrice = line.kind === "name" ? CUSTOM_PRICE_CENTS : BRAND.priceCents;
                const font = line.kind === "name" ? CUSTOM_FONTS.find((item) => item.id === line.font)?.label : null;
                return <article className={styles.line} key={line.id}>
                  <div className={styles.swatch} style={{ backgroundColor: color?.hex }} aria-hidden="true" />
                  <div className={styles.lineInfo}>
                    <h2>&quot;{name}&quot; <span className={styles.brandTrue}>True</span><span className="text-ember">Rack</span></h2>
                    <p>{line.kind === "name" ? `Name: ${line.name} · ${font ?? "Selected font"}` : line.kind === "logo" ? "Custom logo · approval required" : "Standard branding"}</p>
                    <p className={styles.unitPrice}>{line.kind === "logo" ? "Price after approval" : `$${(unitPrice / 100).toFixed(2)} each`}</p>
                  </div>
                  <label className={styles.quantity}>Qty
                    <input type="number" min={1} max={MAX_ORDER_QUANTITY} value={line.quantity} onChange={(event) => {
                      const value = Number(event.target.value);
                      if (Number.isInteger(value) && value >= 1 && value <= MAX_ORDER_QUANTITY) updateQuantity(line.id, value);
                    }} />
                  </label>
                  <p className={styles.lineTotal}>{line.kind === "logo" ? "—" : `$${((unitPrice * line.quantity) / 100).toFixed(2)}`}</p>
                  <button type="button" className={styles.remove} onClick={() => removeLine(line.id)} aria-label={`Remove ${name} TrueRack from cart`}>Remove</button>
                </article>;
              })}
            </div>
            <aside className={styles.summary}>
              <h2>Order summary</h2>
              <p>{totalQuantity} {totalQuantity === 1 ? "rack" : "racks"}</p>
              <p className={styles.total}><span>{hasLogoRequest ? "Non-logo items subtotal" : "Estimated total"}</span><strong>{hasLogoRequest && !totalCents ? "TBD" : `$${(totalCents / 100).toFixed(2)}`}</strong></p>
              <button type="button" className="ember-btn" onClick={checkout} disabled={busy || hasLogoRequest}>{hasLogoRequest ? "Logo Order Completed by Email" : busy ? "Opening Checkout..." : "Continue to Checkout"}</button>
              <div className={styles.divider} />
              <p className={styles.logoCopy}>{hasLogoRequest ? "These racks are for logo review, not online checkout. Attach your artwork to the email draft; after approval, we’ll confirm pricing and help complete the order by email." : "Need a custom logo? Request approval for the racks in this cart first. We’ll review your artwork before you pay."}</p>
              <button type="button" className={styles.logoButton} onClick={() => setLogoRequestOpen(true)}>Request Logo Approval</button>
              {error && <p className={styles.error} role="alert">{error}</p>}
            </aside>
          </div>
          <LogoRequest colors={requestColors} quantity={requestQuantity} open={logoRequestOpen} onClose={() => setLogoRequestOpen(false)} estimate={!logoLines.length} />
        </>}
        {error && !lines.length && <p className={styles.error} role="alert">{error}</p>}
      </div>
    </section>
  );
}
