import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/checkout-form";
import { asLang, dict } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: dict(asLang((await params).lang)).checkoutTitle, robots: { index: false } };
}
export default async function Checkout({ params }: Props) {
  const t = dict(asLang((await params).lang));
  return <div className="wrap max-w-6xl pt-7 lg:pt-12"><h1 className="mb-7 text-[2rem] lg:text-5xl">{t.checkoutTitle}</h1><CheckoutForm /></div>;
}
