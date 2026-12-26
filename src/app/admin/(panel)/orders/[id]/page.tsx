import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import { isValidObjectId } from "mongoose";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions, OrderNote } from "@/components/admin/order-actions";
import { Card, PageHead, Status, STATUS_LABEL } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { db } from "@/lib/db";
import { governorate, waLink } from "@/lib/egypt";
import { date, money } from "@/lib/format";
import { OrderModel, plain } from "@/lib/models";
import type { Order } from "@/lib/types";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const doc = await OrderModel.findById(id).lean();
  if (!doc) notFound();
  const o = plain<Order>(doc);
  const c = o.customer;
  const past = await OrderModel.aggregate([{ $match: { "customer.phone": c.phone, _id: { $ne: doc._id } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]);
  const n = past.reduce((s, p) => s + p.n, 0), refused = past.find((p) => p._id === "refused")?.n ?? 0;
  const link = `${BRAND.url}/${o.lang}/order/${o.token}`;
  const text = o.lang === "ar"
    ? `أهلًا ${c.name}! معاك ${BRAND.ar}. بنأكّد الأوردر رقم ${o.number} بإجمالي ${money(o.total, "ar")}. تمام كده؟\nتقدر تتابعه من هنا: ${link}`
    : `Hi ${c.name}! This is ${BRAND.en}, confirming your order ${o.number} for ${money(o.total)}. All good?\nFollow it here: ${link}`;
  const row = (k: string, v: string, cls = "") => <div className={`flex justify-between ${cls}`}><dt>{k}</dt><dd>{v}</dd></div>;
  return (
    <>
      <Link href="/admin/orders" className="no-print mb-3 inline-flex min-h-10 items-center gap-2 text-muted hover:text-ink"><ArrowLeft className="size-4" />Orders</Link>
      <PageHead title={`Order ${o.number}`}><Status s={o.status} /></PageHead>
      <OrderActions id={o.id} status={o.status} />
      <div className="mt-3 grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <h2 className="text-lg">Items</h2>
          <ul className="divide-y divide-line">{o.items.map((i, k) => <li key={k} className="flex items-center gap-4 py-3"><Image src={i.image} alt="" width={52} height={65} className="h-[65px] w-[52px] rounded bg-wash object-cover" /><div className="min-w-0 flex-1"><p className="font-semibold">{i.name.en}</p><p className="text-muted">{i.colorName.en}, {i.size} × {i.qty}</p><p className="break-words text-xs text-muted">{i.sku}</p></div><b>{money(i.price * i.qty)}</b></li>)}</ul>
          <dl className="space-y-1.5 border-t border-line pt-4">{row("Subtotal", money(o.subtotal))}{o.discount > 0 && row(`Discount (${o.promoCode})`, `-${money(o.discount)}`)}{row("Delivery", o.shipping ? money(o.shipping) : "Free")}{row(o.status === "delivered" ? "Collected" : "Cash to collect", money(o.total), "pt-2 text-xl font-bold")}</dl>
        </Card>
        <div className="space-y-4">
          <Card>
            <h2 className="mb-2 text-lg">Customer</h2>
            <p className="font-semibold">{c.name}</p><p>{c.phone}{c.altPhone && ` / ${c.altPhone}`}</p>
            <p className="mt-2">{c.address}<br />{c.city}, {governorate(c.governorate)?.name.en}</p>
            {c.notes && <p className="mt-2 rounded bg-sun/15 p-2.5">{c.notes}</p>}
            <p className={`mt-3 text-sm ${refused ? "font-semibold text-sale" : "text-muted"}`}>{n ? `${n} other ${n === 1 ? "order" : "orders"}${refused ? `, ${refused} refused at the door` : ""}` : "First order"}</p>
            <div className="no-print mt-4 grid grid-cols-2 gap-2"><a className="btn-line !px-3" href={waLink(c.phone, text)} target="_blank" rel="noreferrer"><MessageCircle className="size-5" />WhatsApp</a><a className="btn-line !px-3" href={`tel:${c.phone}`}><Phone className="size-5" />Call</a></div>
          </Card>
          <Card className="no-print"><h2 className="mb-2 text-lg">Timeline</h2><ol className="space-y-1.5">{o.history.map((h, i) => <li key={i} className="flex justify-between gap-4"><span>{h.status === "pending" ? "Placed" : h.status === "confirmed" ? "Confirmed" : STATUS_LABEL[h.status]}</span><span className="text-muted">{date(h.at, "en", true)}</span></li>)}</ol></Card>
          <Card className="no-print"><OrderNote id={o.id} note={o.adminNote} /></Card>
        </div>
      </div>
    </>
  );
}
