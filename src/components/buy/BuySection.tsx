"use client";

import { useState } from "react";
import Link from "next/link";
import { CustomCheckout, type CustomPlan } from "@/components/Shop/CustomCheckout";
import styles from "./BuySection.module.css";
import { CUSTOM_FONTS, CUSTOM_PRICE_CENTS, MAX_ORDER_QUANTITY } from "@/lib/customization";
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
  const [customization, setCustomization] = useState<"standard" | "name" | "logo">("standard");
  const custom = customization === "name";
  const [customOpen, setCustomOpen] = useState(false);
  const [design, setDesign] = useState<CustomPlan | null>(null);
  const price = custom ? CUSTOM_PRICE_CENTS : BRAND.priceCents;
  const initialColorIndex = SHOP_COLORS.findIndex((item) => item.name === productColor);
  function chooseCustomization(option: "standard" | "name" | "logo") {
    setCustomization(option);
    setError(null);
  }
  const [colorIndex, setColorIndex] = useState(Math.max(initialColorIndex, 0));
  const [colorMode, setColorMode] = useState<"same" | "individual">("same");
  const [rackColors, setRackColors] = useState<(number | null)[]>([null, null, null, null]);
  const [activeRack, setActiveRack] = useState(0);
  const currentRack = Math.min(activeRack, qty - 1);
  const selectedColorIndex = colorMode === "individual" ? rackColors[currentRack] ?? colorIndex : colorIndex;
  const color = SHOP_COLORS[selectedColorIndex];
  const orderColors = Array.from({ length: qty }, (_, index) => SHOP_COLORS[colorMode === "individual" ? rackColors[index] ?? colorIndex : colorIndex].name);
  const displayOrderColors = orderColors.map((name) => SHOP_COLORS.find((item) => item.name === name)?.displayName ?? name);
  function selectColor(index: number) {
    if (colorMode === "same") setColorIndex(index);
    else setRackColors((items) => Array.from({ length: Math.max(items.length, qty) }, (_, rack) => rack === currentRack ? index : items[rack] ?? null));
    setError(null);
  }
  const [error, setError] = useState<string | null>(null);

  function addSelectionToCart(nameDesigns?: CustomPlan["designs"]) {
    if (!quantityText || Number(quantityText) !== qty) { setError("Enter a quantity from 1 to " + MAX_ORDER_QUANTITY + "."); return; }
    if (custom && !nameDesigns) {
      setCustomOpen(true);
      return;
    }
    const incoming: NewCartLine[] = [];
    for (const [index, selectedColor] of orderColors.entries()) {
      if (customization === "logo") {
        incoming.push({ color: selectedColor, quantity: 1, kind: "logo" });
        continue;
      }
      if (!custom) {
        incoming.push({ color: selectedColor, quantity: 1, kind: "standard" });
        continue;
      }
      const design = nameDesigns?.[nameDesigns.length === 1 ? 0 : index];
      if (!design) {
        setError("Complete the name customization for every rack.");
        return;
      }
      incoming.push({ color: selectedColor, quantity: 1, kind: "name", name: design.name, font: design.font });
    }
    if (!addLines(incoming)) {
      const available = Math.max(0, MAX_ORDER_QUANTITY - totalQuantity);
      setError(`Your cart has ${totalQuantity} racks. You can add up to ${available} more.`);
      return;
    }
    setError(null);
    setNotice(customization === "logo"
      ? `${qty} ${qty === 1 ? "rack" : "racks"} added. Go to your cart to request logo approval before ordering.`
      : `${qty} ${qty === 1 ? "rack" : "racks"} added to your cart.`);
  }
  const [notice, setNotice] = useState("");

  if (!productColor) return <ShopCatalog />;

  return (
    <section id="shop-product" className="border-t border-ink-line">
      <div className="mx-auto grid max-w-site gap-16 px-5 py-24 md:grid-cols-2 md:px-8 lg:py-32">
        <div className="min-w-0">
          <ShopMedia key={color.name} color={color} />
          <fieldset className="mt-7">
            <legend className="font-semibold text-ember">Choose your color</legend>
            <p className="mt-1 text-sm text-paper-mute">From modern and sleek to bold and sporty,<br />choose the colors that reflect your venue&apos;s style.</p>
            {qty > 1 && <div className={styles.colorAssignment}>
              <div className={styles.colorModes} role="group" aria-label="Order colors">
                <button type="button" aria-pressed={colorMode === "same"} onClick={() => setColorMode("same")}>Same color for all</button>
                <button type="button" aria-pressed={colorMode === "individual"} onClick={() => setColorMode("individual")}>Choose per rack</button>
              </div>
              {colorMode === "individual" && <div className={styles.rackTabs} role="group" aria-label="Choose a rack to change its color">
                {qty > 8 ? <label className="text-sm">Choose rack<select className="ml-2 border border-ink-line bg-ink p-2" value={currentRack} onChange={(event) => setActiveRack(Number(event.target.value))}>{displayOrderColors.map((name, index) => <option key={index} value={index}>Rack {index + 1} - {name}</option>)}</select></label> : displayOrderColors.map((name, index) => <button key={index} type="button" aria-pressed={currentRack === index} onClick={() => setActiveRack(index)}><span style={{ backgroundColor: SHOP_COLORS.find((item) => item.name === orderColors[index])?.hex }} />Rack {index + 1}</button>)}
              </div>}
            </div>}
            <div className="mt-3 grid max-w-sm grid-cols-4 gap-3">
              {SHOP_COLORS.map((item, index) => <button key={item.name} type="button" onClick={() => selectColor(index)} aria-pressed={selectedColorIndex === index} aria-label={item.displayName} className="group min-w-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper">
                <span className={`block h-6 rounded border border-paper/20 ${selectedColorIndex === index ? "ring-2 ring-ember ring-offset-2 ring-offset-ink" : "group-hover:ring-1 group-hover:ring-paper"}`} style={{ backgroundColor: item.hex }} />
                <span className="mt-1.5 block text-xs text-paper-mute">{item.displayName}</span>
              </button>)}
            </div>
          </fieldset>
        </div>

        <div>
          <p className="kicker"><Link href="/#shop" className="hover:text-paper">Shop / TrueRack</Link> / {color.displayName}</p>
          <h2 className="display mt-4 text-5xl sm:text-6xl">&quot;{color.displayName}&quot; <span className="block text-3xl sm:text-4xl"><span className="text-paper">True</span><span className="text-ember">Rack</span></span></h2>
          <p className="mt-4 text-2xl text-ember" aria-live="polite">{customization === "logo" ? "Approval first" : `$${(price / 100).toFixed(2)}`}</p>
          <p className={styles.priceNote}>{customization === "logo" ? "Logo pricing is confirmed after artwork review." : custom ? "Custom name personalization" : "Standard BuiltTrue branding"}</p>
          <p className="mt-4 max-w-md text-paper-mute">
            A tight rack. A clean lift. More time playing. TrueRack makes racking simple with a preset opening angle and a design that pushes away easily. Lightweight and foldable, it fits in your bag for wherever you play. Compatible with 8-ball, 9-ball, and 10-ball.
          </p>



          <div className="mt-8 flex flex-col items-start gap-4">
            <fieldset id="shop-customize" className={styles.personalization}>
              <legend>Choose your customization</legend>
              <div className={styles.personalizationOptions}>
                <button type="button" aria-pressed={customization === "standard"} onClick={() => chooseCustomization("standard")}>
                  <strong>Standard</strong><span>BuiltTrue branding</span><span>{BRAND.priceLabel}</span>
                </button>
                <button type="button" aria-pressed={customization === "name"} onClick={() => chooseCustomization("name")}>
                  <strong>Add a name</strong><span>Choose a name and font</span><span>${(CUSTOM_PRICE_CENTS / 100).toFixed(2)}</span>
                </button>
                <button type="button" aria-pressed={customization === "logo"} onClick={() => chooseCustomization("logo")}>
                  <strong>Custom logo</strong><span>Approval required before ordering</span><span>Email review first</span>
                </button>
              </div>
              {customization === "logo" && <div className={styles.logoOption} aria-live="polite">
                <h3>How logo approval works</h3>
                <p>1. Choose your rack colors and quantity below, then add them to your cart.</p>
                <p>2. In your cart, select <strong>Request Logo Approval</strong>. Your email draft will include your rack details.</p>
                <p>3. Attach your logo and send the email. We&apos;ll work with you to approve the artwork before you place an order.</p>
              </div>}
            </fieldset>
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
              <p className={styles.selectionHelp}>{customization === "logo" ? "These racks will be included in your logo approval request. No logo purchase is made now." : "Choose quantity and color(s), then add your selection to the cart."}</p>
            </section>
            <p className="text-sm text-paper" aria-live="polite">{customization === "logo" ? "Logo price confirmed after approval." : `Estimated total: $${((price * qty) / 100).toFixed(2)}`}</p>
            <button type="button" onClick={() => addSelectionToCart()} className={styles.checkout}>
              <span>{custom ? "Customize & Add to Cart" : customization === "logo" ? "Add Racks for Logo Review" : "Add to Cart"}</span>
              <span className={styles.checkoutArrow} aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
            </button>
            {notice && <p className="text-sm text-paper" role="status">{notice} <Link href="/cart" className="text-ember underline">View cart ({totalQuantity})</Link></p>}
          </div>
          {custom && design && <div className={styles.design}>
            <p className="text-sm text-paper-mute">Your customization</p>
            <p className="mt-1 text-sm">{design.mode === "same" ? "Same design on all " + qty + (qty === 1 ? " rack" : " racks") : "Individual designs"}</p>
            {(design.mode === "same" ? [design.designs[0]] : design.designs.slice(0, qty)).map((item, index) => <p key={index} className="mt-2">
              {design.mode === "individual" ? "Rack " + (index + 1) + " (" + displayOrderColors[index] + "): " : ""}{item.name} / {CUSTOM_FONTS.find((font) => font.id === item.font)?.label}
            </p>)}
            {design.mode === "individual" && design.designs.length !== qty && <p className="mt-2 text-sm text-ember">Update your designs for the new quantity.</p>}
            <button type="button" onClick={() => setCustomOpen(true)}>Edit customization</button>
          </div>}
          {error && <p className="mt-4 text-sm text-paper-mute" role="status">{error}</p>}
          <CustomCheckout colors={displayOrderColors} quantity={qty} open={customOpen} onClose={() => setCustomOpen(false)} onSave={(plan) => {
            setDesign(plan);
            addSelectionToCart(plan.designs);
          }} />
        </div>
      </div>
    </section>
  );
}
