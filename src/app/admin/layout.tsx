import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { alexandria } from "@/lib/fonts";
import "../globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: `${BRAND.en} admin`, template: `%s | ${BRAND.en} admin` }, robots: { index: false } };
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <html lang="en" dir="ltr" className={alexandria.variable}><body className="bg-wash text-[0.95rem]">{children}</body></html>;
}
