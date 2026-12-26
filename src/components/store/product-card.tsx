"use client";
import { Heart, Plus, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import { useStore, useUi } from "@/lib/store";
import type { Product } from "@/lib/types";
import { useLang } from "./use-lang";

export function SaveButton({ id, className = "" }: { id: string; className?: string }) {
  const { t } = useLang();
  const saved = useStore((s) => s.saved.includes(id));
  const toggle = useStore((s) => s.toggleSaved);
  return <button className={`grid size-11 place-items-center ${className}`} onClick={() => toggle(id)} aria-pressed={saved} aria-label={saved ? t.unsave : t.save}><Heart className={`size-[1.35rem] ${saved ? "fill-sign text-sign" : ""}`} /></button>;
}

export function Price({ price, compareAt, className = "" }: { price: number; compareAt: number | null; className?: string }) {
  const { lang } = useLang();
  return (
    <span className={`flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className={`font-bold ${compareAt ? "text-sale" : ""}`}>{money(price, lang)}</span>
      {compareAt && <s className="text-[0.85em] text-muted">{money(compareAt, lang)}</s>}
    </span>
  );
}

export function ProductCard({ product: p, color: initial, priority }: { product: Product; color?: string; priority?: boolean }) {
  const { lang, t } = useLang();
  const [colorKey, setColor] = useState(initial);
  const [picking, setPicking] = useState(false);
  const add = useStore((s) => s.add);
  const open = useUi((s) => s.open);
  const color = p.colors.find((c) => c.key === colorKey) ?? p.colors[0];
  const variants = p.variants.filter((v) => v.color === color.key);
  const soldOut = p.variants.every((v) => v.stock < 1);
  const href = `/${lang}/product/${p.slug}${color === p.colors[0] ? "" : `?color=${color.key}`}`;

  const put = (size: string) => {
    add({ productId: p.id, slug: p.slug, name: p.name, color: color.key, colorName: color.name, size, qty: 1, price: p.price, image: color.images[0] });
    setPicking(false);
    open("cart");
  };

  return (
    <article className="group relative">
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-wash">
        <Link href={href} tabIndex={-1} aria-hidden>
          <Image src={color.images[0]} alt="" fill sizes="(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw" priority={priority} className={`object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none ${soldOut ? "opacity-60" : ""}`} />
        </Link>
        {(soldOut || p.compareAt || p.fresh) && (
          <span className={`absolute start-2 top-2 rounded px-2 py-1 text-sm font-semibold leading-tight ${soldOut ? "bg-white" : p.compareAt ? "bg-sale text-white" : "bg-sign text-white"}`}>
            {soldOut ? t.soldOut : p.compareAt ? <bdi dir="ltr">-{Math.round((1 - p.price / p.compareAt) * 100)}%</bdi> : t.new}
          </span>
        )}
        <SaveButton id={p.id} className="absolute end-1 top-1 rounded-full bg-white/85" />
        {!soldOut && !picking && (
          <button className="absolute bottom-2 end-2 grid size-11 place-items-center rounded-md bg-white shadow-md hover:bg-sign hover:text-white" aria-label={`${t.quickAdd}: ${p.name[lang]}`}
            onClick={() => (variants.length === 1 && variants[0].stock > 0 ? put(variants[0].size) : setPicking(true))}><Plus /></button>
        )}
        {picking && (
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1.5 bg-white/95 p-2" role="group" aria-label={t.chooseSize} onKeyDown={(e) => e.key === "Escape" && setPicking(false)}>
            {variants.map((v, i) => <button key={v.size} autoFocus={i === 0} disabled={v.stock < 1} onClick={() => put(v.size)} className="min-h-11 min-w-11 flex-1 rounded border border-ink/25 px-1 text-sm font-semibold enabled:hover:border-sign enabled:hover:bg-sign enabled:hover:text-white disabled:text-muted disabled:line-through disabled:opacity-50">{v.size}</button>)}
          </div>
        )}
      </div>
      <div className="pt-3">
        <h3 className="text-[0.95rem] font-medium leading-snug sm:text-base"><Link href={href}>{p.name[lang]}</Link></h3>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
          <Price price={p.price} compareAt={p.compareAt} />
          {p.reviewCount > 0 && <span className="flex items-center gap-1 text-sm text-muted"><Star className="size-3.5 fill-sun text-sun" aria-hidden />{p.rating.toFixed(1)} ({p.reviewCount})</span>}
        </div>
        {p.colors.length > 1 && (
          <div className="-ms-1.5 mt-1 flex" role="group" aria-label={t.colour}>
            {p.colors.map((c) => (
              <button key={c.key} onClick={() => setColor(c.key)} aria-label={c.name[lang]} aria-pressed={c === color} className="grid size-8 place-items-center">
                <span className={`size-5 rounded-full border border-ink/20 ${c === color ? "outline-2 outline-offset-2 outline-sign" : ""}`} style={{ background: c.hex }} />
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export function ProductRail({ products }: { products: Product[] }) {
  return <div className="rail -mx-4 px-4 scroll-px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">{products.map((p) => <div key={p.id} className="w-[46%] sm:w-[31%] lg:w-[calc(25%-0.95rem)]"><ProductCard product={p} /></div>)}</div>;
}
export const ProductGrid = ({ products, color }: { products: Product[]; color?: string }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 lg:gap-y-12">{products.map((p, i) => <ProductCard key={`${p.id}-${color ?? ""}`} product={p} color={color} priority={i < 2} />)}</div>
);
