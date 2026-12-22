"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { CUSTOM_FONTS } from "@/lib/customization";
import styles from "./CustomCheckout.module.css";

export type CustomDesign = { name: string; font: string };
export type CustomPlan = { mode: "same" | "individual"; designs: CustomDesign[]; colors: string[] };
type Draft = { name: string; font: string };
const emptyDraft = (): Draft => ({ name: "", font: "" });

export function CustomCheckout({ colors, quantity, open, onClose, onSave }: { colors: string[]; quantity: number; open: boolean; onClose: () => void; onSave: (plan: CustomPlan) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"same" | "individual">("same");
  const [drafts, setDrafts] = useState<Draft[]>(() => Array.from({ length: 4 }, emptyDraft));
  const activeDrafts = Array.from({ length: mode === "same" ? 1 : quantity }, (_, index) => drafts[index] ?? emptyDraft());
  const [error, setError] = useState("");
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current?.close();
  }, [open]);

  function update(index: number, changes: Partial<Draft>) {
    setDrafts((items) => Array.from({ length: Math.max(items.length, quantity) }, (_, i) => {
      const item = items[i] ?? emptyDraft();
      return i === index ? { ...item, ...changes } : item;
    }));
    setError("");
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const designs: CustomDesign[] = [];
    for (const [index, draft] of activeDrafts.entries()) {
      const prefix = mode === "individual" ? "Rack " + (index + 1) + ": " : "";
      if (!draft.name.trim() || !CUSTOM_FONTS.some((item) => item.id === draft.font)) { setError(prefix + "Enter a name and select a font."); return; }
      designs.push({ name: draft.name.trim(), font: draft.font });
    }
    onSave({ mode, designs, colors: [...colors] });
    onClose();
  }

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="custom-title" onClose={onClose}>
    <div className={styles.top}><p className="kicker">Make It Yours</p><button type="button" onClick={onClose} aria-label="Close customization form">Close x</button></div>
    <h2 id="custom-title" className="display">Customize True<span className="text-ember">Rack</span></h2>
    <p className={styles.summary}>Quantity {quantity} - $59.99 each</p>
    <div className={styles.orderColors}>{colors.map((color, index) => <span key={index}>Rack {index + 1}: {color}</span>)}</div>
    <form onSubmit={submit}>
      {quantity > 1 && <fieldset className={styles.assignment}>
        <legend>How would you like to customize your racks?</legend>
        <label><input type="radio" name="design-mode" checked={mode === "same"} onChange={() => { setMode("same"); setError(""); }} /> Same design on every rack</label>
        <label><input type="radio" name="design-mode" checked={mode === "individual"} onChange={() => { setMode("individual"); setError(""); }} /> Customize each rack</label>
        <p className={styles.help}>Use the same name on every rack, or choose a different name for each.</p>
      </fieldset>}
      {activeDrafts.map((draft, index) => {
        const selectedFont = CUSTOM_FONTS.find((item) => item.id === draft.font);
        return <fieldset key={index} className={styles.rackDesign}>
          <legend>{mode === "individual" || quantity === 1 ? "Rack " + (index + 1) + " - " + colors[index] : "Design for all " + quantity + " racks"}</legend>
          <div className={styles.fields}>
            <label>Name to print<input required maxLength={40} value={draft.name} onChange={(event) => update(index, { name: event.target.value })} placeholder="Type your name" /></label>
            <label>Font<select required value={draft.font} onChange={(event) => update(index, { font: event.target.value })}><option value="" disabled>Select a font</option>{CUSTOM_FONTS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            {draft.name.trim() && selectedFont && <div className={styles.preview}><span>Font preview</span><p style={{ fontWeight: selectedFont.weight }}>{draft.name}</p></div>}
          </div>
        </fieldset>;
      })}
      <p className={styles.help}>Name customizations are saved for this visit. Logo requests use a separate approval process.</p>
      <button type="submit" className="ember-btn">Save Name Customization</button>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </form>
  </dialog>;
}
