import { Star } from "lucide-react";
import type { Metadata } from "next";
import { ReviewButtons } from "@/components/admin/review-buttons";
import { Empty, PageHead, Tabs } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { plain, ReviewModel } from "@/lib/models";
import type { Review } from "@/lib/types";

export const metadata: Metadata = { title: "Reviews" };
export default async function Reviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  await db();
  const s = (await searchParams).status;
  const status = s === "approved" || s === "rejected" ? s : "pending";
  const list = (await ReviewModel.find({ status }).sort({ createdAt: -1 }).limit(100).lean()).map((d) => plain<Review & { orderNumber: string }>(d));
  return (
    <>
      <PageHead title="Reviews" />
      <Tabs current={status} items={[["pending", "Waiting"], ["approved", "Published"], ["rejected", "Rejected"]].map(([value, label]) => ({ value, label, href: `?status=${value}` }))} />
      <div className="rounded-lg bg-white">{!list.length && <Empty>Nothing here.</Empty>}
        <ul className="divide-y divide-line">{list.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-4 px-5 py-4"><div className="min-w-60 flex-1"><p className="flex flex-wrap items-center gap-x-2"><span className="flex items-center gap-1 font-bold"><Star className="size-4 fill-sun text-sun" aria-label="Rating" />{r.rating}</span><b>{r.productName.en}</b></p><p className="my-1" dir="auto">{r.body}</p><p className="text-sm text-muted">{r.name}, {r.orderNumber}, {date(r.createdAt)}</p></div><ReviewButtons id={r.id} status={r.status} /></li>)}</ul></div>
    </>
  );
}
