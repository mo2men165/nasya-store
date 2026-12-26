"use client";
import Link from "next/link";
import { useLang } from "@/components/store/use-lang";

export default function NotFound() {
  const { lang, t } = useLang();
  return <div className="wrap grid justify-items-center gap-4 py-24 text-center"><p className="sign px-10 py-5 text-6xl font-extrabold">404</p><h1 className="mt-3 text-3xl">{t.notFound}</h1><p className="text-muted">{t.notFoundBody}</p><Link href={`/${lang}/shop`} className="btn">{t.all}</Link></div>;
}
