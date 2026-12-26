"use client";
import { useActionState } from "react";
import { trackOrder } from "@/actions/shop";
import { useLang } from "./use-lang";

export function TrackForm() {
  const { lang, t } = useLang();
  const [state, action, pending] = useActionState(trackOrder, null);
  return (
    <form action={action} className="mt-7 space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <label className="block font-medium">{t.orderNumber}<input name="number" required dir="ltr" autoCapitalize="characters" autoComplete="off" placeholder="N-ABC123" className="field mt-1.5" /></label>
      <label className="block font-medium">{t.phone}<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required dir="ltr" placeholder="010 1234 5678" className="field mt-1.5" /></label>
      {state && <p role="alert" className="font-medium text-sale">{state === "limit" ? t.trackLimit : t.trackNotFound}</p>}
      <button className="btn w-full" disabled={pending}>{t.trackCta}</button>
    </form>
  );
}
