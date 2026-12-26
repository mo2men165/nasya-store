"use client";
import { Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { quoteCart } from "@/actions/shop";
import { money } from "@/lib/format";
import { useStore, useUi, type CartItem } from "@/lib/store";
import type { Quote } from "@/lib/types";
import { Sheet } from "../sheet";
import { useLang } from "./use-lang";

export const toLines = (items: CartItem[]) => items.map(({ productId, color, size, qty }) => ({ productId, color, size, qty }));
export const lineKey = (l: { productId: string; color: string; size: string }) => `${l.productId}|${l.color}|${l.size}`;

export function CartRow({ item, stock }: { item: CartItem; stock?: number }) {
  const { lang, t } = useLang();
  const setQty = useStore((s) => s.setQty);
  return (
    <li className="flex gap-4 py-4">
      <Link href={`/${lang}/product/${item.slug}`} className="shrink-0"><Image src={item.image} alt="" width={88} height={110} className="h-[110px] w-[88px] rounded bg-wash object-cover" /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <Link href={`/${lang}/product/${item.slug}`} className="font-semibold leading-snug">{item.name[lang]}</Link>
          <span className="shrink-0 font-semibold">{money(item.price * item.qty, lang)}</span>
        </div>
        <span className="text-sm text-muted">{item.colorName[lang]}{lang === "ar" ? "، " : ", "}{item.size}</span>
        {stock !== undefined && stock < item.qty && <span className="text-sm font-semibold text-sale">{t.stockOnly(stock)}</span>}
        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-center rounded-md border border-line">
            <button className="grid size-10 place-items-center" onClick={() => setQty(item, item.qty - 1)} aria-label={t.less}><Minus className="size-4" /></button>
            <span className="w-7 text-center font-semibold" aria-live="polite">{item.qty}</span>
            <button className="grid size-10 place-items-center disabled:opacity-30" disabled={item.qty >= Math.min(10, stock ?? 10)} onClick={() => setQty(item, item.qty + 1)} aria-label={t.more}><Plus className="size-4" /></button>
          </div>
          <button className="min-h-10 text-sm text-muted underline underline-offset-4" onClick={() => setQty(item, 0)}>{t.remove}</button>
        </div>
      </div>
    </li>
  );
}

export function FreeShipping({ quote }: { quote: Quote }) {
  const { lang, t } = useLang();
  const left = quote.freeShippingOver - quote.subtotal;
  return (
    <div>
      <p className="font-medium">{left > 0 ? t.freeAway(money(left, lang)) : t.freeGot}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-sun transition-[width] duration-500" style={{ width: `${Math.min(100, quote.freeShippingOver ? (quote.subtotal / quote.freeShippingOver) * 100 : 100)}%` }} /></div>
    </div>
  );
}

export function CartSheet() {
  const { lang, t } = useLang();
  const { panel, open } = useUi();
  const items = useStore((s) => s.items);
  const [quote, setQuote] = useState<Quote | null>(null);
  const isOpen = panel === "cart";

  // Live prices and stock each time the cart opens or changes.
  useEffect(() => {
    if (!isOpen || !items.length) return;
    let stale = false;
    quoteCart(toLines(items), "", "").then((q) => !stale && setQuote(q)).catch(() => {});
    return () => { stale = true; };
  }, [isOpen, items]);

  const live = new Map(quote?.lines.map((l) => [lineKey(l), l]));
  const shown = items.map((i) => ({ ...i, price: live.get(lineKey(i))?.price ?? i.price }));
  const subtotal = shown.reduce((s, i) => s + i.price * i.qty, 0);
  return (
    <Sheet open={isOpen} onClose={() => open(null)} title={t.yourCart} closeLabel={t.close}
      footer={items.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-between text-lg font-bold"><span>{t.subtotal}</span><span>{money(subtotal, lang)}</span></div>
          <p className="text-sm text-muted">{t.shipAtCheckout}</p>
          <Link href={`/${lang}/checkout`} className="btn w-full">{t.checkout}</Link>
        </div>
      )}>
      {items.length === 0 ? (
        <div className="grid h-full place-content-center justify-items-center gap-2 p-8 text-center">
          <h3 className="text-2xl">{t.emptyCart}</h3><p className="mb-4 text-muted">{t.emptyCartBody}</p>
          <Link href={`/${lang}/shop?fresh=1&sort=new`} className="btn" onClick={() => open(null)}>{t.startShopping}</Link>
        </div>
      ) : (
        <div className="px-5">
          {quote && <div className="border-b border-line py-4"><FreeShipping quote={{ ...quote, subtotal }} /></div>}
          <ul className="divide-y divide-line">{shown.map((i) => <CartRow key={lineKey(i)} item={i} stock={live.get(lineKey(i))?.stock} />)}</ul>
        </div>
      )}
    </Sheet>
  );
}
