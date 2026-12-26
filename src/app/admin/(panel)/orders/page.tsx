import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, escapeRegex, PageHead, Pager, SearchBox, Status, STATUS_LABEL, Tabs } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { governorate, normalizePhone } from "@/lib/egypt";
import { date, money } from "@/lib/format";
import { OrderModel, plain } from "@/lib/models";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Orders" };
const SIZE = 20;
const pieces = (o: Order) => { const n = o.items.reduce((s, i) => s + i.qty, 0); return n === 1 ? "1 item" : `${n} items`; };

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  await db();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const status = ORDER_STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : "";
  const re = new RegExp(escapeRegex(q), "i");
  const search = q ? { $or: [{ number: re }, { "customer.name": re }, { "customer.phone": normalizePhone(q) ?? re }] } : {};
  const where = { ...search, ...(status && { status }) };
  const [counts, total] = await Promise.all([OrderModel.aggregate([{ $match: search }, { $group: { _id: "$status", n: { $sum: 1 } } }]), OrderModel.countDocuments(where)]);
  const pages = Math.max(1, Math.ceil(total / SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const orders = (await OrderModel.find(where).sort({ createdAt: -1 }).skip((page - 1) * SIZE).limit(SIZE).lean()).map((d) => plain<Order>(d));
  const count = (s: string) => counts.find((c) => c._id === s)?.n ?? 0;
  const href = (s: string, p = 1) => `?${new URLSearchParams({ ...(s && { status: s }), ...(q && { q }), ...(p > 1 && { page: String(p) }) })}`;
  return (
    <>
      <PageHead title="Orders"><a className="btn-line" href="/api/admin/orders-csv" download><Download className="size-5" />Export CSV</a></PageHead>
      <SearchBox q={q} placeholder="Order number, name or phone" hidden={{ status }} />
      <Tabs current={status} items={[{ value: "", label: "All", href: href(""), count: counts.reduce((s, c) => s + c.n, 0) }, ...ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], href: href(s), count: count(s) }))]} />
      <div className="overflow-hidden rounded-lg bg-white">
        {!orders.length && <Empty>No orders here{q && ` for “${q}”`}.</Empty>}
        <ul className="divide-y divide-line">
          {orders.map((o) => (
            <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-wash md:grid-cols-[7rem_1.4fr_1fr_6rem_9rem_6.5rem] md:items-center">
              <b>{o.number}</b><span className="col-start-1 md:col-start-auto">{o.customer.name}<span className="block text-sm text-muted">{o.customer.phone}</span></span>
              <span className="col-start-1 text-muted md:col-start-auto">{governorate(o.customer.governorate)?.name.en}, {pieces(o)}</span>
              <span className="col-start-1 text-sm text-muted md:col-start-auto">{date(o.createdAt)}</span>
              <span className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto"><Status s={o.status} /></span><b className="col-start-2 row-start-2 text-end md:col-start-auto md:row-start-auto">{money(o.total)}</b>
            </Link></li>
          ))}
        </ul>
      </div>
      <Pager page={page} pages={pages} href={(p) => href(status, p)} />
    </>
  );
}
