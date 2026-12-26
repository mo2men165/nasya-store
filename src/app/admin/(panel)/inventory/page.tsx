import type { Metadata } from "next";
import Image from "next/image";
import { StockInput } from "@/components/admin/stock-input";
import { Empty, escapeRegex, PageHead, SearchBox, Tabs } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { plain, ProductModel } from "@/lib/models";
import type { Product } from "@/lib/types";

export const metadata: Metadata = { title: "Inventory" };
export default async function Inventory({ searchParams }: { searchParams: Promise<{ q?: string | string[]; show?: string }> }) {
  await requireAdmin();
  await db();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const show = sp.show === "low" || sp.show === "out" ? sp.show : "";
  const re = new RegExp(escapeRegex(q), "i");
  const products = (await ProductModel.find(q ? { $or: [{ "name.en": re }, { "name.ar": re }, { "variants.sku": re }] } : {}).sort({ "name.en": 1 }).lean()).map((d) => plain<Product>(d));
  const rows = products.flatMap((p) => p.colors.map((c) => ({ p, c, variants: p.variants.filter((v) => v.color === c.key) })));
  const limit = { low: 5, out: 1, "": Infinity };
  const match = (k: keyof typeof limit) => rows.filter((r) => k === "" || r.variants.some((v) => v.stock < limit[k]));
  const list = match(show);
  const href = (s: string) => `?${new URLSearchParams({ ...(s && { show: s }), ...(q && { q }) })}`;
  const units = rows.reduce((s, r) => s + r.variants.reduce((a, v) => a + v.stock, 0), 0);
  const value = rows.reduce((s, r) => s + r.variants.reduce((a, v) => a + v.stock * r.p.price, 0), 0);
  return (
    <>
      <PageHead title="Inventory"><p className="text-muted"><b className="text-ink">{units.toLocaleString("en-US")}</b> units, worth <b className="text-ink">EGP {value.toLocaleString("en-US")}</b> at store price</p></PageHead>
      <SearchBox q={q} placeholder="Product name or SKU" hidden={{ show }} />
      <Tabs current={show} items={([["", "Everything"], ["low", "Low or sold out"], ["out", "Sold out"]] as const).map(([v, label]) => ({ value: v, label, href: href(v), count: match(v).length }))} />
      <p className="mb-3 text-muted">Type a new count and press Enter. Yellow is under 5, red is sold out.</p>
      <div className="overflow-hidden rounded-lg bg-white">
        {!list.length && <Empty>Nothing here. {show && "Stock looks healthy."}</Empty>}
        <ul className="divide-y divide-line">{list.map(({ p, c, variants }) => (
          <li key={p.id + c.key} className="grid gap-4 px-5 py-4 md:grid-cols-[16rem_1fr] md:items-center">
            <div className="flex items-center gap-3"><Image src={c.images[0]} alt="" width={44} height={55} className="h-[55px] w-11 rounded bg-wash object-cover" /><div><b>{p.name.en}</b><p className="flex items-center gap-1.5 text-muted"><span className="size-3 rounded-full border border-ink/20" style={{ background: c.hex }} />{c.name.en}{!p.active && " (hidden)"}</p></div></div>
            <div className="flex flex-wrap gap-2">{variants.map((v) => <StockInput key={v.size} productId={p.id} color={c.key} size={v.size} stock={v.stock} label={`${p.name.en}, ${c.name.en}`} />)}</div>
          </li>))}</ul>
      </div>
    </>
  );
}
