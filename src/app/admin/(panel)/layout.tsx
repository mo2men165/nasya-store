import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/nav";
import { Logo } from "@/components/store/logo";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { OrderModel, ReviewModel } from "@/lib/models";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  await db();
  const [pending, reviews] = await Promise.all([OrderModel.countDocuments({ status: "pending" }), ReviewModel.countDocuments({ status: "pending" })]);
  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="no-print sticky top-0 z-20 flex flex-col border-b border-line bg-white lg:h-dvh lg:border-b-0 lg:border-e lg:p-4"><div className="px-4 py-2.5 lg:px-0 lg:pb-6 lg:pt-1"><Logo /></div><AdminNav pending={pending} reviews={reviews} /></aside>
      <main className="mx-auto w-full min-w-0 max-w-[1240px] p-4 pb-16 sm:p-6 lg:p-9">{children}</main>
    </div>
  );
}
