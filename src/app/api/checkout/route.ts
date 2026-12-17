import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { BRAND } from "@/lib/brand";
import { SHOP_COLORS } from "@/lib/shop-colors";
import { CUSTOM_PRICE_CENTS, MAX_ORDER_QUANTITY, validateName } from "@/lib/customization";
import { getSquareConfig, squareFetch } from "@/lib/square";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
const MAX_CHECKOUT_BODY_BYTES = 64 * 1024;
type PaymentLinkResponse = { payment_link?: { url?: string; id?: string; order_id?: string } };
type CheckoutLine = { color: string; quantity: number; kind: "standard" | "name"; name?: string; fontLabel?: string };

export async function POST(request: Request) {
  if (!rateLimit("checkout:" + clientKey(request), 8, 60_000)) return NextResponse.json({ error: "Please wait a minute before trying again." }, { status: 429 });
  if (Number(request.headers.get("content-length")) > MAX_CHECKOUT_BODY_BYTES) return NextResponse.json({ error: "Checkout request is too large." }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      body = Object.fromEntries(form.entries());
    } else {
      const parsed: unknown = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid request");
      body = parsed as Record<string, unknown>;
    }
  } catch { return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 }); }

  const lines: CheckoutLine[] = [];
  let quantity: number;
  if (body.items !== undefined) {
    if (body.variant !== undefined || !Array.isArray(body.items) || !body.items.length) return NextResponse.json({ error: "Choose valid items for your cart." }, { status: 400 });
    quantity = 0;
    for (const item of body.items) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return NextResponse.json({ error: "Choose valid items for your cart." }, { status: 400 });
      const selected = item as Record<string, unknown>;
      const color = SHOP_COLORS.find((entry) => entry.name === selected.color)?.name;
      const itemQuantity = selected.quantity;
      if (!color || typeof itemQuantity !== "number" || !Number.isInteger(itemQuantity) || itemQuantity < 1 || itemQuantity > MAX_ORDER_QUANTITY) {
        return NextResponse.json({ error: "Each cart item needs a valid color and quantity." }, { status: 400 });
      }
      if (selected.kind === "standard") {
        lines.push({ color, quantity: Number(itemQuantity), kind: "standard" });
      } else if (selected.kind === "name") {
        try {
          const selection = validateName(selected.name, selected.font);
          lines.push({ color, quantity: Number(itemQuantity), kind: "name", name: selection.name, fontLabel: selection.font.label });
        } catch (error) {
          return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid name customization." }, { status: 400 });
        }
      } else {
        return NextResponse.json({ error: "Choose a valid customization for every cart item." }, { status: 400 });
      }
      quantity += Number(itemQuantity);
      if (quantity > MAX_ORDER_QUANTITY) return NextResponse.json({ error: `Choose a quantity between 1 and ${MAX_ORDER_QUANTITY}.` }, { status: 400 });
    }
  } else {
    if (body.variant !== undefined && body.variant !== "standard" && body.variant !== "custom") return NextResponse.json({ error: "Choose a valid product option." }, { status: 400 });
    const custom = body.variant === "custom";
    quantity = Number(body.quantity ?? 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ORDER_QUANTITY) return NextResponse.json({ error: `Choose a quantity between 1 and ${MAX_ORDER_QUANTITY}.` }, { status: 400 });
    const color = SHOP_COLORS.find((item) => item.name === (body.color ?? "Black"))?.name;
    if (!color) return NextResponse.json({ error: "Choose a valid color." }, { status: 400 });
    const colors = body.colors === undefined ? Array(quantity).fill(color) as string[] : body.colors;
    if (!Array.isArray(colors) || colors.length !== quantity || colors.some((value) => !SHOP_COLORS.some((item) => item.name === value))) {
      return NextResponse.json({ error: "Choose a valid color for every rack." }, { status: 400 });
    }
    if (custom) {
      try {
        if (body.kind === "name") {
          const selection = validateName(body.name, body.font);
          const colorGroups = new Map<string, number>();
          for (const selected of colors as string[]) colorGroups.set(selected, (colorGroups.get(selected) ?? 0) + 1);
          for (const [itemColor, count] of colorGroups) lines.push({ color: itemColor, quantity: count, kind: "name", name: selection.name, fontLabel: selection.font.label });
        } else if (body.kind === "logo") {
          throw new Error("Logo checkout is unavailable until your artwork has been approved. Please request a logo review first.");
        } else throw new Error("Choose a name customization before checking out.");
      } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid customization." }, { status: 400 });
      }
    } else {
      const colorGroups = new Map<string, number>();
      for (const selected of colors as string[]) colorGroups.set(selected, (colorGroups.get(selected) ?? 0) + 1);
      for (const [itemColor, count] of colorGroups) lines.push({ color: itemColor, quantity: count, kind: "standard" });
    }
  }

  const square = getSquareConfig();
  if (!square.ready) return NextResponse.json({ error: "Checkout is not available yet. Please try again later." }, { status: 503 });
  const groupedLines = new Map<string, CheckoutLine>();
  for (const line of lines) {
    const key = JSON.stringify([line.color, line.kind, line.name, line.fontLabel]);
    const existing = groupedLines.get(key);
    groupedLines.set(key, existing ? { ...existing, quantity: existing.quantity + line.quantity } : line);
  }
  try {
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const created = await squareFetch<PaymentLinkResponse>("/v2/online-checkout/payment-links", {
      method: "POST",
      body: JSON.stringify({
        idempotency_key: randomUUID(),
        description: "TrueRack Order x " + quantity,
        order: {
          location_id: square.locationId,
          line_items: Array.from(groupedLines.values(), (line) => ({
            name: "TrueRack - " + (line.kind === "name" ? "Custom Name" : "Standard / Unbranded") + " - " + line.color,
            note: line.kind === "name" ? `Name: ${line.name}; Font: ${line.fontLabel}` : "Standard / Unbranded",
            quantity: String(line.quantity),
            base_price_money: { amount: line.kind === "name" ? CUSTOM_PRICE_CENTS : BRAND.priceCents, currency: "USD" },
            metadata: { color: line.color, customization: line.kind === "name" ? "name" : "none", name: line.name ?? "", font: line.fontLabel ?? "" },
          })),
        },
        checkout_options: { redirect_url: origin + "/order/success", ask_for_shipping_address: true, allow_tipping: false },
      }),
    });
    const url = created.payment_link?.url;
    if (!url) throw new Error("Square did not return a checkout URL.");
    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Checkout failed." }, { status: 502 });
  }
}
