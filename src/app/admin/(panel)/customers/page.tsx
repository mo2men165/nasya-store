import type { Metadata } from "next";
import Link from "next/link";
import { Empty, escapeRegex, PageHead, Pager, SearchBox } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { governorate } from "@/lib/egypt";
import { date, money } from "@/lib/format";
import { OrderModel } from "@/lib/models";

export const metadata: Metadata = { title: "Customers" };
const SIZE = 25;
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string }> }) {
  await requireAdmin();
  await db();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const re = new RegExp(escapeRegex(q), "i");
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const dead = { $in: ["$status", ["cancelled", "refused"]] };
  const [res] = await OrderModel.aggregate([
    ...(q ? [{ $match: { $or: [{ "customer.name": re }, { "customer.phone": re }] } }] : []),
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$customer.phone", name: { $first: "$customer.name" }, gov: { $first: "$customer.governorate" }, last: { $first: "$createdAt" }, orders: { $sum: 1 }, spent: { $sum: { $cond: [dead, 0, "$total"] } }, refused: { $sum: { $cond: [{ $eq: ["$status", "refused"] }, 1, 0] } } } },
    { $sort: { spent: -1, _id: 1 } },
    { $facet: { rows: [{ $skip: (page - 1) * SIZE }, { $limit: SIZE }], total: [{ $count: "n" }] } },
  ]);
  const total = res.total[0]?.n ?? 0;
  return (
    <>
      <PageHead title="Customers"><p className="text-muted">{total} people, grouped by phone number</p></PageHead>
      <SearchBox q={q} placeholder="Name or phone" />
      <div className="overflow-hidden rounded-lg bg-white">{!res.rows.length && <Empty>No customers found.</Empty>}
        <ul className="divide-y divide-line">{res.rows.map((c: { _id: string; name: string; gov: string; last: Date; orders: number; spent: number; refused: number }) => (
          <li key={c._id}><Link href={`/admin/orders?q=${c._id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-5 py-3 hover:bg-wash md:grid-cols-[1.3fr_1fr_1fr_1fr_7rem]">
            <span><b className="block">{c.name}</b><span className="text-muted">{c._id}</span></span><span className="hidden md:block">{governorate(c.gov)?.name.en}</span><span className="hidden text-muted md:block">Last order {date(c.last)}</span>
            <span className="col-start-1 text-sm md:col-start-auto md:text-base">{c.orders} {c.orders === 1 ? "order" : "orders"}{c.refused > 0 && <span className="font-semibold text-sale">, {c.refused} refused</span>}</span><b className="col-start-2 row-start-1 text-end md:col-start-auto md:row-start-auto">{money(c.spent)}</b>
          </Link></li>))}</ul></div>
      <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`} />
    </>
  );
}
