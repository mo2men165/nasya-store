import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SizeTable } from "@/components/store/size-table";
import { BRAND } from "@/lib/brand";
import { GOVERNORATES, waLink } from "@/lib/egypt";
import { money } from "@/lib/format";
import { asLang, dict } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import type { Lang, Zone } from "@/lib/types";

type Props = { params: Promise<{ lang: string; page: string }> };
const titles = (lang: Lang): Record<string, string> => { const t = dict(lang); return { shipping: t.shipping, sizes: t.sizeGuide, faq: t.faq, contact: t.contactUs, privacy: t.privacy }; };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, page } = await params;
  return { title: titles(asLang(lang))[page] };
}

/** Policy text is a draft for the client to approve before launch. */
const COPY = {
  en: {
    returns: ["Exchanges and returns", "You have 14 days from delivery to exchange or return anything unworn, unwashed and with its tags on. Message us on WhatsApp with your order number and we'll arrange a pickup. Refunds go to your bank account or mobile wallet."],
    check: ["Check before you pay", "You can open the package and look at your order before you pay the courier."],
    days: "days", area: "Area",
    faq: [["How do I pay?", "Cash, when the order reaches you. Card and wallet payments are on the way."], ["How long does delivery take?", "1–3 days in Greater Cairo and 2–7 days elsewhere. The product page shows dates for your governorate."], ["Can I change my order?", "Yes, until it ships. Message us on WhatsApp with your order number."], ["What if the size is wrong?", "Exchange it within 14 days. Use “Find my size” on any product page to get it right first time."], ["Do I need an account?", "No. Your order number and phone are enough to track an order."]],
    contact: "The fastest way to reach us is WhatsApp. For anything longer, send an email.",
    privacy: "We use your name, phone and address only to confirm, deliver and support your order, and share them only with the courier delivering it. Your cart, saved items and last delivery address are kept on your own device. Message us any time to see or delete the data we hold about you.",
  },
  ar: {
    returns: ["الاستبدال والاسترجاع", "عندك 14 يوم من الاستلام تستبدل أو ترجّع أي حاجة متلبستش ومتغسلتش وعليها التيكت. ابعتلنا واتساب برقم الأوردر ونرتّب الاستلام. الفلوس بترجع على حسابك البنكي أو محفظتك."],
    check: ["عاين قبل ما تدفع", "تقدر تفتح الأوردر وتشوفه قبل ما تدفع للمندوب."],
    days: "أيام", area: "المنطقة",
    faq: [["أدفع إزاي؟", "كاش لما الأوردر يوصل. الدفع بالكارت والمحافظ جاي قريب."], ["التوصيل بياخد قد إيه؟", "من 1 لـ 3 أيام في القاهرة الكبرى ومن 2 لـ 7 أيام في باقي المحافظات. صفحة المنتج بتوضّح المواعيد لمحافظتك."], ["ينفع أعدّل الأوردر؟", "أيوه، طالما لسه متشحنش. ابعتلنا واتساب برقم الأوردر."], ["لو المقاس مش مظبوط؟", "استبدله خلال 14 يوم. وجرّب «اعرف مقاسك» في صفحة أي منتج."], ["لازم أعمل حساب؟", "لأ. رقم الأوردر والموبايل كفاية للتتبع."]],
    contact: "أسرع طريقة تكلمنا بيها واتساب. ولو الموضوع أطول ابعتلنا إيميل.",
    privacy: "بنستخدم اسمك ورقمك وعنوانك علشان نأكّد الأوردر ونوصّله ونساعدك فيه بس، ومش بنشاركهم غير مع شركة الشحن. السلة والمفضلة وآخر عنوان محفوظين على جهازك انت. كلّمنا في أي وقت تشوف أو تمسح بياناتك.",
  },
};

export default async function Info({ params }: Props) {
  const { lang: raw, page } = await params;
  const lang = asLang(raw);
  const title = titles(lang)[page];
  if (!title) notFound();
  const t = dict(lang), c = COPY[lang], s = await getSettings();
  const wa = <a className="btn" href={waLink(s.whatsapp, "")}><MessageCircle className="size-5" />{t.askWhatsapp}</a>;
  return (
    <div className="wrap max-w-3xl space-y-8 pt-9 lg:pt-16">
      <h1 className="text-[2rem] lg:text-5xl">{title}</h1>
      {page === "shipping" && <>
        <table className="w-full"><thead><tr className="border-b border-ink text-start">{[c.area, t.deliveryFee, t.arrives].map((h) => <th key={h} className="py-2 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>{(Object.keys(s.zones) as Zone[]).map((z) => <tr key={z} className="border-b border-line align-top"><td className="py-3 pe-4">{GOVERNORATES.filter((g) => g.zone === z).map((g) => g.name[lang]).join(lang === "ar" ? "، " : ", ")}</td><td className="whitespace-nowrap py-3 pe-4 font-semibold">{money(s.zones[z].fee, lang)}</td><td className="whitespace-nowrap py-3"><bdi dir="ltr">{s.zones[z].minDays}–{s.zones[z].maxDays}</bdi> {c.days}</td></tr>)}</tbody></table>
        {[c.returns, c.check].map(([h, b]) => <section key={h}><h2 className="mb-2 text-xl">{h}</h2><p>{b}</p></section>)}{wa}</>}
      {page === "sizes" && <><SizeTable kind="top" lang={lang} /><SizeTable kind="waist" lang={lang} /><p className="text-muted">{t.sizeNote}</p></>}
      {page === "faq" && <div>{c.faq.map(([q, a]) => <details key={q} className="group border-b border-line"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold">{q}<span className="text-2xl text-sign transition-transform group-open:rotate-45">+</span></summary><p className="pb-5">{a}</p></details>)}</div>}
      {page === "contact" && <><p className="text-lg">{c.contact}</p><div className="flex flex-wrap items-center gap-6">{wa}<a className="link" href={`mailto:${BRAND.email}`}>{BRAND.email}</a></div></>}
      {page === "privacy" && <p className="text-lg">{c.privacy}</p>}
    </div>
  );
}
