"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { Product } from "@/lib/types";
import { ProductGrid } from "./product-card";
import { useLang } from "./use-lang";

export function SavedList() {
  const { lang, t } = useLang();
  const saved = useStore((s) => s.saved);
  const [products, setProducts] = useState<Product[] | null>(null);
  useEffect(() => {
    void Promise.resolve(useStore.persist.rehydrate()).then(async () => {
      const ids = useStore.getState().saved;
      try { setProducts(ids.length ? await (await fetch(`/api/products?ids=${ids.join(",")}`)).json() : []); } catch { setProducts([]); }
    });
  }, []);
  if (!products) return <div className="h-80" aria-busy />;
  const list = saved.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p);
  if (!list.length) return <div className="grid justify-items-center gap-2 py-20 text-center"><h2 className="text-2xl">{t.savedEmpty}</h2><p className="mb-4 max-w-sm text-muted">{t.savedEmptyBody}</p><Link href={`/${lang}/shop`} className="btn">{t.startShopping}</Link></div>;
  return <ProductGrid products={list} />;
}
