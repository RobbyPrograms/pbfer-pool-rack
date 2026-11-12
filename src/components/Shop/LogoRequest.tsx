"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { CUSTOM_PRICE_CENTS } from "@/lib/customization";
import styles from "./LogoRequest.module.css";

export function LogoRequest({ colors, quantity, open, onClose, estimate = true }: { colors: string[]; quantity: number; open: boolean; onClose: () => void; estimate?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current?.close();
  }, [open]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    if (!supportEmail) {
      setStatus("Logo requests are not available yet. Please contact Built True through the support section.");
      return;
    }

    const data = new FormData(event.currentTarget);
    const rackColors = colors.map((color, index) => `Rack ${index + 1}: ${color}`).join("\n");
    const body = [
      `Name: ${data.get("name")}`,
      `Email: ${data.get("email")}`,
      `Business / venue / team: ${data.get("organization") || "Not provided"}`,
      `Quantity: ${quantity}`,
      estimate ? `Estimated product total: $${((CUSTOM_PRICE_CENTS * quantity) / 100).toFixed(2)}` : "Pricing: To be confirmed after logo review",
      "Rack colors:",
      rackColors,
      "Requested customization: Logo on one side, BuiltTrue on the other.",
      "",
      "Additional details:",
      String(data.get("details") || "").trim() || "None",
      "",
      "I have attached my logo file to this email. Please review it and let me know if changes are needed. Once approved, please confirm the final price and how I can complete my order.",
    ].join("\n");

    window.location.href = `mailto:${encodeURIComponent(supportEmail)}?subject=${encodeURIComponent("TrueRack custom logo approval request")}&body=${encodeURIComponent(body)}`;
    setStatus("Your email app should open with a drafted request. Attach your logo file, then send the email to submit it.");
  }

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="logo-request-title" onClose={onClose} onCancel={onClose}>
    <div className={styles.top}>
      <p className="kicker">Logo Approval</p>
      <button type="button" onClick={onClose} aria-label="Close logo approval request">Close x</button>
    </div>
    <h2 id="logo-request-title" className="display">Request a Logo Review</h2>
    <p className={styles.summary}>This is a logo approval request, not a purchase. The logo racks in your cart are included below. Attach your artwork to the email draft. We&apos;ll review it with you and confirm final pricing and ordering steps by email.</p>
    <section className={styles.orderColors} aria-label="Racks included in this request">
      <div className={styles.orderHeading}>
        <strong>Step 1 · Your selected racks</strong>
        <span>{quantity} {quantity === 1 ? "rack" : "racks"}{estimate ? ` · Est. $${((CUSTOM_PRICE_CENTS * quantity) / 100).toFixed(2)}` : " · Pricing after review"}</span>
      </div>
      <ul>
        {Array.from(new Set(colors)).map((color) => {
          const count = colors.filter((item) => item === color).length;
          return <li key={color}>{count} × {color}</li>;
        })}
      </ul>
      <p>If these details are wrong, close this form and update your rack colors or quantity first.</p>
    </section>
    <form onSubmit={submit}>
      <h3 className={styles.stepTitle}>Step 2 · Your contact details</h3>
      <div className={styles.fields}>
        <label>Your name<input name="name" autoComplete="name" maxLength={100} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <label>Business, venue, or team name (optional)<input name="organization" autoComplete="organization" maxLength={120} /></label>
        <label>Anything else we should know? (optional)<textarea name="details" rows={4} maxLength={2000} placeholder="For example, how you’d like the logo to look on your rack." /></label>
      </div>
      <p className={styles.help}>Next, your email app will open with this request drafted. Attach your logo file (ideally the highest-quality version you have) and press Send. The request is not submitted until you send the email; no payment is taken now.</p>
      {!supportEmail && <p className={styles.error} role="status">Logo request email is not configured on this site yet. Please contact Built True directly.</p>}
      <button type="submit" className="ember-btn" disabled={!supportEmail}>Open Email to Request Approval</button>
      {status && <p className={styles.status} role="status">{status}</p>}
    </form>
  </dialog>;
}
