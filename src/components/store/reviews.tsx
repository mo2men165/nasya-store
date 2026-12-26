"use client";
import { Star } from "lucide-react";
import { useActionState, useState } from "react";
import { submitReview } from "@/actions/shop";
import { date } from "@/lib/format";
import type { Product, Review } from "@/lib/types";
import { Sheet } from "../sheet";
import { useLang } from "./use-lang";

function Stars({ n }: { n: number }) {
  const { t } = useLang();
  return <span className="flex" role="img" aria-label={t.stars(n)}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`size-4.5 ${i <= Math.round(n) ? "fill-sun text-sun" : "text-ink/25"}`} />)}</span>;
}

export function Reviews({ product, reviews }: { product: Product; reviews: Review[] }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [state, action, pending] = useActionState(submitReview, null);
  const fits = { small: t.fitSmall, true: t.fitTrue, large: t.fitLarge };
  const error = { limit: t.trackLimit, invalid: t.reviewInvalid, notfound: t.reviewNotFound, duplicate: t.reviewDup }[state ?? ""];
  return (
    <section id="reviews" className="wrap pt-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><h2 className="text-[1.75rem] lg:text-4xl">{t.reviews}</h2>{product.reviewCount > 0 && <span className="flex items-center gap-2"><Stars n={product.rating} /><b>{product.rating.toFixed(1)}</b><span className="text-muted">({product.reviewCount})</span></span>}</div>
        <button className="btn-line" onClick={() => setOpen(true)}>{t.writeReview}</button>
      </div>
      {reviews.length === 0 ? <p className="mt-4 text-muted">{t.noReviews}</p> : (
        <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => <li key={r.id} className="border-t border-line py-5"><div className="flex items-center justify-between"><Stars n={r.rating} /><span className="text-sm text-muted">{date(r.createdAt, lang)}</span></div><p className="mt-2" dir="auto">{r.body}</p><p className="mt-2 text-sm text-muted"><bdi>{r.name}</bdi>{lang === "ar" ? "، " : ", "}{fits[r.fit]}</p></li>)}
        </ul>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title={t.writeReview} closeLabel={t.close}>
        {state === "ok" ? <p className="p-5 text-lg" role="status">{t.reviewOk}</p> : (
          <form action={action} className="space-y-5 p-5">
            <p className="text-muted">{t.reviewIntro}</p>
            <input type="hidden" name="productId" value={product.id} /><input type="hidden" name="rating" value={rating} />
            <fieldset><legend className="font-medium">{t.rating}</legend><div className="-ms-2 flex">{[1, 2, 3, 4, 5].map((i) => <button type="button" key={i} onClick={() => setRating(i)} aria-label={t.stars(i)} aria-pressed={i === rating} className="grid size-12 place-items-center"><Star className={`size-7 ${i <= rating ? "fill-sun text-sun" : "text-ink/30"}`} /></button>)}</div></fieldset>
            <fieldset><legend className="mb-1 font-medium">{t.howFit}</legend>{(["small", "true", "large"] as const).map((f) => <label key={f} className="flex min-h-10 items-center gap-3"><input type="radio" name="fit" value={f} defaultChecked={f === "true"} className="size-5 accent-sign" />{fits[f]}</label>)}</fieldset>
            <label className="block font-medium">{t.yourReview}<textarea name="body" rows={4} maxLength={600} required className="field mt-1" /></label>
            <div className="grid grid-cols-2 gap-3"><label className="font-medium">{t.orderNumber}<input name="number" required dir="ltr" placeholder="N-" className="field mt-1" /></label><label className="font-medium">{t.phone}<input name="phone" type="tel" inputMode="tel" required dir="ltr" className="field mt-1" /></label></div>
            {error && <p role="alert" className="font-medium text-sale">{error}</p>}
            <button className="btn w-full" disabled={pending}>{t.sendReview}</button>
          </form>
        )}
      </Sheet>
    </section>
  );
}
