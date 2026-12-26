"use server";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { endSession, requireAdmin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/egypt";
import { allow, clientIp } from "@/lib/limit";
import { AdminModel, ImageModel, OrderModel, ProductModel, PromoModel, ReviewModel, SettingsModel } from "@/lib/models";
import { CATEGORIES, GENDERS, NEXT_STATUS, ORDER_STATUSES, SIZES, type OrderStatus } from "@/lib/types";

export type Result = { ok: boolean; message: string };
const ok = (message: string): Result => ({ ok: true, message });
const fail = (message: string): Result => ({ ok: false, message });
const issue = (e: z.ZodError) => fail(`${e.issues[0].path.join(" › ")}: ${e.issues[0].message}`);

/** Compared against when the email is unknown, so timing does not reveal which emails exist. */
const DUMMY_HASH = "$2b$10$UHU4/ZncAc5zrQRy6uZuYOsbGpQupp5s8tDoN1ond9xWQ77vGS.Xi";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  if (!(await allow(`login:${await clientIp()}`, 10, 900))) return "Too many attempts. Try again in 15 minutes.";
  await db();
  const admin = await AdminModel.findOne({ email: String(form.get("email")).toLowerCase().trim() }).lean();
  const good = await bcrypt.compare(String(form.get("password")), admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !good) return "That email and password don't match.";
  await startSession(admin.email);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function setOrderStatus(id: string, to: OrderStatus): Promise<Result> {
  await requireAdmin();
  if (!mongoose.isValidObjectId(id) || !ORDER_STATUSES.includes(to)) return fail("Unknown order or status.");
  await db();
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const order = await OrderModel.findById(id).session(session);
      if (!order) return fail("Order not found.");
      if (!NEXT_STATUS[order.status as OrderStatus].includes(to)) return fail(`This order is already ${order.status}. Refresh the page.`);
      order.status = to;
      order.history.push({ status: to, at: new Date() });
      await order.save({ session });

      if (to === "cancelled" || to === "refused") {
        for (const i of order.items) {
          await ProductModel.updateOne(
            { _id: i.productId, variants: { $elemMatch: { color: i.color, size: i.size } } },
            { $inc: { "variants.$.stock": i.qty, sold: -i.qty } },
            { session },
          );
        }
        if (order.promoCode) await PromoModel.updateOne({ code: order.promoCode, used: { $gt: 0 } }, { $inc: { used: -1 } }, { session });
        return ok(`Order ${to}. Items are back in stock.`);
      }
      return ok(`Order ${to}.`);
    });
  } finally {
    await session.endSession();
    refresh();
  }
}

export async function saveOrderNote(id: string, note: string): Promise<Result> {
  await requireAdmin();
  if (!mongoose.isValidObjectId(id)) return fail("Order not found.");
  await db();
  await OrderModel.updateOne({ _id: id }, { adminNote: String(note).slice(0, 1000) });
  refresh();
  return ok("Note saved.");
}

const words = z.object({ en: z.string().trim().max(1500), ar: z.string().trim().max(1500) });
const required = z.object({ en: z.string().trim().min(1, "add the English text").max(120), ar: z.string().trim().min(1, "add the Arabic text").max(120) });
const imageUrl = z.string().regex(/^(https:\/\/|\/api\/images\/)/, "use an uploaded image or an https link");

const productSchema = z.object({
  id: z.string().optional(),
  name: required,
  description: words,
  fit: words,
  fabric: words,
  category: z.enum(CATEGORIES),
  gender: z.enum(GENDERS),
  price: z.number().int().min(1),
  compareAt: z.number().int().min(1).nullable(),
  fresh: z.boolean(),
  active: z.boolean(),
  colors: z
    .array(z.object({ key: z.string(), name: required, hex: z.string().regex(/^#[0-9a-f]{6}$/i), images: z.array(imageUrl).min(1, "add at least one photo") }))
    .min(1, "add at least one colour"),
  variants: z
    .array(z.object({ color: z.string(), size: z.enum(SIZES), stock: z.number().int().min(0).max(99999), was: z.number().int().nullable() }))
    .min(1, "pick at least one size"),
});
export type ProductInput = z.input<typeof productSchema>;

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

export async function saveProduct(input: ProductInput): Promise<Result & { id?: string }> {
  await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  const { id, variants, ...data } = parsed.data;
  if (data.compareAt && data.compareAt <= data.price) return fail("The price before discount must be higher than the price.");
  if (id && !mongoose.isValidObjectId(id)) return fail("Product not found.");
  if (new Set(data.colors.map((c) => c.key)).size !== data.colors.length) return fail("Two colours have the same name.");
  await db();

  const session = await mongoose.startSession();
  try {
    const savedId = await session.withTransaction(async () => {
      const current = id ? await ProductModel.findById(id).session(session) : null;
      if (id && !current) return null;
      let slug: string = current?.slug ?? slugify(data.name.en);
      if (!current) while (await ProductModel.exists({ slug }).session(session)) slug += `-${Math.floor(Math.random() * 90 + 10)}`;

      const next = variants
        .filter((v) => data.colors.some((c) => c.key === v.color))
        .map((v) => {
          const live = current?.variants.find((x: { color: string; size: string }) => x.color === v.color && x.size === v.size);
          // Apply the change the admin made, so orders placed while the form was open still count.
          const stock = live && v.was !== null ? Math.max(0, live.stock + v.stock - v.was) : v.stock;
          return { color: v.color, size: v.size, stock, sku: live?.sku ?? `${slug}-${v.color}-${v.size}`.toUpperCase().replace(/ /g, "") };
        });
      const doc = current ?? new ProductModel({ slug });
      doc.set({ ...data, variants: next });
      await doc.save({ session });
      return String(doc._id);
    });
    if (!savedId) return fail("Product not found.");
    refresh();
    return { ...ok("Product saved."), id: savedId };
  } finally {
    await session.endSession();
  }
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  if (!mongoose.isValidObjectId(id)) return;
  await db();
  await ProductModel.deleteOne({ _id: id });
  await ReviewModel.deleteMany({ productId: id });
  redirect("/admin/products");
}

export async function setStock(productId: string, color: string, size: string, value: number, was: number): Promise<Result & { stock?: number }> {
  await requireAdmin();
  if (!mongoose.isValidObjectId(productId) || !Number.isInteger(value) || value < 0 || value > 99999 || !Number.isInteger(was)) return fail("Enter a whole number.");
  await db();
  const product = await ProductModel.findOneAndUpdate(
    { _id: productId, variants: { $elemMatch: { color: String(color), size: String(size), stock: { $gte: Math.max(0, was - value) } } } },
    { $inc: { "variants.$.stock": value - was } },
    { returnDocument: "after" },
  );
  if (!product) return fail("Stock changed since you opened this page. Refresh and try again.");
  refresh();
  return { ...ok("Saved"), stock: product.variants.find((v: { color: string; size: string }) => v.color === color && v.size === size).stock };
}

export async function uploadImage(form: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size > 3_500_000) return { error: "That image is too large." };
  const data = Buffer.from(await file.arrayBuffer());
  // The browser re-encodes to JPEG before upload; check the bytes rather than the declared type.
  if (data.subarray(0, 3).toString("hex") !== "ffd8ff") return { error: "That file isn't an image we can use." };
  await db();
  const doc = await ImageModel.create({ type: "image/jpeg", data });
  return { url: `/api/images/${doc._id}` };
}

const promoSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "3–20 letters and numbers"),
  type: z.enum(["percent", "fixed", "shipping"]),
  value: z.coerce.number().int().min(0),
  minSubtotal: z.coerce.number().int().min(0),
  maxUses: z.union([z.literal("").transform(() => null), z.coerce.number().int().min(1)]),
  expiresAt: z.union([z.literal("").transform(() => null), z.iso.date().transform((d) => new Date(`${d}T21:59:59Z`))]),
});

export async function createPromo(_: Result | null, form: FormData): Promise<Result> {
  await requireAdmin();
  const parsed = promoSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return issue(parsed.error);
  const { type, value } = parsed.data;
  if (type !== "shipping" && value < 1) return fail("Enter a discount value.");
  if (type === "percent" && value > 90) return fail("Percentage discounts stop at 90%.");
  await db();
  if (await PromoModel.exists({ code: parsed.data.code })) return fail("That code already exists.");
  await PromoModel.create(parsed.data);
  refresh();
  return ok(`${parsed.data.code} is live.`);
}

export async function togglePromo(id: string, active: boolean) {
  await requireAdmin();
  if (!mongoose.isValidObjectId(id)) return;
  await db();
  await PromoModel.updateOne({ _id: id }, { active: Boolean(active) });
  refresh();
}

export async function moderateReview(id: string, status: "approved" | "rejected") {
  await requireAdmin();
  if (!mongoose.isValidObjectId(id) || !["approved", "rejected"].includes(status)) return;
  await db();
  const review = await ReviewModel.findByIdAndUpdate(id, { status });
  if (review) {
    const [stats] = await ReviewModel.aggregate([
      { $match: { productId: review.productId, status: "approved" } },
      { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
    ]);
    await ProductModel.updateOne({ _id: review.productId }, { rating: stats ? Math.round(stats.avg * 10) / 10 : 0, reviewCount: stats?.n ?? 0 });
  }
  refresh();
}

const rate = z.object({ fee: z.number().int().min(0), minDays: z.number().int().min(0), maxDays: z.number().int().min(1) }).refine((r) => r.maxDays >= r.minDays, "the longest time must not be below the shortest");
const settingsSchema = z.object({
  announcements: z.array(required).max(6),
  freeShippingOver: z.number().int().min(0),
  whatsapp: z.string().transform((v, ctx) => {
    const p = normalizePhone(v);
    if (!p) ctx.addIssue({ code: "custom", message: "enter an Egyptian mobile number" });
    return p ?? "";
  }),
  zones: z.object({ cairo: rate, delta: rate, canal: rate, upper: rate, frontier: rate }),
});

export async function saveSettings(input: z.input<typeof settingsSchema>): Promise<Result> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return issue(parsed.error);
  await db();
  await SettingsModel.updateOne({ _id: "store" }, { data: parsed.data }, { upsert: true });
  refresh();
  return ok("Settings saved.");
}
