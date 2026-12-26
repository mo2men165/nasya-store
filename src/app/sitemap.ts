import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { db } from "@/lib/db";
import { ProductModel } from "@/lib/models";
import { CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await db();
  const products = await ProductModel.find({ active: true }).select("slug updatedAt").lean();
  const paths = ["", "/shop", ...CATEGORIES.map((c) => `/shop?category=${c}`), "/info/shipping", "/info/sizes", "/info/faq", "/info/contact"];
  return ["en", "ar"].flatMap((l) => [...paths.map((p) => ({ url: `${BRAND.url}/${l}${p}` })), ...products.map((p) => ({ url: `${BRAND.url}/${l}/product/${p.slug}`, lastModified: p.updatedAt }))]);
}
