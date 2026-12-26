import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
export default async function NewProduct() { await requireAdmin(); return <ProductForm />; }
