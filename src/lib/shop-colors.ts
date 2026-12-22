const black = ["1271", "1329", "1336", "1356"];

export const SHOP_COLORS = [
  { name: "Black", displayName: "8-Ball Black", hex: "#1e2a2c", photos: black, hasColorPhoto: true },
  { name: "Blue", displayName: "2-Ball Blue", hex: "#177dc3", photos: black, hasColorPhoto: false },
  { name: "Purple", displayName: "4-Ball Purple", hex: "#6560af", photos: black, hasColorPhoto: false },
  { name: "Light Blue", displayName: "Break Blue", hex: "#72b5dd", photos: black, hasColorPhoto: false },
  { name: "Burgundy", displayName: "7-Ball Burgundy", hex: "#8e4944", photos: ["1267", "1331", "1332", "1363"], hasColorPhoto: true },
  { name: "Green", displayName: "6-Ball Green", hex: "#53a15b", photos: ["1264", "1328", "1333", "1360"], hasColorPhoto: true },
  { name: "Gray", displayName: "Bank Shot Gray", hex: "#5e7881", photos: black, hasColorPhoto: false },
] as const;

export type ShopColor = (typeof SHOP_COLORS)[number];

export function shopColorSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function shopColorFromSlug(slug: string) {
  return SHOP_COLORS.find((color) => shopColorSlug(color.name) === slug);
}
