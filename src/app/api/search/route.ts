import { findProducts } from "@/lib/catalog";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return Response.json({ products: [], total: 0 });
  const { products, total } = await findProducts({ q });
  return Response.json({ products: products.slice(0, 6), total });
}
