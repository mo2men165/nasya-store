import { isValidObjectId } from "mongoose";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { plain, ProductModel } from "@/lib/models";
import type { Product } from "@/lib/types";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const doc = await ProductModel.findById(id).lean();
  if (!doc) notFound();
  const product = plain<Product & { updatedAt: string }>(doc);
  // Remount after a save so the form's starting stock matches the database again.
  return <ProductForm key={product.updatedAt} product={product} />;
}
