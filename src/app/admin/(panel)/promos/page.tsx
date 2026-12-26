import type { Metadata } from "next";
import { PromoForm, PromoToggle } from "@/components/admin/promo-form";
import { Empty, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { date, money } from "@/lib/format";
import { plain, PromoModel } from "@/lib/models";
import type { Promo } from "@/lib/types";

export const metadata: Metadata = { title: "Discounts" };
export default async function Promos() {
  await requireAdmin();
  await db();
  const promos = (await PromoModel.find().sort({ _id: -1 }).lean()).map((d) => plain<Promo>(d));
  const now = new Date();
  return (
    <>
      <PageHead title="Discounts" />
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-lg bg-white">{!promos.length && <Empty>No codes yet.</Empty>}
          <ul className="divide-y divide-line">{promos.map((p) => { const over = (p.expiresAt && new Date(p.expiresAt) < now) || (p.maxUses !== null && p.used >= p.maxUses); return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4"><div className="min-w-0 flex-1"><p><b>{p.code}</b> <span className={`ms-2 text-sm font-semibold ${p.active && !over ? "text-ok" : "text-muted"}`}>{!p.active ? "Off" : over ? "Ended" : "Live"}</span></p><p className="text-muted">{p.type === "percent" ? `${p.value}% off` : p.type === "fixed" ? `${money(p.value)} off` : "Free delivery"}{p.minSubtotal > 0 && `, orders from ${money(p.minSubtotal)}`}{p.expiresAt && `, until ${date(p.expiresAt)}`}</p><p className="text-sm text-muted">Used {p.used}{p.maxUses !== null && ` of ${p.maxUses}`} times</p></div><PromoToggle id={p.id} active={p.active} /></li>); })}</ul></div>
        <PromoForm />
      </div>
    </>
  );
}
