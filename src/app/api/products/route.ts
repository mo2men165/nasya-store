import { getProductsByIds } from "@/lib/catalog";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean);
  return Response.json(ids.length ? await getProductsByIds(ids) : []);
}
