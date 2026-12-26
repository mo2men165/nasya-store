"use client";
import { Banknote, CircleAlert } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { placeOrder, quoteCart } from "@/actions/shop";
import { GOVERNORATES, latinDigits, normalizePhone } from "@/lib/egypt";
import { money } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Quote } from "@/lib/types";
import { CartRow, lineKey, toLines } from "./cart-sheet";
import { useLang } from "./use-lang";

type Fields = { name: string; phone: string; altPhone: string; governorate: string; city: string; address: string; notes: string };
const EMPTY: Fields = { name: "", phone: "", altPhone: "", governorate: "", city: "", address: "", notes: "" };
const MEMORY = "nasya-address";

export function CheckoutForm() {
  const { lang, t } = useLang();
  const router = useRouter();
  const { items, replace } = useStore();
  const [ready, setReady] = useState(false);
  const [f, setF] = useState<Fields>(EMPTY);
  const [bad, setBad] = useState<string[]>([]);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef("");

  useEffect(() => {
    // Hydrate from this device after mount: the server cannot know the cart or the last address.
    void Promise.resolve(useStore.persist.rehydrate()).then(() => {
      let saved: Partial<Fields> = {};
      try { saved = JSON.parse(localStorage.getItem(MEMORY) ?? "{}"); } catch { /* unreadable: start empty */ }
      setF({ ...EMPTY, governorate: useStore.getState().governorate, ...saved, notes: "" });
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready || !items.length) return;
    let stale = false;
    quoteCart(toLines(items), promo, f.governorate).then((q) => !stale && setQuote(q)).catch(() => !stale && setError(t.errServer));
    return () => { stale = true; };
  }, [ready, items, promo, f.governorate, refreshKey, t]);

  if (!ready || done) return <div className="h-96" aria-busy />;
  if (!items.length) return <div className="grid justify-items-center gap-3 py-20 text-center"><h2 className="text-2xl">{t.emptyCart}</h2><p className="text-muted">{t.emptyCartBody}</p><Link href={`/${lang}/shop`} className="btn">{t.startShopping}</Link></div>;

  const live = new Map(quote?.lines.map((l) => [lineKey(l), l]));
  const shown = items.map((i) => ({ ...i, price: live.get(lineKey(i))?.price ?? i.price }));
  const short = quote ? items.some((i) => (live.get(lineKey(i))?.stock ?? 0) < i.qty) : false;
  const messages: Record<string, string> = { name: t.errName, phone: t.errPhone, altPhone: t.errPhone, governorate: t.errGov, city: t.errCity, address: t.errAddress };

  const check = () => {
    const b: string[] = [];
    if (f.name.trim().length < 3) b.push("name");
    if (!normalizePhone(f.phone)) b.push("phone");
    if (f.altPhone && !normalizePhone(f.altPhone)) b.push("altPhone");
    if (!f.governorate) b.push("governorate");
    if (f.city.trim().length < 2) b.push("city");
    if (f.address.trim().length < 8) b.push("address");
    return b;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const b = check();
    setBad(b);
    if (b.length) { setError(t.errFix); document.getElementById(b[0])?.focus(); return; }
    if (!quote || busy) return;
    setBusy(true); setError("");
    requestId.current ||= crypto.randomUUID();
    try {
      const res = await placeOrder({ requestId: requestId.current, lang, cart: toLines(items), promo: quote.promoCode, expectedTotal: quote.total, customer: f });
      if (res.ok) {
        try { localStorage.setItem(MEMORY, JSON.stringify({ ...f, notes: "" })); } catch { /* storage full or blocked */ }
        setDone(true);
        replace([]);
        router.push(`/${lang}/order/${res.token}?new=1`);
        return;
      }
      if (res.error === "fields") { setBad(res.fields); setError(t.errFix); }
      else { setError({ changed: t.errChanged, stock: t.errStock, limit: t.errLimit, server: t.errServer }[res.error]); setRefreshKey((k) => k + 1); }
    } catch { setError(t.errServer); }
    setBusy(false);
  };

  const field = (key: keyof Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div>
      <label htmlFor={key} className="mb-1.5 block font-medium">{label}</label>
      <input id={key} name={key} value={f[key]} maxLength={300} onChange={(e) => { setF({ ...f, [key]: props.type === "tel" ? latinDigits(e.target.value) : e.target.value }); setBad(bad.filter((x) => x !== key)); }} className="field" aria-invalid={bad.includes(key)} aria-describedby={bad.includes(key) || hint ? `${key}-note` : undefined} {...props} />
      {(bad.includes(key) || hint) && <p id={`${key}-note`} className={`mt-1 text-sm ${bad.includes(key) ? "font-medium text-sale" : "text-muted"}`}>{bad.includes(key) ? messages[key] : hint}</p>}
    </div>
  );
  const row = (label: string, value: string, cls = "") => <div className={`flex justify-between ${cls}`}><dt>{label}</dt><dd>{value}</dd></div>;

  return (
    <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
      <div className="space-y-9">
        <fieldset className="space-y-4"><legend className="mb-4 text-xl font-bold">{t.contact}</legend>
          {field("name", t.name, { autoComplete: "name" })}
          <div className="grid gap-4 sm:grid-cols-2">{field("phone", t.phone, { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr", placeholder: "010 1234 5678" }, t.phoneHint)}{field("altPhone", t.altPhone, { type: "tel", inputMode: "tel", dir: "ltr" })}</div>
        </fieldset>
        <fieldset className="space-y-4"><legend className="mb-4 text-xl font-bold">{t.address}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="governorate" className="mb-1.5 block font-medium">{t.governorate}</label>
              <select id="governorate" className="field" value={f.governorate} aria-invalid={bad.includes("governorate")} onChange={(e) => { setF({ ...f, governorate: e.target.value }); setBad(bad.filter((x) => x !== "governorate")); }}><option value="">{t.choose}</option>{GOVERNORATES.map((g) => <option key={g.key} value={g.key}>{g.name[lang]}</option>)}</select>
              {bad.includes("governorate") && <p className="mt-1 text-sm font-medium text-sale">{t.errGov}</p>}</div>
            {field("city", t.city, { autoComplete: "address-level2", maxLength: 60 })}
          </div>
          {field("address", t.street, { autoComplete: "street-address" })}
          {field("notes", t.landmark)}
        </fieldset>
        <fieldset><legend className="mb-4 text-xl font-bold">{t.payment}</legend>
          <div className="flex gap-4 rounded-md border-2 border-sign p-4"><Banknote className="size-6 shrink-0 text-sign" aria-hidden /><div><p className="font-semibold">{t.codPay}</p><p className="text-sm text-muted">{t.codPayBody}</p></div></div>
          <p className="mt-3 text-sm text-muted">{t.soon}</p>
        </fieldset>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <h2 className="text-xl">{t.summary}</h2>
        <ul className="divide-y divide-line">{shown.map((i) => <CartRow key={lineKey(i)} item={i} stock={quote ? (live.get(lineKey(i))?.stock ?? 0) : undefined} />)}</ul>
        <div className="border-t border-line py-4">
          <label htmlFor="promo" className="mb-1.5 block font-medium">{t.promo}</label>
          <div className="flex gap-2"><input id="promo" className="field uppercase" dir="ltr" maxLength={30} value={promoInput} onChange={(e) => setPromoInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setPromo(promoInput.trim()); } }} /><button type="button" className="btn-line" onClick={() => setPromo(promoInput.trim())}>{t.apply}</button></div>
          <p role="status" className={`mt-1 text-sm font-medium ${quote?.promoError ? "text-sale" : "text-ok"}`}>{promo && quote ? (quote.promoError === "invalid" ? t.promoInvalid : quote.promoError === "minimum" ? t.promoMin(money(quote.promoMinimum, lang)) : quote.promoCode ? `${quote.promoCode} ✓` : "") : ""}</p>
        </div>
        {quote && (
          <dl className="space-y-2 border-t border-line pt-4">
            {row(t.subtotal, money(quote.subtotal, lang))}
            {quote.discount > 0 && row(t.discount, `-${money(quote.discount, lang)}`, "font-medium text-ok")}
            {row(t.delivery, quote.shipping === null ? t.chooseGov : quote.shipping ? money(quote.shipping, lang) : t.free)}
            {row(t.total, money(quote.total, lang), "border-t border-line pt-3 text-xl font-bold")}
          </dl>
        )}
        {(error || short) && <p role="alert" className="mt-4 flex gap-2 rounded-md bg-sale/10 p-3 font-medium text-sale"><CircleAlert className="size-5 shrink-0" />{error || t.errStock}</p>}
        <button className="btn mt-4 w-full text-lg" disabled={busy || !quote || short}>{busy ? t.placing : t.placeOrder}</button>
      </div>
    </form>
  );
}

export function OrderItems({ items }: { items: { image: string; name: { en: string; ar: string }; colorName: { en: string; ar: string }; size: string; qty: number; price: number }[] }) {
  const { lang } = useLang();
  return <ul className="divide-y divide-line">{items.map((i, n) => <li key={n} className="flex items-center gap-4 py-3"><Image src={i.image} alt="" width={56} height={70} className="h-[70px] w-14 rounded bg-wash object-cover" /><div className="flex-1"><p className="font-medium">{i.name[lang]}</p><p className="text-sm text-muted">{i.colorName[lang]}, {i.size} × {i.qty}</p></div><span className="font-medium">{money(i.price * i.qty, lang)}</span></li>)}</ul>;
}
