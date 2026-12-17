export const CUSTOM_PRICE_CENTS = 5999;
export const MAX_ORDER_QUANTITY = 100;
export const CUSTOM_FONTS = [
  { id: "industry-book", label: "Industry Book", weight: 400 },
  { id: "industry-demi", label: "Industry Demi", weight: 600 },
  { id: "industry-bold", label: "Industry Bold", weight: 700 },
  { id: "industry-black", label: "Industry Black", weight: 900 },
] as const;

export function validateName(name: unknown, font: unknown) {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 40 || /[\r\n\x00-\x1f]/.test(name)) {
    throw new Error("Enter a name between 1 and 40 characters.");
  }
  const selectedFont = CUSTOM_FONTS.find((item) => item.id === font);
  if (!selectedFont) throw new Error("Select a font for your name.");
  return { name: name.trim(), font: selectedFont };
}
