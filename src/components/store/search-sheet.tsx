"use client";
import { Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { money } from "@/lib/format";
import { CATEGORY_NAMES } from "@/lib/i18n";
import { useUi } from "@/lib/store";
import { CATEGORIES, type Product } from "@/lib/types";
import { Sheet } from "../sheet";
import { useLang } from "./use-lang";

export function SearchSheet() {
  const { lang, t } = useLang();
  const router = useRouter();
  const { panel, open } = useUi();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ q: string; products: Product[]; total: number } | null>(null);
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal });
        if (r.ok) setRes({ q: term, ...(await r.json()) });
      } catch { /* superseded by a newer keystroke, or offline: keep the last results */ }
    }, 200);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [term]);

  const all = `/${lang}/shop?q=${encodeURIComponent(term)}`;
  const close = () => open(null);
  const show = term.length >= 2 ? res : null;
  return (
    <Sheet open={panel === "search"} onClose={close} title={t.search} closeLabel={t.close}>
      <form role="search" className="relative p-4" onSubmit={(e) => { e.preventDefault(); if (term) { router.push(all); close(); } }}>
        <Search className="pointer-events-none absolute start-7 top-1/2 size-5 -translate-y-1/2 text-muted" />
        <input autoFocus type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t.search} className="field !ps-11" />
      </form>
      {!show && (
        <ul className="flex flex-wrap gap-2 px-4">
          {CATEGORIES.map((c) => <li key={c}><Link onClick={close} href={`/${lang}/shop?category=${c}`} className="inline-block rounded-md bg-wash px-4 py-2.5 font-medium hover:bg-line">{CATEGORY_NAMES[c][lang]}</Link></li>)}
        </ul>
      )}
      {show && show.products.length === 0 && show.q === term && <p className="px-5 py-3 text-muted">{t.noResults}</p>}
      <ul aria-live="polite">
        {show?.products.map((p) => (
          <li key={p.id}>
            <Link href={`/${lang}/product/${p.slug}`} onClick={close} className="flex items-center gap-4 px-4 py-2 hover:bg-wash">
              <Image src={p.colors[0].images[0]} alt="" width={64} height={80} className="h-20 w-16 rounded bg-wash object-cover" />
              <span><span className="block font-medium">{p.name[lang]}</span><span className="text-muted">{money(p.price, lang)}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {!!show?.total && <Link href={all} onClick={close} className="link inline-block p-5">{t.viewAll} ({show.total})</Link>}
    </Sheet>
  );
}
