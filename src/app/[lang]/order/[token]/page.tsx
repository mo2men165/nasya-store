import { Check, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderItems } from "@/components/store/checkout-form";
import { db } from "@/lib/db";
import { governorate, waLink } from "@/lib/egypt";
import { date, money } from "@/lib/format";
import { asLang, dict, STATUS_NAMES } from "@/lib/i18n";
import { OrderModel, plain } from "@/lib/models";
import { getSettings } from "@/lib/settings";
import type { Order, OrderStatus } from "@/lib/types";

export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };
const PATH: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];

export default async function OrderPage({ params, searchParams }: { params: Promise<{ lang: string; token: string }>; searchParams: Promise<{ new?: string }> }) {
  const { lang: raw, token } = await params;
  const lang = asLang(raw);
  const t = dict(lang);
  await db();
  const doc = await OrderModel.findOne({ token }).select("-adminNote").lean();
  if (!doc) notFound();
  const o = plain<Order>(doc);
  const settings = await getSettings();
  const isNew = (await searchParams).new === "1";
  const stopped = o.status === "cancelled" || o.status === "refused";
  const steps = stopped ? o.history.map((h) => h.status) : PATH;
  const gov = governorate(o.customer.governorate);
  const zone = gov && settings.zones[gov.zone];
  const day = (n: number) => date(new Date(+new Date(o.createdAt) + n * 86400000), lang);
  return (
    <div className="wrap max-w-5xl pt-8 lg:pt-14">
      <h1 className="text-[2rem] lg:text-5xl">{isNew ? t.thanks(o.customer.name.split(" ")[0]) : `${t.order} ${o.number}`}</h1>
      <p className="mt-2 text-lg">{isNew ? t.orderPlaced : date(o.createdAt, lang, true)}</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <div className="sign w-full px-6 py-6"><span className="text-sm font-medium">{t.orderNumber}</span><span dir="ltr" className="text-4xl font-extrabold">{o.number}</span></div>
          <ol className="mt-8">
            {steps.map((s, i) => {
              const at = o.history.find((h) => h.status === s)?.at;
              return (
                <li key={s} className="relative flex gap-4 pb-7 last:pb-0" aria-current={s === o.status ? "step" : undefined}>
                  {i < steps.length - 1 && <span className={`absolute start-[0.95rem] top-8 h-[calc(100%-2rem)] w-0.5 ${o.history.some((h) => h.status === steps[i + 1]) ? "bg-sign" : "bg-line"}`} />}
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${at ? "bg-sign text-white" : "border-2 border-line"}`}>{at && <Check className="size-4" />}</span>
                  <div className="pt-0.5"><p className={at ? "font-semibold" : "text-muted"}>{STATUS_NAMES[s][lang]}</p><p className="text-sm text-muted">{at ? date(at, lang, true) : s === "delivered" && zone ? `${t.expected} ${day(zone.minDays)} – ${day(zone.maxDays)}` : ""}</p></div>
                </li>
              );
            })}
          </ol>
          <a className="btn-line mt-8 w-full" href={waLink(settings.whatsapp, t.waOrder(o.number))}><MessageCircle className="size-5" />{t.orderHelp}</a>
          <p className="mt-3 text-sm text-muted">{t.keepLink}</p>
        </div>
        <div>
          <OrderItems items={o.items} />
          <dl className="space-y-2 border-t border-line pt-4">
            <div className="flex justify-between"><dt>{t.subtotal}</dt><dd>{money(o.subtotal, lang)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between text-ok"><dt>{t.discount} ({o.promoCode})</dt><dd>-{money(o.discount, lang)}</dd></div>}
            <div className="flex justify-between"><dt>{t.delivery}</dt><dd>{o.shipping ? money(o.shipping, lang) : t.free}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-xl font-bold"><dt>{stopped || o.status === "delivered" ? t.total : t.payOnDelivery}</dt><dd>{money(o.total, lang)}</dd></div>
          </dl>
          <h2 className="mt-8 text-lg">{t.deliveringTo}</h2>
          <p className="mt-1">{o.customer.name}<br />{o.customer.address}, {o.customer.city}, {gov?.name[lang]}<br /><span dir="ltr">{o.customer.phone}</span></p>
        </div>
      </div>
    </div>
  );
}
