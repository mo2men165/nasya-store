import "server-only";
import type { ClientSession } from "mongoose";
import { db } from "./db";
import { governorate } from "./egypt";
import { ProductModel, PromoModel } from "./models";
import { getSettings } from "./settings";
import type { CartLine, Quote, QuoteLine } from "./types";

/** The only place prices are computed. The browser's numbers are never trusted. */
export async function buildQuote(cart: CartLine[], promoCode: string, gov: string, session?: ClientSession): Promise<Quote> {
  await db();
  const settings = await getSettings();
  const ids = [...new Set(cart.map((l) => l.productId))].filter((id) => /^[a-f0-9]{24}$/.test(id));
  const docs = await ProductModel.find({ _id: { $in: ids }, active: true }).session(session ?? null).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));

  const lines: QuoteLine[] = [];
  for (const l of cart) {
    const p = byId.get(l.productId);
    const color = p?.colors.find((c: { key: string }) => c.key === l.color);
    const variant = p?.variants.find((v: { color: string; size: string }) => v.color === l.color && v.size === l.size);
    if (!p || !color || !variant) continue;
    lines.push({
      productId: l.productId,
      slug: p.slug,
      name: { en: p.name.en, ar: p.name.ar },
      image: color.images[0] ?? "",
      color: l.color,
      colorName: { en: color.name.en, ar: color.name.ar },
      size: l.size,
      sku: variant.sku,
      price: p.price,
      qty: l.qty,
      stock: variant.stock,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const zone = governorate(gov)?.zone;
  let shipping = zone ? (subtotal >= settings.freeShippingOver ? 0 : settings.zones[zone].fee) : null;
  let discount = 0;
  let applied = "";
  let promoError: Quote["promoError"] = null;
  let promoMinimum = 0;

  const code = promoCode.trim().toUpperCase();
  if (code) {
    const promo = await PromoModel.findOne({ code, active: true }).session(session ?? null).lean();
    const dead = !promo || (promo.expiresAt && promo.expiresAt < new Date()) || (promo.maxUses != null && promo.used >= promo.maxUses);
    if (dead) promoError = "invalid";
    else if (subtotal < promo.minSubtotal) {
      promoError = "minimum";
      promoMinimum = promo.minSubtotal;
    } else {
      applied = code;
      if (promo.type === "percent") discount = Math.round((subtotal * promo.value) / 100);
      if (promo.type === "fixed") discount = Math.min(subtotal, promo.value);
      if (promo.type === "shipping" && shipping !== null) shipping = 0;
    }
  }

  return {
    lines,
    subtotal,
    discount,
    promoCode: applied,
    promoError,
    promoMinimum,
    shipping,
    freeShippingOver: settings.freeShippingOver,
    total: subtotal - discount + (shipping ?? 0),
  };
}
