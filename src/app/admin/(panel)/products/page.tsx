import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Empty, escapeRegex, PageHead, SearchBox } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { CATEGORY_NAMES } from "@/lib/i18n";
import { plain, ProductModel } from "@/lib/models";
import type { Product } from "@/lib/types";

export const metadata: Metadata = { title: "Products" };
export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await requireAdmin();
  await db();
  const q = String((await searchParams).q ?? "").trim();
  const re = new RegExp(escapeRegex(q), "i");
  const list = (await ProductModel.find(q ? { $or: [{ "name.en": re }, { "name.ar": re }] } : {}).sort({ createdAt: -1 }).lean()).map((d) => plain<Product>(d));
  return (
    <>
      <PageHead title="Products"><Link className="btn" href="/admin/products/new"><Plus className="size-5" />Add product</Link></PageHead>
      <SearchBox q={q} placeholder="Product name" />
      <div className="overflow-hidden rounded-lg bg-white">
        {!list.length && <Empty>{q ? `No products match “${q}”.` : "No products yet. Add your first one."}</Empty>}
        <ul className="divide-y divide-line">
          {list.map((p) => { const stock = p.variants.reduce((s, v) => s + v.stock, 0); return (
            <li key={p.id}><Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-wash">
              <Image src={p.colors[0].images[0]} alt="" width={48} height={60} className="h-[60px] w-12 rounded bg-wash object-cover" />
              <span className="min-w-0 flex-1"><b className="block">{p.name.en}</b><span className="text-muted">{CATEGORY_NAMES[p.category].en}, {p.gender}</span></span>
              {!p.active && <span className="rounded bg-line px-2 py-0.5 text-sm font-semibold">Hidden</span>}
              <span className={`hidden w-28 sm:block ${stock ? "text-muted" : "font-semibold text-sale"}`}>{stock} in stock</span><span className="hidden w-20 text-muted md:block">{p.sold} sold</span><b className={`w-24 text-end ${p.compareAt ? "text-sale" : ""}`}>{money(p.price)}</b>
            </Link></li>); })}
        </ul>
      </div>
    </>
  );
}
