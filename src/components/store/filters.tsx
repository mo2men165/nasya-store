"use client";
import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { money } from "@/lib/format";
import { CATEGORY_NAMES } from "@/lib/i18n";
import { CATEGORIES, SIZES, type Text } from "@/lib/types";
import { Sheet } from "../sheet";
import { useLang } from "./use-lang";

const CAPS = [500, 800, 1200, 2000];
type Facets = { sizes: string[]; colors: { key: string; name: Text; hex: string }[] };

export function Filters({ facets, total }: { facets: Facets; total: number }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const get = (k: string) => params.get(k) ?? "";

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    next.delete("page");
    start(() => router.replace(`${path}?${next}`, { scroll: false }));
  };
  const toggle = (key: string, value: string) => set(key, get(key) === value ? "" : value);
  const clear = () => start(() => router.replace(get("q") ? `${path}?q=${encodeURIComponent(get("q"))}` : path, { scroll: false }));

  const color = facets.colors.find((c) => c.key === get("color"));
  const active: [string, string][] = [
    ["category", CATEGORIES.includes(get("category") as "tees") ? CATEGORY_NAMES[get("category") as "tees"][lang] : ""], ["gender", get("gender") === "men" ? t.men : get("gender") === "women" ? t.women : ""],
    ["size", get("size")], ["color", color?.name[lang] ?? ""], ["max", get("max") && `${t.under} ${money(Number(get("max")), lang)}`], ["sale", get("sale") && t.sale], ["fresh", get("fresh") && t.newIn],
  ].filter((x): x is [string, string] => !!x[1]);

  const chip = (on: boolean) => `min-h-11 rounded-md border px-3.5 text-sm font-medium ${on ? "border-sign bg-sign text-white" : "border-ink/25 hover:border-ink"}`;
  const group = (title: string, body: React.ReactNode) => <fieldset className="border-b border-line py-5"><legend className="float-start mb-3 w-full font-semibold">{title}</legend><div className="clear-both flex flex-wrap gap-2">{body}</div></fieldset>;
  const opt = (key: string, value: string, label: string) => <button key={value} type="button" aria-pressed={get(key) === value} className={chip(get(key) === value)} onClick={() => toggle(key, value)}>{label}</button>;

  return (
    <div className="sticky top-16 z-20 -mx-4 mb-6 border-b border-line bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:top-[4.5rem] lg:mx-0 lg:px-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="btn-line !min-h-11 !px-4 !py-1.5" onClick={() => setOpen(true)}><SlidersHorizontal className="size-4.5" />{t.filters}{active.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-sign text-xs text-white">{active.length}</span>}</button>
        {active.length > 0 && <div className="rail order-last w-full min-w-0 !gap-2 md:order-none md:w-auto md:flex-1">
          {active.map(([k, label]) => <button key={k} onClick={() => set(k, "")} aria-label={`${t.remove}: ${label}`} className="flex min-h-11 items-center gap-1.5 rounded-md bg-wash px-3 text-sm font-medium">{label}<X className="size-4" /></button>)}
        </div>}
        <select aria-label={t.sort} className="field !min-h-11 !w-auto max-w-44 !py-1.5" value={get("sort") || "best"} onChange={(e) => set("sort", e.target.value)}>
          <option value="best">{t.sortBest}</option><option value="new">{t.sortNew}</option><option value="low">{t.sortLow}</option><option value="high">{t.sortHigh}</option>
        </select>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.filters} closeLabel={t.close} side="start"
        footer={<div className="flex gap-2"><button className="btn-line flex-1" onClick={clear} disabled={!active.length}>{t.clear}</button><button className="btn flex-[1.6]" onClick={() => setOpen(false)} aria-busy={pending}>{t.showResults(total)}</button></div>}>
        <div className="px-5">
          {group(t.category, CATEGORIES.map((c) => opt("category", c, CATEGORY_NAMES[c][lang])))}
          {group(`${t.men} / ${t.women}`, [opt("gender", "men", t.men), opt("gender", "women", t.women)])}
          {group(t.size, SIZES.filter((s) => facets.sizes.includes(s) && s !== "One size").map((s) => opt("size", s, s)))}
          {group(t.colour, facets.colors.map((c) => <button key={c.key} type="button" aria-pressed={get("color") === c.key} onClick={() => toggle("color", c.key)} className={`${chip(get("color") === c.key)} flex items-center gap-2`}><span className="size-4 rounded-full border border-ink/20" style={{ background: c.hex }} />{c.name[lang]}</button>))}
          {group(t.price, CAPS.map((c) => opt("max", String(c), `${t.under} ${money(c, lang)}`)))}
          {group(t.sale, opt("sale", "1", t.onSale))}
        </div>
      </Sheet>
    </div>
  );
}
