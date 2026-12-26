"use client";
import { Heart, House, Menu, Search, ShoppingBag, Store, Truck } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { CATEGORY_NAMES } from "@/lib/i18n";
import { useStore, useUi } from "@/lib/store";
import { CATEGORIES, type Text } from "@/lib/types";
import { Sheet } from "../sheet";
import { CartSheet } from "./cart-sheet";
import { Logo } from "./logo";
import { SearchSheet } from "./search-sheet";
import { useLang } from "./use-lang";

function LangLink({ className }: { className?: string }) {
  const { lang, t } = useLang();
  const path = usePathname();
  const qs = useSearchParams().toString();
  const next = lang === "ar" ? "en" : "ar";
  return (
    // A full page load, because <html lang dir> changes with it.
    <a href={`/${next}${path.slice(3)}${qs ? `?${qs}` : ""}`} hrefLang={next} lang={next} className={className} onClick={() => { document.cookie = `lang=${next};path=/;max-age=31536000;samesite=lax`; }}>
      {t.other}
    </a>
  );
}

const Badge = ({ n }: { n: number }) =>
  n > 0 ? <span className="absolute -end-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-sign px-1 text-xs font-bold text-white">{n}</span> : null;

export function Header({ announcements }: { announcements: Text[] }) {
  const { lang, t } = useLang();
  const path = usePathname();
  const { panel, open } = useUi();
  const count = useStore((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const savedCount = useStore((s) => s.saved.length);

  useEffect(() => { void useStore.persist.rehydrate(); }, []);
  useEffect(() => { useUi.getState().open(null); }, [path]);

  const nav = [
    { href: `/${lang}/shop?fresh=1&sort=new`, label: t.newIn }, { href: `/${lang}/shop?gender=men`, label: t.men }, { href: `/${lang}/shop?gender=women`, label: t.women },
    { href: `/${lang}/shop`, label: t.all }, { href: `/${lang}/shop?sale=1`, label: t.sale, sale: true },
  ];
  const focused = path.includes("/checkout");
  const hideTabs = focused || path.includes("/product/");

  return (
    <>
      {announcements.length > 0 && (
        <div className="bg-ink text-sm text-white">
          <ul className="wrap flex justify-center gap-10 py-2 font-medium">
            {announcements.map((a, i) => <li key={i} className={i ? "hidden md:block" : ""}>{a[lang]}</li>)}
          </ul>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="wrap grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 lg:h-[4.5rem]">
          <div className="-ms-2 flex items-center">
            <button className="icon-btn lg:hidden" onClick={() => open("menu")} aria-label={t.menu}><Menu /></button>
            <nav className="hidden items-center lg:flex">
              {nav.map((n) => <Link key={n.href} href={n.href} className={`rounded-md px-3 py-2.5 font-medium hover:bg-wash ${n.sale ? "text-sale" : ""}`}>{n.label}</Link>)}
            </nav>
          </div>
          <Link href={`/${lang}`} aria-label={`${t.home}`}><Logo /></Link>
          <div className="-me-2 flex items-center justify-end">
            <Link href={`/${lang}/track`} className="hidden rounded-md px-3 py-2.5 font-medium hover:bg-wash xl:block">{t.track}</Link>
            <Suspense><LangLink className="hidden rounded-md px-3 py-2.5 font-medium hover:bg-wash sm:block" /></Suspense>
            <button className="icon-btn" onClick={() => open("search")} aria-label={t.search}><Search /></button>
            <Link href={`/${lang}/saved`} className="icon-btn !hidden lg:!inline-grid" aria-label={t.saved}><Heart /><Badge n={savedCount} /></Link>
            <button className="icon-btn" onClick={() => open("cart")} aria-label={`${t.cart} (${count})`}><ShoppingBag /><Badge n={count} /></button>
          </div>
        </div>
      </header>

      {!hideTabs && (
        <nav aria-label={t.menu} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] text-xs font-medium lg:hidden">
          {([[`/${lang}`, House, t.home], [`/${lang}/shop`, Store, t.shop], ["search", Search, t.search], [`/${lang}/saved`, Heart, t.saved], ["cart", ShoppingBag, t.cart]] as const).map(([to, Icon, label]) => {
            const cls = `flex min-h-14 flex-col items-center justify-center gap-0.5 ${path === to ? "text-sign" : ""}`;
            const inner = <><span className="relative px-1"><Icon className="size-[1.35rem]" />{to === "cart" && <span className="absolute -end-2 -top-2"><Badge n={count} /></span>}</span>{label}</>;
            return to.startsWith("/") ? <Link key={to} href={to} className={cls} aria-current={path === to ? "page" : undefined}>{inner}</Link> : <button key={to} className={cls} onClick={() => open(to as "cart")}>{inner}</button>;
          })}
        </nav>
      )}

      <Sheet open={panel === "menu"} onClose={() => open(null)} title={t.menu} closeLabel={t.close} side="start">
        <nav className="p-5" onClick={(e) => (e.target as HTMLElement).closest("a") && open(null)}>
          <ul className="space-y-1 text-2xl font-bold">
            {nav.map((n) => <li key={n.href}><Link href={n.href} className={`block py-2 ${n.sale ? "text-sale" : ""}`}>{n.label}</Link></li>)}
          </ul>
          <ul className="mt-5 border-t border-line pt-4">
            {CATEGORIES.map((c) => <li key={c}><Link href={`/${lang}/shop?category=${c}`} className="block py-2.5">{CATEGORY_NAMES[c][lang]}</Link></li>)}
          </ul>
          <ul className="mt-4 border-t border-line pt-4">
            <li><Link href={`/${lang}/track`} className="flex items-center gap-3 py-2.5"><Truck className="size-5" />{t.track}</Link></li>
            <li><Link href={`/${lang}/info/contact`} className="block py-2.5">{t.contactUs}</Link></li>
            <li><Suspense><LangLink className="block py-2.5 font-semibold text-sign" /></Suspense></li>
          </ul>
        </nav>
      </Sheet>
      <SearchSheet />
      <CartSheet />
    </>
  );
}
