"use client";
import { Check, MessageCircle, RefreshCw, Ruler, Share2, Star, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { GOVERNORATES, governorate, waLink } from "@/lib/egypt";
import { money } from "@/lib/format";
import { suggestSize } from "@/lib/sizing";
import { useStore, useUi } from "@/lib/store";
import type { Product, Settings } from "@/lib/types";
import { Sheet } from "../sheet";
import { Price, SaveButton } from "./product-card";
import { useLang } from "./use-lang";

export function eta(min: number, max: number, lang: string) {
  const f = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Cairo" });
  const day = (n: number) => f.format(new Date(Date.now() + n * 86400000));
  return `${day(min)} – ${day(max)}`;
}

export function ProductView({ product: p, settings, initialColor, sizeTable }: { product: Product; settings: Settings; initialColor?: string; sizeTable: ReactNode }) {
  const { lang, t } = useLang();
  const [colorKey, setColorKey] = useState(initialColor);
  const [size, setSize] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  const [guide, setGuide] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [copied, setCopied] = useState(false);
  const [body, setBody] = useState({ height: "", weight: "" });
  const gallery = useRef<HTMLDivElement>(null);
  const sizeBox = useRef<HTMLDivElement>(null);
  const { add, governorate: gov, setGovernorate } = useStore();
  const openPanel = useUi((s) => s.open);

  const color = p.colors.find((c) => c.key === colorKey) ?? p.colors[0];
  const variants = p.variants.filter((v) => v.color === color.key);
  const chosen = variants.length === 1 ? variants[0] : variants.find((v) => v.size === size);
  const soldOut = variants.every((v) => v.stock < 1);
  const zone = settings.zones[governorate(gov)?.zone ?? "cairo"];
  const free = p.price >= settings.freeShippingOver;
  const arrives = eta(zone.minDays, zone.maxDays, lang);

  const pickColor = (key: string) => {
    setColorKey(key); setSlide(0);
    gallery.current?.scrollTo({ left: 0 });
    window.history.replaceState(null, "", key === p.colors[0].key ? window.location.pathname : `?color=${key}`);
  };
  const goTo = (i: number) => { gallery.current?.children[i]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" }); };
  const buy = () => {
    if (!chosen) { setNudge(true); sizeBox.current?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    if (chosen.stock < 1) return;
    add({ productId: p.id, slug: p.slug, name: p.name, color: color.key, colorName: color.name, size: chosen.size, qty: 1, price: p.price, image: color.images[0] });
    openPanel("cart");
  };
  const share = async () => {
    const url = window.location.href;
    try { if (navigator.share) return await navigator.share({ title: p.name[lang], url }); await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* share sheet dismissed */ }
  };
  const h = Number(body.height), w = Number(body.weight);
  const suggestion = h >= 130 && h <= 220 && w >= 35 && w <= 200 ? suggestSize(h, w, variants.map((v) => v.size)) : null;
  const wearable = variants.length > 1;
  const cta = soldOut || (chosen && chosen.stock < 1) ? t.soldOut : t.addToCart;

  return (
    <div className="wrap lg:grid lg:grid-cols-[1.25fr_1fr] lg:gap-12 lg:pt-8">
      <div className="-mx-4 sm:-mx-6 lg:mx-0">
        <div className="relative">
          <div ref={gallery} className="rail !gap-0 bg-wash lg:rounded-md" onScroll={(e) => setSlide(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))} tabIndex={0} role="group" aria-label={p.name[lang]}>
            {color.images.map((src, i) => <div key={src} className="relative aspect-[4/5] max-h-[72svh] w-full lg:max-h-none"><Image src={src} alt={`${p.name[lang]}, ${color.name[lang]} (${i + 1})`} fill priority={i === 0} sizes="(min-width:1024px) 55vw, 100vw" className="object-cover" /></div>)}
          </div>
          <SaveButton id={p.id} className="absolute end-3 top-3 rounded-full bg-white/90" />
        </div>
        {color.images.length > 1 && (
          <div className="flex gap-2 px-4 pt-3 sm:px-6 lg:px-0">
            {color.images.map((src, i) => <button key={src} onClick={() => goTo(i)} aria-label={`${t.photo} ${i + 1}`} aria-current={i === slide} className={`overflow-hidden rounded border-2 ${i === slide ? "border-sign" : "border-transparent"}`}><Image src={src} alt="" width={64} height={80} className="h-16 w-[3.2rem] object-cover lg:h-20 lg:w-16" /></button>)}
          </div>
        )}
      </div>

      <div className="pt-5 lg:sticky lg:top-24 lg:self-start lg:pt-0">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-[1.75rem] lg:text-[2.5rem]">{p.name[lang]}</h1>
          <button className="icon-btn shrink-0" onClick={share} aria-label={t.share}>{copied ? <Check /> : <Share2 />}</button>
        </div>
        <span role="status" className="sr-only">{copied ? t.copied : ""}</span>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
          <Price price={p.price} compareAt={p.compareAt} className="text-xl" />
          {p.reviewCount > 0 && <a href="#reviews" className="flex min-h-8 items-center gap-1.5 text-sm"><Star className="size-4 fill-sun text-sun" aria-hidden />{p.rating.toFixed(1)}<span className="text-muted underline underline-offset-4">({p.reviewCount})</span></a>}
        </div>
        <p className="mt-4 max-w-prose">{p.description[lang]}</p>

        <div className="mt-6">
          <p><span className="font-semibold">{t.colour}:</span> {color.name[lang]}</p>
          {p.colors.length > 1 && <div className="mt-2 flex gap-2">{p.colors.map((c) => <button key={c.key} onClick={() => pickColor(c.key)} aria-label={c.name[lang]} aria-pressed={c === color} className={`overflow-hidden rounded-md border-2 ${c === color ? "border-sign" : "border-line hover:border-ink/40"}`}><Image src={c.images[0]} alt="" width={60} height={75} className="h-[75px] w-[60px] object-cover" /></button>)}</div>}
        </div>

        {wearable && (
          <div className="mt-6" ref={sizeBox}>
            <div className="flex items-center justify-between"><p className="font-semibold">{t.size}{chosen && `: ${chosen.size}`}</p><button className="link flex min-h-10 items-center gap-1.5 text-sm" onClick={() => setGuide(true)}><Ruler className="size-4" />{t.findSize}</button></div>
            <div className="mt-1.5 grid grid-cols-5 gap-2" role="group" aria-label={t.size}>
              {variants.map((v) => <button key={v.size} disabled={v.stock < 1} aria-pressed={v === chosen} onClick={() => { setSize(v.size); setNudge(false); }} className={`min-h-12 rounded-md border font-semibold disabled:border-line disabled:text-muted disabled:line-through ${v === chosen ? "border-sign bg-sign text-white" : "border-ink/25 enabled:hover:border-ink"}`}>{v.size}</button>)}
            </div>
            <p role="status" className="mt-2 min-h-6 text-sm font-semibold text-sale">{nudge && !chosen ? t.chooseSize : chosen && chosen.stock > 0 && chosen.stock < 5 ? t.onlyLeft(chosen.stock) : ""}</p>
          </div>
        )}

        <button className="btn mt-3 hidden w-full lg:inline-flex" onClick={buy} disabled={cta === t.soldOut}>{cta}</button>

        <div className="mt-5 rounded-md bg-wash p-4">
          <label className="flex flex-wrap items-center gap-x-3 gap-y-2"><Truck className="size-5 text-sign" aria-hidden /><span className="font-semibold">{t.deliverTo}</span>
            <select className="field !min-h-11 !w-auto min-w-36 flex-1 !py-1.5" value={gov} onChange={(e) => setGovernorate(e.target.value)}>{GOVERNORATES.map((g) => <option key={g.key} value={g.key}>{g.name[lang]}</option>)}</select>
          </label>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1"><dt className="text-muted">{t.arrives}</dt><dd className="font-medium" suppressHydrationWarning>{arrives}</dd><dt className="text-muted">{t.deliveryFee}</dt><dd className="font-medium">{free ? t.free : money(zone.fee, lang)}</dd><dt className="text-muted">{t.payment}</dt><dd className="font-medium">{t.codTitle}</dd></dl>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <a href={waLink(settings.whatsapp, t.waProduct(p.name[lang]))} target="_blank" rel="noreferrer" className="link flex min-h-11 items-center gap-2"><MessageCircle className="size-5" />{t.askWhatsapp}</a>
          <Link href={`/${lang}/info/shipping`} className="link flex min-h-11 items-center gap-2"><RefreshCw className="size-5" />{t.exTitle}</Link>
        </div>
        <dl className="mt-3 border-t border-line">
          {([[t.fit, p.fit[lang]], [t.fabric, p.fabric[lang]]] as const).filter((x) => x[1]).map(([k, v]) => <div key={k} className="flex gap-4 border-b border-line py-3"><dt className="w-24 shrink-0 text-muted">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <Price price={p.price} compareAt={p.compareAt} className="max-w-28 text-lg leading-tight" />
        <button className="btn flex-1 !px-3" onClick={buy} disabled={cta === t.soldOut}>{cta}{chosen && wearable && cta === t.addToCart && ` (${chosen.size})`}</button>
      </div>

      <Sheet open={guide} onClose={() => setGuide(false)} title={t.findSize} closeLabel={t.close}
        footer={suggestion && <button className="btn w-full" onClick={() => { setSize(suggestion); setNudge(false); setGuide(false); }} disabled={!variants.find((v) => v.size === suggestion)?.stock}>{variants.find((v) => v.size === suggestion)?.stock ? t.useSize(suggestion) : `${suggestion}: ${t.soldOut}`}</button>}>
        <div className="p-5">
          <div className="grid grid-cols-2 gap-3">
            <label className="font-medium">{t.height}<input className="field mt-1" inputMode="numeric" maxLength={3} value={body.height} onChange={(e) => setBody({ ...body, height: e.target.value.replace(/\D/g, "") })} /></label>
            <label className="font-medium">{t.weight}<input className="field mt-1" inputMode="numeric" maxLength={3} value={body.weight} onChange={(e) => setBody({ ...body, weight: e.target.value.replace(/\D/g, "") })} /></label>
          </div>
          <div aria-live="polite">{suggestion && <p className="mt-4 flex items-baseline justify-between rounded-md bg-sign px-5 py-4 text-white"><span className="font-medium">{t.yourSize}</span><span className="text-4xl font-extrabold">{suggestion}</span></p>}</div>
          <p className="mb-6 mt-3 text-sm text-muted">{t.sizeNote}</p>
          {sizeTable}
        </div>
      </Sheet>
    </div>
  );
}
