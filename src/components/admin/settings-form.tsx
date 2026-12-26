"use client";
import { Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { saveSettings, type Result } from "@/actions/admin";
import { ZONE_NAMES } from "@/lib/egypt";
import type { Settings, Zone } from "@/lib/types";

export function SettingsForm({ settings }: { settings: Settings }) {
  const [s, setS] = useState(settings);
  const [res, setRes] = useState<Result | null>(null);
  const [pending, start] = useTransition();
  const num = (v: string) => Number(v.replace(/\D/g, "").slice(0, 6));
  const zone = (z: Zone, key: "fee" | "minDays" | "maxDays", label: string) => <label className="text-sm font-medium">{label}<input className="field mt-1 !min-h-11" inputMode="numeric" aria-label={`${ZONE_NAMES[z]}, ${label}`} value={s.zones[z][key]} onChange={(e) => setS({ ...s, zones: { ...s.zones, [z]: { ...s.zones[z], [key]: num(e.target.value) } } })} /></label>;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await saveSettings(s))); }}>
      <section className="grid gap-4 rounded-lg bg-white p-5 sm:grid-cols-2">
        <label className="font-medium">Free delivery from (EGP)<input className="field mt-1" inputMode="numeric" value={s.freeShippingOver} onChange={(e) => setS({ ...s, freeShippingOver: num(e.target.value) })} /></label>
        <label className="font-medium">WhatsApp number<input className="field mt-1" inputMode="tel" value={s.whatsapp} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} /></label>
      </section>
      <section className="rounded-lg bg-white p-5"><h2 className="mb-2 text-lg">Delivery</h2>
        <ul className="divide-y divide-line">{(Object.keys(ZONE_NAMES) as Zone[]).map((z) => <li key={z} className="grid grid-cols-3 gap-3 py-3 sm:grid-cols-[1.5fr_1fr_1fr_1fr] sm:items-end"><b className="col-span-3 sm:col-span-1 sm:pb-2.5">{ZONE_NAMES[z]}</b>{zone(z, "fee", "Fee (EGP)")}{zone(z, "minDays", "From (days)")}{zone(z, "maxDays", "To (days)")}</li>)}</ul></section>
      <section className="space-y-3 rounded-lg bg-white p-5"><h2 className="text-lg">Announcement bar</h2><p className="text-muted">Phones show the first one only.</p>
        {s.announcements.map((a, i) => <div key={i} className="flex items-start gap-2"><div className="grid flex-1 gap-2 sm:grid-cols-2">{(["en", "ar"] as const).map((l) => <input key={l} className="field" dir={l === "ar" ? "rtl" : "ltr"} lang={l} maxLength={120} aria-label={`Announcement ${i + 1}, ${l === "ar" ? "Arabic" : "English"}`} value={a[l]} onChange={(e) => setS({ ...s, announcements: s.announcements.map((x, k) => (k === i ? { ...x, [l]: e.target.value } : x)) })} />)}</div><button type="button" className="icon-btn" aria-label={`Remove announcement ${i + 1}`} onClick={() => setS({ ...s, announcements: s.announcements.filter((_, k) => k !== i) })}><X /></button></div>)}
        {s.announcements.length < 6 && <button type="button" className="btn-line" onClick={() => setS({ ...s, announcements: [...s.announcements, { en: "", ar: "" }] })}><Plus className="size-5" />Add announcement</button>}</section>
      <div className="flex items-center gap-4"><button className="btn" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button><p role="status" className={`font-medium ${res?.ok ? "text-ok" : "text-sale"}`}>{res?.message}</p></div>
    </form>
  );
}
