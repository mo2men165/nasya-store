import "server-only";
import { db } from "./db";
import { ProductModel, ReviewModel, plain } from "./models";
import { CATEGORIES, type Category, type Product, type Review } from "./types";

export type ShopFilters = {
  q?: string;
  category?: string;
  gender?: string;
  size?: string;
  color?: string;
  max?: string;
  sale?: string;
  fresh?: string;
  sort?: string;
  page?: string;
};
export const PAGE_SIZE = 12;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SORTS: Record<string, Record<string, 1 | -1>> = {
  new: { createdAt: -1, _id: 1 },
  low: { price: 1, _id: 1 },
  high: { price: -1, _id: 1 },
  best: { sold: -1, _id: 1 },
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function findProducts(f: ShopFilters) {
  await db();
  const and: any[] = [{ active: true }];
  if (f.q) {
    const words = f.q.trim().slice(0, 60).split(/\s+/);
    for (const w of words) {
      const re = new RegExp(escape(w), "i");
      and.push({ $or: ["name.en", "name.ar", "category", "colors.name.en", "colors.name.ar"].map((k) => ({ [k]: re })) });
    }
  }
  if (CATEGORIES.includes(f.category as Category)) and.push({ category: f.category });
  if (f.gender === "men" || f.gender === "women") and.push({ gender: { $in: [f.gender, "unisex"] } });
  // Size and colour together must match one in-stock variant, not two different ones.
  if (f.size || f.color) {
    and.push({ variants: { $elemMatch: { stock: { $gt: 0 }, ...(f.size && { size: f.size }), ...(f.color && { color: f.color }) } } });
  }
  if (Number(f.max) > 0) and.push({ price: { $lte: Number(f.max) } });
  if (f.sale) and.push({ compareAt: { $gt: 0 } });
  if (f.fresh) and.push({ fresh: true });

  const where = { $and: and };
  const total = await ProductModel.countDocuments(where);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(f.page)) || 1));
  const docs = await ProductModel.find(where)
    .sort(SORTS[f.sort ?? ""] ?? SORTS.best)
    .limit(page * PAGE_SIZE)
    .lean();
  return { products: docs.map((d) => plain<Product>(d)), total, page, pages };
}

/** Sizes and colours that exist in the live catalogue, for the filter panel. */
export async function getFacets() {
  await db();
  const [sizes, colors] = await Promise.all([
    ProductModel.distinct("variants.size", { active: true }),
    ProductModel.aggregate([
      { $match: { active: true } },
      { $unwind: "$colors" },
      { $group: { _id: "$colors.key", name: { $first: "$colors.name" }, hex: { $first: "$colors.hex" }, n: { $sum: 1 } } },
      { $sort: { n: -1, _id: 1 } },
    ]),
  ]);
  return {
    sizes: sizes as string[],
    colors: colors.map((c) => ({ key: c._id as string, name: c.name as Product["name"], hex: c.hex as string })),
  };
}

export async function getProduct(slug: string) {
  await db();
  const doc = await ProductModel.findOne({ slug, active: true }).lean();
  return doc ? plain<Product>(doc) : null;
}

export async function getProductsByIds(ids: string[]) {
  await db();
  const valid = ids.filter((id) => /^[a-f0-9]{24}$/.test(id)).slice(0, 60);
  const docs = await ProductModel.find({ _id: { $in: valid }, active: true }).lean();
  return docs.map((d) => plain<Product>(d));
}

export async function getRelated(p: Product) {
  await db();
  const gender = p.gender === "unisex" ? {} : { gender: { $in: [p.gender, "unisex"] } };
  // "Complete the look": other categories first.
  const docs = await ProductModel.find({ active: true, _id: { $ne: p.id }, category: { $ne: p.category }, ...gender })
    .sort({ sold: -1 })
    .limit(8)
    .lean();
  return docs.map((d) => plain<Product>(d));
}

export async function getReviews(productId: string) {
  await db();
  const docs = await ReviewModel.find({ productId, status: "approved" }).select("-orderNumber").sort({ createdAt: -1 }).limit(20).lean();
  return docs.map((d) => plain<Review>(d));
}
