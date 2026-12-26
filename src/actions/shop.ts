"use server";
import { randomBytes, randomInt } from "node:crypto";
import mongoose from "mongoose";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { GOVERNORATES, normalizePhone } from "@/lib/egypt";
import { allow, clientIp } from "@/lib/limit";
import { OrderModel, ProductModel, PromoModel, ReviewModel } from "@/lib/models";
import { buildQuote } from "@/lib/quote";
import type { Quote } from "@/lib/types";

const cartSchema = z
  .array(z.object({ productId: z.string().max(24), color: z.string().max(40), size: z.string().max(20), qty: z.number().int().min(1).max(10) }))
  .max(40)
  .transform((lines) => {
    const merged = new Map<string, (typeof lines)[number]>();
    for (const l of lines) {
      const key = `${l.productId}|${l.color}|${l.size}`;
      const seen = merged.get(key);
      merged.set(key, seen ? { ...seen, qty: seen.qty + l.qty } : l);
    }
    return [...merged.values()];
  });

export async function quoteCart(cart: unknown, promo: string, gov: string): Promise<Quote> {
  return buildQuote(cartSchema.parse(cart), String(promo).slice(0, 30), String(gov).slice(0, 30));
}

const phone = z.string().max(30).transform((v, ctx) => {
  const p = normalizePhone(v);
  if (!p) ctx.addIssue({ code: "custom", message: "phone" });
  return p ?? "";
});

const orderSchema = z.object({
  requestId: z.uuid(),
  lang: z.enum(["en", "ar"]),
  cart: cartSchema,
  promo: z.string().max(30),
  expectedTotal: z.number(),
  customer: z.object({
    name: z.string().trim().min(3).max(80),
    phone,
    altPhone: z.union([z.literal(""), phone]),
    governorate: z.enum(GOVERNORATES.map((g) => g.key) as [string, ...string[]]),
    city: z.string().trim().min(2).max(60),
    address: z.string().trim().min(8).max(300),
    notes: z.string().trim().max(300),
  }),
});
export type OrderInput = z.input<typeof orderSchema>;
export type OrderResult =
  | { ok: true; token: string }
  | { ok: false; error: "fields"; fields: string[] }
  | { ok: false; error: "changed" | "stock" | "limit" | "server" };

class Stop extends Error {
  constructor(public reason: "changed" | "stock") {
    super(reason);
  }
}

const ALPHABET = "ACDEFGHJKMNPQRTUVWXY34679";
const orderNumber = () => "N-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function placeOrder(input: OrderInput): Promise<OrderResult> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "fields", fields: parsed.error.issues.map((i) => String(i.path.at(-1))) };
  }
  const { requestId, lang, cart, promo, expectedTotal, customer } = parsed.data;
  await db();

  // A double tap or a retry after a dropped connection returns the order already made.
  const existing = await OrderModel.findOne({ requestId }).select("token").lean();
  if (existing) return { ok: true, token: existing.token };
  if (!(await allow(`order:${customer.phone}`, 5, 3600)) || !(await allow(`order-ip:${await clientIp()}`, 30, 3600))) {
    return { ok: false, error: "limit" };
  }

  const token = randomBytes(18).toString("base64url");
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const quote = await buildQuote(cart, promo, customer.governorate, session);
      if (!quote.lines.length || quote.lines.length !== cart.length) throw new Stop("stock");
      if (quote.total !== expectedTotal) throw new Stop("changed");

      for (const l of quote.lines) {
        const res = await ProductModel.updateOne(
          { _id: l.productId, variants: { $elemMatch: { color: l.color, size: l.size, stock: { $gte: l.qty } } } },
          { $inc: { "variants.$.stock": -l.qty, sold: l.qty } },
          { session },
        );
        if (!res.modifiedCount) throw new Stop("stock");
      }
      if (quote.promoCode) {
        const res = await PromoModel.updateOne(
          { code: quote.promoCode, $or: [{ maxUses: null }, { $expr: { $lt: ["$used", "$maxUses"] } }] },
          { $inc: { used: 1 } },
          { session },
        );
        if (!res.modifiedCount) throw new Stop("changed");
      }
      await OrderModel.create(
        [
          {
            number: orderNumber(),
            token,
            requestId,
            lang,
            customer,
            items: quote.lines,
            subtotal: quote.subtotal,
            discount: quote.discount,
            promoCode: quote.promoCode,
            shipping: quote.shipping ?? 0,
            total: quote.total,
            history: [{ status: "pending", at: new Date() }],
          },
        ],
        { session },
      );
    });
    return { ok: true, token };
  } catch (e) {
    if (e instanceof Stop) return { ok: false, error: e.reason };
    const dup = await OrderModel.findOne({ requestId }).select("token").lean();
    if (dup) return { ok: true, token: dup.token };
    console.error("placeOrder failed", e);
    return { ok: false, error: "server" };
  } finally {
    await session.endSession();
  }
}

async function findOrder(number: string, rawPhone: string) {
  const p = normalizePhone(rawPhone);
  const n = number.trim().toUpperCase().replace(/^N?-?/, "N-");
  if (!p) return null;
  await db();
  return OrderModel.findOne({ number: n, "customer.phone": p }).lean();
}

export async function trackOrder(_: string | null, form: FormData): Promise<string | null> {
  if (!(await allow(`track:${await clientIp()}`, 20, 600))) return "limit";
  const order = await findOrder(String(form.get("number")), String(form.get("phone")));
  if (!order) return "notfound";
  redirect(`/${form.get("lang") === "ar" ? "ar" : "en"}/order/${order.token}`);
}

/** Reviews are only accepted from someone whose order containing this product was delivered. */
export async function submitReview(_: string | null, form: FormData): Promise<string | null> {
  if (!(await allow(`review:${await clientIp()}`, 10, 600))) return "limit";
  const parsed = z
    .object({
      productId: z.string().length(24),
      number: z.string().max(20),
      phone: z.string().max(30),
      rating: z.coerce.number().int().min(1).max(5),
      fit: z.enum(["small", "true", "large"]),
      body: z.string().trim().min(3).max(600),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return "invalid";
  const { productId, number, phone: ph, rating, fit, body } = parsed.data;
  const order = await findOrder(number, ph);
  const item = order?.items.find((i: { productId: string }) => i.productId === productId);
  if (!order || order.status !== "delivered" || !item) return "notfound";
  try {
    await ReviewModel.create({ productId, productName: item.name, orderNumber: order.number, name: order.customer.name.split(" ")[0], rating, fit, body });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return "duplicate";
    throw e;
  }
  return "ok";
}
