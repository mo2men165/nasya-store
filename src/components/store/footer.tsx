import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { waLink } from "@/lib/egypt";
import { CATEGORY_NAMES, dict } from "@/lib/i18n";
import { CATEGORIES, type Lang } from "@/lib/types";
import { Logo } from "./logo";

export function Footer({ lang, whatsapp }: { lang: Lang; whatsapp: string }) {
  const t = dict(lang);
  const help = [["track", t.track], ["info/shipping", t.shipping], ["info/sizes", t.sizeGuide], ["info/faq", t.faq], ["info/contact", t.contactUs], ["info/privacy", t.privacy]];
  return (
    <footer className="mt-20 bg-sign pb-24 text-white lg:pb-0">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-[1.4fr_1fr_1fr] lg:py-16">
        <div>
          <Logo large />
          <a href={waLink(whatsapp, "")} className="mt-6 flex w-fit items-center gap-2 rounded-md bg-white px-5 py-3 font-semibold text-sign hover:bg-wash"><MessageCircle className="size-5" />{t.askWhatsapp}</a>
          <p className="mt-6 max-w-xs text-sm">{t.demo}</p>
        </div>
        <nav aria-label={t.footShop}><h2 className="mb-2 text-lg">{t.footShop}</h2><ul>{CATEGORIES.map((c) => <li key={c}><Link className="inline-block py-2 hover:underline" href={`/${lang}/shop?category=${c}`}>{CATEGORY_NAMES[c][lang]}</Link></li>)}</ul></nav>
        <nav aria-label={t.footHelp}><h2 className="mb-2 text-lg">{t.footHelp}</h2><ul>{help.map(([h, l]) => <li key={h}><Link className="inline-block py-2 hover:underline" href={`/${lang}/${h}`}>{l}</Link></li>)}</ul></nav>
      </div>
      <div className="border-t border-white/25"><p className="wrap py-5 text-sm">© {new Date().getFullYear()} {BRAND[lang]}</p></div>
    </footer>
  );
}
