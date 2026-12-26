import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductRail } from "@/components/store/product-card";
import { ProductView } from "@/components/store/product-view";
import { Reviews } from "@/components/store/reviews";
import { SizeTable } from "@/components/store/size-table";
import { BRAND } from "@/lib/brand";
import { getProduct, getRelated, getReviews } from "@/lib/catalog";
import { asLang, dict } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";

type Props = { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<{ color?: string | string[] }> };
const load = cache(getProduct);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang: raw, slug } = await params;
  const lang = asLang(raw);
  const p = await load(slug);
  if (!p) return {};
  return {
    title: p.name[lang], description: p.description[lang],
    alternates: { canonical: `/${lang}/product/${slug}`, languages: { en: `/en/product/${slug}`, ar: `/ar/product/${slug}` } },
    openGraph: { images: [p.colors[0].images[0]] },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { lang: raw, slug } = await params;
  const { color } = await searchParams;
  const lang = asLang(raw);
  const p = await load(slug);
  if (!p) notFound();
  const [settings, related, reviews] = await Promise.all([getSettings(), getRelated(p), getReviews(p.id)]);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name[lang], description: p.description[lang], image: p.colors.flatMap((c) => c.images), brand: { "@type": "Brand", name: BRAND.en },
    offers: { "@type": "Offer", price: p.price, priceCurrency: "EGP", url: `${BRAND.url}/${lang}/product/${slug}`, availability: `https://schema.org/${p.variants.some((v) => v.stock > 0) ? "InStock" : "OutOfStock"}` },
    ...(p.reviewCount && { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviewCount } }),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductView key={p.id} product={p} settings={settings} initialColor={typeof color === "string" ? color : undefined} sizeTable={<SizeTable kind={/^\d/.test(p.variants[0]?.size ?? "") ? "waist" : "top"} lang={lang} />} />
      <Reviews product={p} reviews={reviews} />
      {related.length > 0 && <section className="wrap pt-16"><h2 className="mb-6 text-[1.75rem] lg:text-4xl">{dict(lang).completeLook}</h2><ProductRail products={related} /></section>}
    </>
  );
}
