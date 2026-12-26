import { Banknote, MapPin, MessageCircle, RefreshCw } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProductRail } from "@/components/store/product-card";
import { findProducts } from "@/lib/catalog";
import { asLang, CATEGORY_STREETS, dict } from "@/lib/i18n";
import type { Category } from "@/lib/types";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}`;
const STREETS: [Category, string][] = [
  ["hoodies", "1517841905240-472988babdf9"], ["tees", "1622519407650-3df9883f76a5"], ["jackets", "1523398002811-999ca8dec234"], ["bottoms", "1552902865-b72c031ac5ea"], ["accessories", "1575428652377-a2d80e2277fc"],
];

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { alternates: { canonical: `/${lang}`, languages: { en: "/en", ar: "/ar" } } };
}

function Section({ title, href, cta, children }: { title: string; href?: string; cta?: string; children: ReactNode }) {
  return (
    <section className="wrap pt-14 lg:pt-20">
      <div className="mb-6 flex items-end justify-between gap-4"><h2 className="text-[1.75rem] lg:text-4xl">{title}</h2>{href && <Link href={href} className="link shrink-0 py-1">{cta}</Link>}</div>
      {children}
    </section>
  );
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLang((await params).lang);
  const t = dict(lang);
  const [fresh, best, sale] = await Promise.all([findProducts({ fresh: "1", sort: "new" }), findProducts({ sort: "best" }), findProducts({ sale: "1", sort: "best" })]);
  const promises = [[Banknote, t.codTitle, t.codBody], [MapPin, t.delTitle, t.delBody], [RefreshCw, t.exTitle, t.exBody], [MessageCircle, t.waTitle, t.waBody]] as const;
  return (
    <>
      <section className="relative overflow-hidden bg-sign text-white lg:bg-[#d9d4cf] lg:text-ink">
        <div className="relative h-[42svh] min-h-64 lg:absolute lg:inset-0 lg:h-auto">
          <Image src={photo("1550246140-29f40b909e5a")} alt="" fill priority sizes="100vw" className="object-cover object-[52%_35%] lg:object-[50%_60%] lg:rtl:-scale-x-100" />
        </div>
        <div className="wrap relative py-6 lg:flex lg:min-h-[min(46rem,calc(100svh-7rem))] lg:items-center lg:py-16">
          <div className="lg:max-w-[25rem] xl:max-w-[29rem]">
            <h1 className="text-[2.6rem] font-extrabold tracking-tight xs:text-5xl lg:text-6xl xl:text-7xl rtl:tracking-normal rtl:!leading-[1.3]">{t.heroTitle}</h1>
            <p className="mt-3 max-w-md text-[1.05rem] lg:mt-5 lg:text-lg">{t.heroBody}</p>
            <Link href={`/${lang}/shop?fresh=1&sort=new`} className="btn mt-5 w-full !bg-white !text-sign hover:!bg-wash sm:w-auto sm:px-10 lg:mt-8 lg:!bg-sign lg:!text-white lg:hover:!bg-sign-deep">{t.heroCta}</Link>
          </div>
        </div>
      </section>

      <Section title={t.newArrivals} href={`/${lang}/shop?fresh=1&sort=new`} cta={t.viewAll}><ProductRail products={fresh.products.slice(0, 8)} /></Section>

      <Section title={t.categories}>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
          {STREETS.map(([c, id], i) => (
            <li key={c} className={i < 2 ? "lg:col-span-3" : i === 4 ? "col-span-2" : "lg:col-span-2"}>
              <Link href={`/${lang}/shop?category=${c}`} className={`group relative block overflow-hidden rounded-md bg-wash ${i < 2 ? "aspect-[4/5] lg:aspect-[3/2]" : i === 4 ? "aspect-[2/1] lg:aspect-[4/3]" : "aspect-[4/5] lg:aspect-[4/3]"}`}>
                <Image src={photo(id)} alt="" fill sizes="(min-width:1024px) 50vw, 50vw" className="object-cover object-[50%_35%] transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none" />
                <span className="sign absolute bottom-3 start-3 px-4 pb-2.5 pt-2 leading-tight sm:bottom-4 sm:start-4 sm:px-6">
                  <span lang="ar" className="text-[0.95rem] font-bold sm:text-xl">{CATEGORY_STREETS[c].ar}</span><span lang="en" className="text-xs font-medium sm:text-sm">{CATEGORY_STREETS[c].en}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t.bestSellers} href={`/${lang}/shop?sort=best`} cta={t.viewAll}><ProductRail products={best.products.slice(0, 8)} /></Section>

      <section className="mt-14 grid lg:mt-20 lg:grid-cols-2">
        {([["women", "1600717535275-0b18ede2f7fc", t.shopWomen, "object-[50%_40%]"], ["men", "1488161628813-04466f872be2", t.shopMen, "object-[50%_55%]"]] as const).map(([g, id, label, pos]) => (
          <Link key={g} href={`/${lang}/shop?gender=${g}`} className="group relative block aspect-[4/3] overflow-hidden lg:aspect-square">
            <Image src={photo(id)} alt="" fill sizes="(min-width:1024px) 50vw, 100vw" className={`object-cover ${pos}`} />
            <span className="btn absolute bottom-5 start-4 sm:start-6 lg:bottom-8 lg:start-8">{label}</span>
          </Link>
        ))}
      </section>

      {sale.products.length > 0 && <Section title={t.saleTitle} href={`/${lang}/shop?sale=1`} cta={t.shopSale}><p className="-mt-4 mb-6 text-muted">{t.saleBody}</p><ProductRail products={sale.products.slice(0, 8)} /></Section>}

      <section className="wrap pt-14 lg:pt-20">
        <ul className="grid gap-x-8 gap-y-6 border-t border-line pt-8 xs:grid-cols-2 lg:grid-cols-4">
          {promises.map(([Icon, title, body]) => <li key={title} className="flex gap-3"><Icon className="mt-0.5 size-6 shrink-0 text-sign" aria-hidden /><div><h3 className="text-base leading-normal">{title}</h3><p className="text-sm text-muted">{body}</p></div></li>)}
        </ul>
      </section>
    </>
  );
}
