import Image from "next/image";
import Link from "next/link";
import { SalesChart, type Day } from "@/components/admin/sales-chart";
import { Card, PageHead, Status, Tabs } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { governorate } from "@/lib/egypt";
import { date, money } from "@/lib/format";
import { OrderModel, plain, ProductModel } from "@/lib/models";
import type { Order } from "@/lib/types";

const TZ = "Africa/Cairo";
const LIVE = { status: { $nin: ["cancelled", "refused"] } };
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export default async function Overview({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  await db();
  const n = (await searchParams).days === "7" ? 7 : 30;
  const now = new Date();
  // Calendar days in Cairo, built from noon UTC so a clock change can never skip or repeat one.
  const noon = new Date(`${dayKey(now)}T12:00:00Z`).getTime();
  const keys = Array.from({ length: n }, (_, i) => new Date(noon - (n - 1 - i) * 86400000).toISOString().slice(0, 10));
  const since = new Date(noon - (n + 1) * 86400000);
  const inRange = { $expr: { $in: [{ $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: TZ } }, keys] }, createdAt: { $gte: since } };

  const [byDay, top, places, outcomes, recent, low, pending, confirmed] = await Promise.all([
    OrderModel.aggregate([{ $match: { ...LIVE, ...inRange } }, { $group: { _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: TZ } }, total: { $sum: "$total" }, orders: { $sum: 1 } } }]),
    OrderModel.aggregate([{ $match: { ...LIVE, ...inRange } }, { $unwind: "$items" }, { $group: { _id: "$items.productId", name: { $first: "$items.name.en" }, image: { $first: "$items.image" }, qty: { $sum: "$items.qty" }, total: { $sum: { $multiply: ["$items.qty", "$items.price"] } } } }, { $sort: { qty: -1, total: -1 } }, { $limit: 5 }]),
    OrderModel.aggregate([{ $match: { ...LIVE, ...inRange } }, { $group: { _id: "$customer.governorate", orders: { $sum: 1 } } }, { $sort: { orders: -1, _id: 1 } }, { $limit: 5 }]),
    OrderModel.aggregate([{ $match: { ...inRange, status: { $in: ["delivered", "refused"] } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    OrderModel.find().sort({ createdAt: -1 }).limit(6).lean(),
    ProductModel.aggregate([{ $match: { active: true } }, { $unwind: "$variants" }, { $match: { "variants.stock": { $lt: 5 } } }, { $count: "n" }]),
    OrderModel.countDocuments({ status: "pending" }), OrderModel.countDocuments({ status: "confirmed" }),
  ]);

  const map = new Map(byDay.map((d) => [d._id, d]));
  const days: Day[] = keys.map((k) => ({ day: k, label: date(`${k}T12:00:00Z`), total: map.get(k)?.total ?? 0, orders: map.get(k)?.orders ?? 0 }));
  const sales = days.reduce((s, d) => s + d.total, 0), orders = days.reduce((s, d) => s + d.orders, 0);
  const got = (s: string) => outcomes.find((o) => o._id === s)?.n ?? 0;
  const arrived = got("delivered") + got("refused");
  const todo = [[pending, "orders to confirm", "/admin/orders?status=pending"], [confirmed, "orders to ship", "/admin/orders?status=confirmed"], [low[0]?.n ?? 0, "sizes low or sold out", "/admin/inventory?show=low"]] as const;
  const stats = [["Sales", money(sales)], ["Orders", String(orders)], ["Average order", orders ? money(sales / orders) : "–"], ["Refused at door", arrived ? `${Math.round((got("refused") / arrived) * 100)}%` : "–"]];

  return (
    <>
      <PageHead title="Overview" />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {todo.map(([count, label, href]) => <Link key={label} href={href} className={`flex items-center gap-3 rounded-lg p-4 font-medium ${count ? "bg-sign text-white hover:bg-sign-deep" : "bg-white"}`}><span className="text-3xl font-extrabold">{count}</span>{label}</Link>)}
      </div>
      <Tabs current={String(n)} items={[{ value: "7", label: "Last 7 days", href: "?days=7" }, { value: "30", label: "Last 30 days", href: "?days=30" }]} />
      <Card>
        <dl className="mb-8 grid grid-cols-2 gap-5 lg:grid-cols-4">{stats.map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}</dl>
        <SalesChart days={days} />
        <p className="mt-3 text-sm text-muted">Cancelled and refused orders are left out of sales.</p>
      </Card>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card><h2 className="mb-3 text-lg">Top products</h2><ul className="divide-y divide-line">{top.map((p) => <li key={p._id}><Link href={`/admin/products/${p._id}`} className="flex items-center gap-3 py-2.5"><Image src={p.image} alt="" width={40} height={50} className="h-[50px] w-10 rounded bg-wash object-cover" /><span className="flex-1 font-medium">{p.name}</span><span className="text-muted">{p.qty} sold</span><span className="w-24 text-end font-semibold">{money(p.total)}</span></Link></li>)}</ul></Card>
        <Card><h2 className="mb-3 text-lg">Orders by governorate</h2><ul className="space-y-4">{places.map((p) => <li key={p._id}><div className="flex justify-between"><span>{governorate(p._id)?.name.en ?? p._id}</span><b>{p.orders}</b></div><div className="mt-1 h-2 rounded-e bg-sign" style={{ width: `${(p.orders / places[0].orders) * 100}%` }} /></li>)}</ul></Card>
      </div>
      <Card className="mt-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="text-lg">Latest orders</h2><Link className="link" href="/admin/orders">All orders</Link></div>
        <ul className="divide-y divide-line">{recent.map((d) => plain<Order>(d)).map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"><b className="w-24">{o.number}</b><span className="min-w-32 flex-1">{o.customer.name}</span><Status s={o.status} /><span className="w-24 text-end font-semibold">{money(o.total)}</span></Link></li>)}</ul>
      </Card>
    </>
  );
}
