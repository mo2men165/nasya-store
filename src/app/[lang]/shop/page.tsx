import type { Metadata } from "next";
import Link from "next/link";
import { Filters } from "@/components/store/filters";
import { ProductGrid } from "@/components/store/product-card";
import { findProducts, getFacets, type ShopFilters } from "@/lib/catalog";
import { asLang, CATEGORY_NAMES, dict } from "@/lib/i18n";
import { CATEGORIES, type Category, type Lang } from "@/lib/types";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** ?size=M&size=L arrives as an array; keep the first so queries only ever see strings. */
const read = async (sp: Props["searchParams"]) => Object.fromEntries(Object.entries(await sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as ShopFilters;

function heading(f: ShopFilters, lang: Lang) {
  const t = dict(lang);
  if (f.q) return t.resultsFor(f.q);
  if (CATEGORIES.includes(f.category as Category)) return CATEGORY_NAMES[f.category as Category][lang];
  if (f.sale) return t.sale;
  if (f.fresh) return t.newIn;
  return f.gender === "men" ? t.men : f.gender === "women" ? t.women : t.all;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const lang = asLang((await params).lang);
  const f = await read(searchParams);
  const key = f.category ? `?category=${encodeURIComponent(f.category)}` : f.gender ? `?gender=${encodeURIComponent(f.gender)}` : "";
  return { title: heading(f, lang), alternates: { canonical: `/${lang}/shop${key}`, languages: { en: `/en/shop${key}`, ar: `/ar/shop${key}` } }, robots: f.q ? { index: false } : undefined };
}

export default async function Shop({ params, searchParams }: Props) {
  const lang = asLang((await params).lang);
  const t = dict(lang);
  const f = await read(searchParams);
  const [{ products, total, page, pages }, facets] = await Promise.all([findProducts(f), getFacets()]);
  const more = new URLSearchParams(Object.entries(f).filter((e): e is [string, string] => !!e[1]));
  more.set("page", String(page + 1));
  return (
    <div className="wrap pt-7 lg:pt-10">
      <h1 className="text-[2rem] lg:text-5xl">{heading(f, lang)}</h1>
      <p className="mb-3 mt-1 text-muted">{t.results(total)}</p>
      <Filters facets={facets} total={total} />
      {products.length ? <ProductGrid products={products} color={f.color} /> : (
        <div className="grid justify-items-center gap-2 py-20 text-center"><h2 className="text-2xl">{t.noResults}</h2><p className="mb-4 text-muted">{t.noResultsBody}</p><Link href={`/${lang}/shop`} className="btn">{t.all}</Link></div>
      )}
      {page < pages && <div className="pt-12 text-center"><Link href={`?${more}`} scroll={false} className="btn-line min-w-56">{t.loadMore}</Link></div>}
    </div>
  );
}
